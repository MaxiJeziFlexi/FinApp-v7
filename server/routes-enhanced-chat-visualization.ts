// Enhanced chat endpoint with financial visualization capabilities
import type { Express } from "express";
import { storage } from "./storage";
import { openAIService } from "./services/openai";
import EnhancedChatWithVisualizationService from "./services/enhancedChatWithVisualizationService";
import { websocketService } from "./services/websocketService";

export function registerEnhancedChatWithVisualizationHandler(app: Express) {
  // Enhanced chat endpoint with real-time WebSocket updates and financial visualization
  app.post('/api/chat/send-with-visualization', async (req, res) => {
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

      // Create enhanced chat service instance with visualization
      const chatService = new EnhancedChatWithVisualizationService();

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
          realTimeData: response.metadata.realTimeData,
          hasVisualization: !!response.visualization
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
        visualization: response.visualization,
        responseTime: response.metadata.responseTime || 0
      });
    } catch (error) {
      console.error('Error in enhanced chat with visualization:', error);

      // Send error via WebSocket
      websocketService.sendError(conversationId, 'Failed to process your message', error);

      return res.status(500).json({
        success: false,
        message: 'Failed to process enhanced chat request with visualization'
      });
    }
  });

  // Helper function to process message with WebSocket updates
  async function processMessageWithWebSocket(
    chatService: EnhancedChatWithVisualizationService,
    message: string,
    conversationId: string,
    conversationMessages: any[]
  ) {
    const startTime = Date.now();

    try {
      // Process message with WebSocket updates
      websocketService.sendThinkingUpdate(conversationId, 'Processing request', 'Analyzing your financial data');

      // Process the message with our enhanced service
      const result = await chatService.processUserMessage(
        message,
        conversationId,
        conversationMessages,
        (stage) => {
          switch(stage) {
            case 'analyzing':
              websocketService.sendThinkingUpdate(conversationId, 'Analyzing data', 'Understanding your financial needs');
              break;
            case 'gathering':
              websocketService.sendThinkingUpdate(conversationId, 'Gathering data', 'Fetching real-time financial information');
              break;
            case 'synthesizing':
              websocketService.sendThinkingUpdate(conversationId, 'Creating visualization', 'Generating interactive 3D financial models');
              break;
            case 'responding':
              websocketService.sendThinkingUpdate(conversationId, 'Finalizing response', 'Preparing your financial insights');
              break;
          }
        }
      );

      if (!result.success) {
        throw new Error(result.error || 'Failed to process message');
      }

      const responseTime = Date.now() - startTime;

      return {
        message: result.response,
        visualization: result.visualization,
        metadata: {
          intent: result.metadata.intent,
          realTimeData: result.metadata.realTimeData,
          timestamp: new Date().toISOString(),
          responseTime,
          sources: result.metadata.realTimeData?.sources || []
        }
      };
    } catch (error) {
      websocketService.sendError(conversationId, 'Error processing your message', error);
      throw error;
    }
  }

  // Test intent recognition endpoint
  app.post('/api/chat/test-intent-visualization', async (req, res) => {
    try {
      const { message } = req.body;

      if (!message) {
        return res.status(400).json({
          success: false,
          message: 'Missing message field'
        });
      }

      // Create enhanced chat service instance
      const chatService = new EnhancedChatWithVisualizationService();

      // Test intent recognition
      const intent = await chatService.analyzeUserIntent(message, []);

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
