import OpenAI from 'openai';
import axios from 'axios';
import NodeCache from 'node-cache';
import winston from 'winston';
import moment from 'moment';
import aiConfig from '../config/aiConfig.js';
import intentExamples from '../utils/intentExamples.js';

// Setup logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message }) => {
      return `${timestamp} [${level.toUpperCase()}]: ${message}`;
    })
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/chat.log' })
  ]
});

class EnhancedChatService {
  private openai: OpenAI;
  private cache: NodeCache;

  constructor() {
    this.openai = new OpenAI({
      apiKey: aiConfig.openai.apiKey
    });

    this.cache = new NodeCache({ stdTTL: aiConfig.cache.ttl });

    logger.info('✅ Enhanced Chat Service initialized');
    logger.info('🧠 OpenAI integration ready');
    logger.info('🔍 Perplexity AI integration ready');
  }

  /**
   * Process a user message with intent recognition and real-time data fetching
   * @param message - User message
   * @param sessionId - Chat session ID
   * @param history - Conversation history
   * @returns Response with message and metadata
   */
  async processUserMessage(message: string, sessionId: string | null = null, history: any[] = []) {
    try {
      logger.info(`🧠 Processing message: "${message}"`);

      // Step 1: Analyze user intent
      const intentAnalysis = await this.analyzeIntent(message);
      logger.info(`🎯 Intent Analysis: ${JSON.stringify(intentAnalysis)}`);

      // Step 2: Fetch real-time data if needed
      let realTimeData = null;
      if (intentAnalysis.needsRealTimeData) {
        const searchQuery = this.generateSearchQuery(message, intentAnalysis);
        logger.info(`🔍 Searching: ${searchQuery}`);
        realTimeData = await this.fetchRealTimeData(searchQuery);
        logger.info(`📊 Real-time data fetched: ${Object.keys(realTimeData || {})}`);
      }

      // Step 3: Generate response
      const response = await this.generateResponse(message, intentAnalysis, realTimeData, history);

    return {
      message: response,
      metadata: {
        intent: intentAnalysis,
        realTimeData,
        timestamp: new Date().toISOString(),
        processingStages: {
          analyzing: true,
          gatheringData: intentAnalysis.needsRealTimeData,
          synthesizing: true,
          responding: true
        }
      }
    };
    } catch (error) {
      logger.error(`❌ Error processing message: ${error}`);
      throw error;
    }
  }

  /**
   * Analyze user intent using OpenAI
   * @param message - User message
   * @returns Intent analysis result
   */
  async analyzeIntent(message: string) {
    try {
      const prompt = `
        Analyze the user's message to determine their primary intent and whether they need real-time financial data.

        Categories: investment_advice, market_data, price_check, portfolio_analysis, 
        news_analysis, tax_planning, crypto_analysis, commodity_trading, 
        forex_trading, retirement_planning, insurance_analysis, debt_management

        User message: "${message}"

        Respond with JSON only:
        {
          "primaryIntent": "category",
          "confidence": 0.95,
          "needsRealTimeData": true/false,
          "entities": ["BTC", "Apple"],
          "queryType": "price_check/analysis/advice"
        }
      `;

      const completion = await this.openai.chat.completions.create({
        model: aiConfig.openai.model,
        messages: [{ role: 'user', content: prompt }],
        temperature: aiConfig.openai.temperature.intent,
        max_tokens: aiConfig.openai.maxTokens.intent
      });

      const responseText = completion.choices[0].message.content;
      return JSON.parse(responseText);
    } catch (error) {
      logger.error(`❌ Intent analysis failed: ${error}`);
      // Fallback to simple keyword matching
      return this.fallbackIntentAnalysis(message);
    }
  }

  /**
   * Fallback intent analysis using keyword matching
   * @param message - User message
   * @returns Simple intent analysis
   */
  fallbackIntentAnalysis(message: string) {
    const lowerMessage = message.toLowerCase();

    // Simple keyword matching
    if (lowerMessage.includes('bitcoin') || lowerMessage.includes('btc') || lowerMessage.includes('ethereum')) {
      return {
        primaryIntent: 'crypto_analysis',
        confidence: 0.7,
        needsRealTimeData: true,
        entities: ['BTC'],
        queryType: 'price_check'
      };
    }

    if (lowerMessage.includes('stock') || lowerMessage.includes('share')) {
      return {
        primaryIntent: 'stock_analysis',
        confidence: 0.7,
        needsRealTimeData: true,
        entities: [],
        queryType: 'price_check'
      };
    }

    if (lowerMessage.includes('investment') || lowerMessage.includes('invest')) {
      return {
        primaryIntent: 'investment_advice',
        confidence: 0.7,
        needsRealTimeData: false,
        entities: [],
        queryType: 'advice'
      };
    }

    // Default fallback
    return {
      primaryIntent: 'general_inquiry',
      confidence: 0.5,
      needsRealTimeData: false,
      entities: [],
      queryType: 'general'
    };
  }

