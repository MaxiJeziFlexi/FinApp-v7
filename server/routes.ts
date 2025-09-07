// This file contains the fixed version of routes.ts
// The issue was leftover code from the original endpoint after our replacement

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

  // Endpoint to refresh market data for a specific message
  app.post('/api/chat/refresh-market-data/:messageId', async (req, res) => {
    try {
      const { messageId } = req.params;

      // Get the message from storage
      const message = await storage.getConversationMessage(parseInt(messageId));

      if (!message) {
        return res.status(404).json({
          success: false,
          message: 'Message not found'
        });
      }

      // Extract symbol from message content
      let symbol = 'UNKNOWN';
      let market: 'stock' | 'crypto' | 'commodity' = 'crypto';

      const content = message.message.toLowerCase();

      if (content.includes('bitcoin') || content.includes('btc')) {
        symbol = 'BTC';
        market = 'crypto';
      } else if (content.includes('ethereum') || content.includes('eth')) {
        symbol = 'ETH';
        market = 'crypto';
      } else if (content.includes('sp500') || content.includes('s&p 500') || content.includes('spy')) {
        symbol = 'SPY';
        market = 'stock';
      }

      // Get fresh market snapshot
      const { marketSnapshotService } = await import('./services/marketSnapshotService');
      const marketSnapshotData = await marketSnapshotService.getMarketSnapshot(symbol, market);

      res.json({
        success: true,
        marketSnapshot: marketSnapshotData.marketSnapshot,
        analysis: marketSnapshotData.analysis,
        visuals: marketSnapshotData.visuals
      });
    } catch (error) {
      console.error('Error refreshing market data:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to refresh market data'
      });
    }
  });

  // Create a new conversation
  app.post('/api/chat/conversations/new', async (req, res) => {
    try {
      const { userId, advisorId, title = 'New Chat' } = req.body;

      if (!userId || !advisorId) {
        return res.status(400).json({ message: 'Missing userId or advisorId' });
      }

      // Create a new conversation session
      const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const [newConversation] = await db.insert(advisorSessions).values({
        id: generateId('session'),
        userId,
        advisorId,
        sessionId,
        title,
        isActive: true,
      }).returning();

      res.json({
        id: newConversation.id,
        title: newConversation.title,
        createdAt: newConversation.createdAt,
        updatedAt: newConversation.updatedAt
      });
    } catch (error) {
      console.error('Error creating conversation:', error);
      res.status(500).json({ message: 'Failed to create conversation' });
    }
  });

  // Test intent recognition endpoint
  app.post('/api/chat/test-intent', async (req, res) => {
    try {
      const { message } = req.body;
      
      if (!message) {
        return res.status(400).json({ 
          success: false, 
          message: 'Missing message field' 
        });
      }
      
      // Use the enhanced chat service
      const chatService = new EnhancedChatService();
      
      // Test intent recognition
      const intent = await chatService.testIntentRecognition(message);
      
      return res.json({
        success: true,
        intent
      });
    } catch (error) {
      console.error('Error testing intent recognition:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to test intent recognition'
      });
    }
  });

  // Enhanced chat endpoint with market snapshots - using fixed version
  import('./routes-enhanced-chat-fixed.js').then(module => {
    module.registerEnhancedChatHandler(app);
  }).catch(error => {
    console.error('Failed to load enhanced chat handler:', error);
  });

  // Get conversations for a user
  app.get('/api/chat/conversations', async (req, res) => {
    try {
      const { userId, advisorId } = req.query;

      if (!userId || !advisorId) {
        return res.status(400).json({ message: 'Missing userId or advisorId' });
      }

      const conversations = await storage.getUserConversations(userId as string, advisorId as string);
      res.json(conversations);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      res.status(500).json({ message: 'Failed to fetch conversations' });
    }
  });

  // Get messages for a conversation
  app.get('/api/chat/messages/:conversationId', async (req, res) => {
    try {
      const { conversationId } = req.params;

      if (!conversationId) {
        return res.status(400).json({ message: 'Missing conversationId' });
      }

      const messages = await storage.getConversationMessages(conversationId);
      res.json(messages);
    } catch (error) {
      console.error('Error fetching messages:', error);
      res.status(500).json({ message: 'Failed to fetch messages' });
    }
  });

  // Update conversation title
  app.patch('/api/chat/conversations/:conversationId', async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { title } = req.body;

      if (!conversationId || !title) {
        return res.status(400).json({ message: 'Missing conversationId or title' });
      }

      await storage.updateConversationTitle(conversationId, title);
      res.json({ success: true, message: 'Conversation title updated' });
    } catch (error) {
      console.error('Error updating conversation title:', error);
      res.status(500).json({ message: 'Failed to update conversation title' });
    }
  });

  // Delete a conversation
  app.delete('/api/chat/conversations/:conversationId', async (req, res) => {
    try {
      const { conversationId } = req.params;

      if (!conversationId) {
        return res.status(400).json({ message: 'Missing conversationId' });
      }

      await storage.deleteConversation(conversationId);
      res.json({ success: true, message: 'Conversation deleted' });
    } catch (error) {
      console.error('Error deleting conversation:', error);
      res.status(500).json({ message: 'Failed to delete conversation' });
    }
  });
  
  // Original enhanced chat endpoint with market snapshots
  app.post('/api/chat/send-with-snapshot', async (req, res) => {
    try {
      const { conversationId, message, userId, advisorId } = req.body;
      
      if (!conversationId || !message || !userId || !advisorId) {
        return res.status(400).json({ 
          success: false, 
          message: 'Missing required fields' 
        });
      }
      
      // Get conversation history
      const conversationMessages = await storage.getConversationMessages(conversationId);
      
      // Use the enhanced chat service
      const chatService = new EnhancedChatService();
      
      // Process the message with enhanced chat service
      const response = await chatService.processUserMessage(
        message, 
        conversationId, 
        conversationMessages
      );
      
      // Save user message
      const userMessage = await storage.saveConversationMessage({
        conversationId,
        userId,
        advisorId,
        sender: 'user',
        message,
        metadata: { timestamp: new Date().toISOString() }
      });
      
      // Save AI response
      const aiMessage = await storage.saveConversationMessage({
        conversationId,
        userId,
        advisorId,
        sender: 'advisor',
        message: response.response,
        metadata: {
          modelUsed: 'gpt-4',
          timestamp: new Date().toISOString(),
          intent: response.metadata.intent,
          realTimeData: response.metadata.realTimeData
        }
      });
      
      // Update conversation title if it's the first message
      if (conversationMessages.length <= 1) {
        const conversationTitle = await openAIService.generateConversationTitle(message);
        await storage.updateConversationTitle(conversationId, conversationTitle);
      }
      
      return res.json({
        success: true,
        response: response.message,
        model: 'gpt-4',
        messageId: aiMessage.id,
        intent: response.metadata.intent,
        realTimeData: response.metadata.realTimeData
      });
    } catch (error) {
      console.error('Error in enhanced chat with snapshots:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to process enhanced chat request with snapshots'
      });
    }
  });

  const httpServer = createServer(app);
  
  // Initialize WebSocket service
  websocketService.initialize(httpServer);
  
  return httpServer;
}
