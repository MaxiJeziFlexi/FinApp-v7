// Enhanced LLM-powered chat endpoint with advanced financial visualization
import type { Express } from "express";
import { storage } from "./storage";
import { openAIService } from "./services/openai";
import EnhancedLLMChatService from "./services/enhancedLLMChatService";
import { websocketService } from "./services/websocketService";

export function registerEnhancedLLMChatHandler(app: Express) {
  // Enhanced LLM-powered chat endpoint with comprehensive financial analysis
  app.post('/api/chat/enhanced-llm', async (req, res) => {
    try {
      const { conversationId, message, userId, advisorId } = req.body;

      if (!conversationId || !message || !userId || !advisorId) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields'
        });
      }

      // Send initial thinking update via WebSocket
      websocketService.sendThinkingUpdate(conversationId, 'Initializing advanced AI analysis', 'Preparing comprehensive financial analysis');

      // Get conversation history
      const conversationMessages = await storage.getConversationMessages(conversationId);

      // Create enhanced LLM chat service instance
      const chatService = new EnhancedLLMChatService();

      // Send thinking update for deep analysis
      websocketService.sendThinkingUpdate(conversationId, 'Performing deep analysis', 'Understanding complex financial needs and context');

      // Process the message with enhanced LLM service with WebSocket updates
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
      websocketService.sendThinkingUpdate(conversationId, 'Finalizing comprehensive analysis', 'Saving your advanced financial insights and visualizations');

      // Save AI response
      const aiMessage = await storage.saveConversationMessage({
        conversationId,
        userId,
        advisorId,
        sender: 'advisor',
        message: response.message,
        metadata: {
          modelUsed: 'gpt-4-enhanced',
          timestamp: new Date().toISOString(),
          intent: response.metadata.intent,
          comprehensiveData: response.metadata.comprehensiveData,
          hasVisualization: !!response.visualization,
          analysisDepth: response.metadata.analysisDepth
        }
      });

      // Update conversation title if it's the first message
      if (conversationMessages.length <= 1) {
        websocketService.sendThinkingUpdate(conversationId, 'Updating conversation', 'Generating an intelligent title for your financial discussion');
        const conversationTitle = await openAIService.generateConversationTitle(message);
        await storage.updateConversationTitle(conversationId, conversationTitle);
      }

      // Send final streaming message
      websocketService.sendStreamingMessage(conversationId, response.message, true);

      return res.json({
        success: true,
        response: response.message,
        model: 'gpt-4-enhanced',
        messageId: aiMessage.id,
        intent: response.metadata.intent,
        comprehensiveData: response.metadata.comprehensiveData,
        visualization: response.visualization,
        analysisDepth: response.metadata.analysisDepth,
        responseTime: response.metadata.responseTime || 0
      });
    } catch (error) {
      console.error('Error in enhanced LLM chat:', error);

      // Send error via WebSocket
      websocketService.sendError(conversationId, 'Failed to process your advanced financial analysis', error);

      return res.status(500).json({
        success: false,
        message: 'Failed to process enhanced LLM chat request'
      });
    }
  });

  // Helper function to process message with WebSocket updates
  async function processMessageWithWebSocket(
    chatService: EnhancedLLMChatService,
    message: string,
    conversationId: string,
    conversationMessages: any[]
  ) {
    const startTime = Date.now();

    try {
      // Process message with WebSocket updates
      websocketService.sendThinkingUpdate(conversationId, 'Processing request', 'Applying advanced AI and financial analysis');

      // Process the message with our enhanced LLM service
      const result = await chatService.processUserMessage(
        message,
        conversationId,
        conversationMessages,
        (stage) => {
          switch(stage) {
            case 'analyzing':
              websocketService.sendThinkingUpdate(conversationId, 'Deep analysis', 'Understanding complex financial context and requirements');
              break;
            case 'gathering':
              websocketService.sendThinkingUpdate(conversationId, 'Data gathering', 'Searching for comprehensive real-time financial data');
              break;
            case 'visualizing':
              websocketService.sendThinkingUpdate(conversationId, 'Creating visualizations', 'Generating advanced 3D financial models and insights');
              break;
            case 'synthesizing':
              websocketService.sendThinkingUpdate(conversationId, 'Synthesizing insights', 'Combining data analysis with expert financial knowledge');
              break;
            case 'responding':
              websocketService.sendThinkingUpdate(conversationId, 'Finalizing response', 'Preparing comprehensive financial recommendations');
              break;
          }
        }
      );

      if (!result.success) {
        throw new Error(result.error || 'Failed to process message with enhanced LLM');
      }

      const responseTime = Date.now() - startTime;

      return {
        message: result.response,
        visualization: result.visualization,
        metadata: {
          intent: result.metadata.intent,
          comprehensiveData: result.metadata.comprehensiveData,
          timestamp: new Date().toISOString(),
          responseTime,
          analysisDepth: result.metadata.analysisDepth
        }
      };
    } catch (error) {
      websocketService.sendError(conversationId, 'Error in advanced processing', error);
      throw error;
    }
  }

  // Test enhanced intent recognition endpoint
  app.post('/api/chat/test-enhanced-intent', async (req, res) => {
    try {
      const { message } = req.body;

      if (!message) {
        return res.status(400).json({
          success: false,
          message: 'Missing message field'
        });
      }

      // Create enhanced LLM chat service instance
      const chatService = new EnhancedLLMChatService();

      // Test enhanced intent recognition
      const intent = await chatService.deepIntentAnalysis(message, []);

      return res.json({
        success: true,
        intent
      });
    } catch (error) {
      console.error('Error testing enhanced intent recognition:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to test enhanced intent recognition'
      });
    }
  });
}