  /**
   * Generate search query based on message and intent
   * @param message - User message
   * @param intentAnalysis - Intent analysis result
   * @returns Optimized search query
   */
  generateSearchQuery(message: string, intentAnalysis: any) {
    // Extract key entities and terms
    const entities = intentAnalysis.entities.join(' ');
    const timeTerms = ['current', 'latest', 'today', 'now', 'real-time'];

    let query = message;

    // Add time context if not present
    const hasTimeTerm = timeTerms.some(term => 
      message.toLowerCase().includes(term)
    );

    if (!hasTimeTerm && intentAnalysis.needsRealTimeData) {
      query += ' current price today';
    }

    return query;
  }

  /**
   * Fetch real-time data using Perplexity AI
   * @param query - Search query
   * @returns Real-time data
   */
  async fetchRealTimeData(query: string) {
    try {
      // Check cache first
      const cacheKey = `realtime:${query}`;
      const cachedData = this.cache.get(cacheKey);

      if (cachedData) {
        logger.info('📋 Using cached real-time data');
        return cachedData;
      }

      logger.info(`🔍 Fetching real-time data from Perplexity for: ${query}`);

      const response = await axios.post(
        'https://api.perplexity.ai/chat/completions',
        {
          model: aiConfig.perplexity.model,
          messages: [
            {
              role: 'system',
              content: 'You are a helpful financial assistant that provides accurate, up-to-date financial information. Focus on current market data, prices, trends, and news. Provide specific numbers, percentages, and cite your sources. Keep responses concise but informative.'
            },
            {
              role: 'user',
              content: `${query} - Please provide current, real-time information with specific data points and sources.`
            }
          ],
          max_tokens: 1000,
          temperature: 0.1,
          return_citations: true,
          return_images: false
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${aiConfig.perplexity.apiKey}`
          },
          timeout: aiConfig.perplexity.timeout
        }
      );

      const data = {
        query,
        response: response.data.choices[0].message.content,
        sources: response.data.citations || [],
        timestamp: new Date().toISOString(),
        model: response.data.model || aiConfig.perplexity.model
      };

      logger.info(`✅ Real-time data fetched successfully. Sources: ${data.sources.length}`);

      // Cache the result
      if (aiConfig.cache.enabled) {
        this.cache.set(cacheKey, data);
      }

      return data;
    } catch (error) {
      logger.error(`❌ Real-time data fetch failed: ${error}`);
      
      // Fallback to OpenAI for general financial knowledge if Perplexity fails
      try {
        logger.info('🔄 Falling back to OpenAI for general financial information');
        
        const fallbackResponse = await this.openai.chat.completions.create({
          model: aiConfig.openai.model,
          messages: [
            {
              role: 'system',
              content: 'You are a financial expert. Provide helpful financial information based on your knowledge. Mention that this is general information and recommend checking current sources for real-time data.'
            },
            {
              role: 'user',
              content: query
            }
          ],
          temperature: 0.3,
          max_tokens: 800
        });

        const fallbackData = {
          query,
          response: fallbackResponse.choices[0].message.content + '\n\n*Note: This is general financial information. For real-time data, please check current financial sources.*',
          sources: ['OpenAI Knowledge Base'],
          timestamp: new Date().toISOString(),
          model: 'openai-fallback',
          isFallback: true
        };

        return fallbackData;
      } catch (fallbackError) {
        logger.error(`❌ Fallback also failed: ${fallbackError}`);
        return null;
      }
    }
  }

  /**
   * Generate response using OpenAI with real-time data
   * @param message - User message
   * @param intentAnalysis - Intent analysis
   * @param realTimeData - Real-time data
   * @param history - Conversation history
   * @returns Generated response
   */
  async generateResponse(message: string, intentAnalysis: any, realTimeData: any, history: any[]) {
    try {
      // Prepare conversation history
      const historyText = history
        .slice(-aiConfig.limits.maxHistory)
        .map(msg => `${msg.sender}: ${msg.message}`)
        .join('\n');

      // Prepare real-time data context
      let realTimeContext = '';
      if (realTimeData) {
        realTimeContext = `
          Real-time data for "${realTimeData.query}":
          ${realTimeData.response}

          Sources: ${realTimeData.sources.join(', ')}
        `;
      }

      const prompt = `
        You are an expert financial advisor providing personalized advice.

        User intent: ${intentAnalysis.primaryIntent}
        ${realTimeData ? 'Real-time data available' : ''}

        Conversation history:
        ${historyText}

        User message: ${message}

        ${realTimeContext}

        Provide a helpful, accurate response that:
        1. Addresses the user's specific question
        2. Incorporates real-time data when available
        3. Includes specific numbers and sources
        4. Provides actionable recommendations
        5. Mentions risks when appropriate
        6. Is conversational but professional
      `;

      const completion = await this.openai.chat.completions.create({
        model: aiConfig.openai.model,
        messages: [{ role: 'user', content: prompt }],
        temperature: aiConfig.openai.temperature.response,
        max_tokens: aiConfig.openai.maxTokens.response
      });

      return completion.choices[0].message.content;
    } catch (error) {
      logger.error(`❌ Response generation failed: ${error}`);
      return 'I apologize, but I encountered an issue generating a response. Please try again later.';
    }
  }

  /**
   * Test intent recognition
   * @param message - Test message
   * @returns Intent analysis
   */
  async testIntentRecognition(message: string) {
    return await this.analyzeIntent(message);
  }
}

export default EnhancedChatService;
