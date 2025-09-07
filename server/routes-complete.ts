// Main routes file with all endpoints including enhanced LLM chat
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import { generateId } from "./utils/idGenerator";
import { advancedAI } from "./services/advancedAI";
import { openAIService } from "./services/openai";
import { decisionTreeService } from "./services/decisionTree";
import { SpeechRecognitionService } from "./services/speechRecognition";
import { plaidService } from "./services/plaidService";
import { translationService } from "./services/translationService";
import { legalAIService } from "./services/legalAIService";
import { advisorService } from "./services/advisorService";
import EnhancedChatService from "./services/enhancedChatService";
import EnhancedChatWithVisualizationService from "./services/enhancedChatWithVisualizationService";
import EnhancedLLMChatService from "./services/enhancedLLMChatService";
import {
  insertUserSchema,
  insertUserProfileSchema,
  insertChatMessageSchema,
  insertDecisionTreeProgressSchema,
  personalizedAgents,
  agentTrainingSessions,
  agentPerformanceMetrics,
  advisorSessions,
  type PersonalizedAgent,
  type InsertPersonalizedAgent,
  type InsertAgentTrainingSession,
  type InsertAgentPerformanceMetric,
  insertPersonalizedAgentSchema,
  insertAgentTrainingSessionSchema,
} from "@shared/schema";
import crypto from "crypto";
import { AuthUtils } from "./utils/auth";
import { RealtimeDataService } from "./services/realTimeDataService";
import { DiagnosticsService } from "./services/diagnosticsService";
import { analyticsService } from "./services/analyticsService";
import { webScrapingService } from "./services/webScrapingService";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { requireAdmin, logAdminAction, validateAIParams } from "./middleware/adminAuth";
import { requirePermission, requireQuota } from "./middleware/rbac";
import { aiMetricsService } from "./services/aiMetricsService";
import { registerTestRoutes } from "./routes/testRoutes";
import { registerFileAnalysisRoutes } from './routes/fileAnalysis';
import { websocketService } from "./services/websocketService";
import bcrypt from "bcryptjs";
import Stripe from "stripe";
import multer from "multer";

// Import our enhanced chat handlers
import { registerEnhancedChatWithVisualizationHandler } from "./routes-enhanced-chat-visualization";
import { registerEnhancedLLMChatHandler } from "./routes-enhanced-llm-chat";

// Tool handlers import
import {
  handleGetMarketDataTradingView,
  handleSimulateOrder,
  handleNewsSearchWhitelist,
  handleFetchGovLaw,
  handleCreateAuditNote,
  handleChargeCustomer,
  handleGetRealTimeUpdates,
  handleSetupRealTimeTracking,
} from "./tools/handlers";
import { enforceWhitelist } from "./tools/whitelist";
import { ALL_TOOLS } from "./tools/contracts";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-07-30.basil",
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // File analysis routes
  registerFileAnalysisRoutes(app);

  // Register our enhanced chat handlers
  registerEnhancedChatWithVisualizationHandler(app);
  registerEnhancedLLMChatHandler(app);

  // Public Analytics Routes (no authentication required for heat map tracking)
  app.post('/api/public/analytics/button-click', async (req, res) => {
    try {
      const { buttonId, buttonText, page, position, timestamp, userId, sessionId } = req.body;

      const event = {
        user_id: userId || 'anonymous',
        session_id: sessionId || `anon_${Date.now()}`,
        event_type: 'button_click',
        page_url: page || '/',
        element_type: 'button',
        element_id: buttonId || 'unknown',
        element_text: buttonText || 'Unknown Button',
        click_position: position || { x: 0, y: 0 },
        timestamp: new Date(timestamp || Date.now()),
        metadata: { buttonId, buttonText, position }
      };

      await storage.createInteractionEvent(event);

      res.json({
        success: true,
        message: 'Button click tracked successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('❌ ROUTE ERROR tracking button click:', error);
      res.status(500).json({ message: 'Failed to track button click' });
    }
  });

  // Send message in enhanced chat system with thinking process - DEPRECATED
  // This route is now handled by routes-enhanced-chat.ts
  app.post('/api/chat/send-enhanced', async (req, res) => {
    // Forward to the new handler
    try {
      // Import the enhanced chat handler directly
      const enhancedChatHandler = await import('./routes-enhanced-chat');

      // Get the handler function
      const { registerEnhancedChatHandler } = enhancedChatHandler;

      // Create a mock app with just the handler we need
      const mockApp = {
        post: (path: string, handler: any) => {
          if (path === '/api/chat/send-enhanced') {
            // Call the handler directly with the request and response
            return handler(req, res);
          }
        }
      };

      // Register the handler with our mock app
      registerEnhancedChatHandler(mockApp as any);
    } catch (error) {
      console.error('Error setting up enhanced chat handler:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to setup enhanced chat handler'
      });
    }
  });

  // Clear all conversations for a user
  app.delete('/api/chat/conversations/clear', async (req, res) => {
    try {
      const { userId } = req.body;

      if (!userId) {
        return res.status(400).json({ message: 'Missing userId' });
      }

      await storage.clearUserConversations(userId);
      res.json({ success: true, message: 'All conversations cleared' });
    } catch (error) {
      console.error('Error clearing conversations:', error);
      res.status(500).json({ message: 'Failed to clear conversations' });
    }
  });

  // Register RBAC test routes (development only)
  registerTestRoutes(app);

  // Create HTTP server
  const httpServer = createServer(app);

  return httpServer;
}
