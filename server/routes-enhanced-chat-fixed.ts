// Enhanced chat endpoint with market snapshots - Fixed version
import type { Express } from "express";
import { storage } from "./storage";
import { openAIService } from "./services/openai";
import EnhancedChatService from "./services/enhancedChatService";
import { websocketService } from "./services/websocketService";

export function registerEnhancedChatHandler(app: Express) {
  // Enhanced chat endpoint with real-time WebSocket updates
  app.post('/api/chat/send-with-snapshot', async (req, res) => {
    try {
      const { conversationId, message, userId, advisorId } = req.body;

      if (!conversationId || !message || !userId || !advisorId) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields'
        });
      }

      // Send initial thinking update via WebSocket
      websocketService.sendThinkingUpdate(conversationId, 'Analyzing your financial question', 'Understanding intent and context');

      // Get conversation history
      const conversationMessages = await storage.getConversationMessages(conversationId);

      // Create enhanced chat service instance
      const chatService = new EnhancedChatService();

      // Send thinking update for intent analysis
      websocketService.sendThinkingUpdate(conversationId, 'Analyzing intent', 'Determining what type of financial help you need');

      // Process the message with enhanced chat service with WebSocket updates
      const response = await processMessageWithWebSocket(
        chatService,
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

      // Send thinking update for saving response
      websocketService.sendThinkingUpdate(conversationId, 'Finalizing response', 'Saving your personalized financial advice');

      // Save AI response
      const aiMessage = await storage.saveConversationMessage({
        conversationId,
        userId,
        advisorId,
        sender: 'advisor',
        message: response.message,
        metadata: {
          modelUsed: 'gpt-4',
          timestamp: new Date().toISOString(),
          intent: response.metadata.intent,
          realTimeData: response.metadata.realTimeData
        }
      });

      // Update conversation title if it's the first message
      if (conversationMessages.length <= 1) {
        websocketService.sendThinkingUpdate(conversationId, 'Updating conversation', 'Generating a smart title for your chat');
        const conversationTitle = await openAIService.generateConversationTitle(message);
        await storage.updateConversationTitle(conversationId, conversationTitle);
      }

      // Send final streaming message
      websocketService.sendStreamingMessage(conversationId, response.message, true);

      return res.json({
        success: true,
        response: response.message,
        model: 'gpt-4',
        messageId: aiMessage.id,
        intent: response.metadata.intent,
        realTimeData: response.metadata.realTimeData,
        responseTime: response.metadata.responseTime || 0
      });
    } catch (error) {
      console.error('Error in enhanced chat with snapshots:', error);
      
      // Send error via WebSocket
      websocketService.sendError(conversationId, 'Failed to process your message', error);
      
      return res.status(500).json({
        success: false,
        message: 'Failed to process enhanced chat request with snapshots'
      });
    }
  });

  // Helper function to process message with WebSocket updates
  async function processMessageWithWebSocket(
    chatService: EnhancedChatService,
    message: string,
    conversationId: string,
    conversationMessages: any[]
  ) {
    const startTime = Date.now();

    try {
      // Process message without showing intermediate steps
      const intentAnalysis = await chatService.analyzeIntent(message);
      
      let realTimeData = null;
      if (intentAnalysis.needsRealTimeData) {
        const searchQuery = chatService.generateSearchQuery(message, intentAnalysis);
        realTimeData = await chatService.fetchRealTimeData(searchQuery);
      }

      const response = await chatService.generateResponse(
        message, 
        intentAnalysis, 
        realTimeData, 
        conversationMessages
      );

      const responseTime = Date.now() - startTime;

      return {
        message: response,
        metadata: {
          intent: intentAnalysis,
          realTimeData,
          timestamp: new Date().toISOString(),
          responseTime,
          sources: realTimeData?.sources || []
        }
      };
    } catch (error) {
      websocketService.sendError(conversationId, 'Error processing your message', error);
      throw error;
    }
  }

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

      // Create enhanced chat service instance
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
}
