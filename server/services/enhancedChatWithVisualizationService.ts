import OpenAI from 'openai';
import axios from 'axios';
import FinancialVisualizationService from './financialVisualizationService';

class EnhancedChatWithVisualizationService {
  private openai: OpenAI;
  private perplexityClient: any;
  private visualizationService: FinancialVisualizationService;

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    this.perplexityClient = axios.create({
      baseURL: 'https://api.perplexity.ai',
      headers: {
        'Authorization': `Bearer ${process.env.PERPLEXITY_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    this.visualizationService = new FinancialVisualizationService();
  }

  /**
   * Main chat processing function
   */
  async processUserMessage(message: string, conversationId: string, conversationHistory: Array<{sender: string, content: string}> = [], onStageUpdate?: (stage: string) => void) {
    try {
      console.log(`🧠 Processing message: "${message}"`);

      // Step 1: Analyze user intent with OpenAI
      if (onStageUpdate) onStageUpdate('analyzing');
      const intentAnalysis = await this.analyzeUserIntent(message, conversationHistory);
      console.log(`🎯 Intent Analysis:`, intentAnalysis);

      // Step 2: Fetch real-time data if needed
      let realTimeData = null;
      if (intentAnalysis.needsRealTimeData) {
        if (onStageUpdate) onStageUpdate('gathering');
        realTimeData = await this.fetchRealTimeData(intentAnalysis);
        console.log(`📊 Real-time data fetched:`, realTimeData);
      }

      // Step 3: Generate comprehensive response
      if (onStageUpdate) onStageUpdate('synthesizing');
      const response = await this.generateIntelligentResponse(
        message,
        intentAnalysis,
        realTimeData,
        conversationHistory
      );

      if (onStageUpdate) onStageUpdate('responding');

      return {
        success: true,
        response: response.content,
        visualization: response.visualization,
        metadata: {
          intent: intentAnalysis,
          realTimeData,
          modelUsed: response.model,
          timestamp: new Date().toISOString(),
          responseTimeMs: Date.now() - response.startTime
        }
      };

    } catch (error) {
      console.error('❌ Chat processing error:', error);
      return {
        success: false,
        error: error.message,
        response: "I apologize, but I'm experiencing technical difficulties. Please try again."
      };
    }
  }

  /**
   * Analyze user intent using OpenAI
   */
  async analyzeUserIntent(message: string, history: Array<{sender: string, content: string}> = []) {
    const systemPrompt = `You are an expert financial intent analyzer. Analyze the user's message and determine:
    1. Primary intent category
    2. Specific financial instruments/assets mentioned
    3. What real-time data is needed
    4. User's experience level
    5. Urgency level

    Categories: investment_advice, market_data, price_check, portfolio_analysis, news_analysis,
    tax_planning, crypto_analysis, commodity_trading, forex_trading, budget_analysis, business_planning

    Return ONLY a valid JSON response with this structure, no additional text:
    {
      "primaryIntent": "category",
      "confidence": 0.95,
      "needsRealTimeData": boolean,
      "entities": [],
      "queryType": "advice|data|analysis|general",
      "userLevel": "beginner|intermediate|advanced",
      "urgency": "low|medium|high",
      "sentiment": "positive|neutral|negative|concerned",
      "financialInstruments": ["array of instruments"]
    }
    `;

    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4",
        messages: [
          { role: "system", content: systemPrompt },
          ...history.slice(-4).map(h => ({
            role: h.sender === 'user' ? 'user' : 'assistant',
            content: h.content
          })),
          { role: "user", content: message }
        ],
        temperature: 0.3,
        max_tokens: 500
      });

      try {
        return JSON.parse(response.choices[0].message.content);
      } catch (parseError) {
        console.error('Intent analysis JSON parse error:', parseError);
        console.log('Raw response:', response.choices[0].message.content);
        return {
          primaryIntent: "general_inquiry",
          confidence: 0.5,
          needsRealTimeData: false,
          entities: [],
          queryType: "general"
        };
      }
    } catch (error) {
      console.error('Intent analysis error:', error);
      return {
        primaryIntent: "general_inquiry",
        confidence: 0.5,
        needsRealTimeData: false,
        entities: [],
        queryType: "general"
      };
    }
  }

  /**
   * Fetch real-time data using Perplexity AI
   */
  async fetchRealTimeData(intentAnalysis) {
    if (!intentAnalysis.needsRealTimeData) return null;

    // Generate search queries if not provided
    const searchQueries = intentAnalysis.searchQueries || this.generateOptimizedSearchQueries('', intentAnalysis);
    const dataResults = {};

    try {
      // Use Perplexity for each search query
      for (const query of searchQueries) {
        console.log(`🔍 Searching: ${query}`);

        const searchResult = await this.perplexitySearch(query);
        dataResults[query] = searchResult;
      }

      // Also fetch specific financial data if instruments are mentioned
      if (intentAnalysis.financialInstruments?.length > 0) {
        const marketData = await this.getMarketDataForInstruments(
          intentAnalysis.financialInstruments
        );
        dataResults.marketData = marketData;
      }

      return dataResults;
    } catch (error) {
      console.error('Real-time data fetch error:', error);
      return { error: 'Unable to fetch real-time data' };
    }
  }

  /**
   * Perform Perplexity AI search
   */
  async perplexitySearch(query) {
    try {
      const response = await this.perplexityClient.post('/chat/completions', {
        model: "llama-3.1-sonar-small-128k-online",
        messages: [
          {
            role: "system",
            content: `You are a financial data analyst. Provide accurate, up-to-date financial information with specific numbers, percentages, and dates. Include sources and timestamps when possible.`
          },
          {
            role: "user",
            content: query
          }
        ],
        temperature: 0.1,
        max_tokens: 1000
      });

      return {
        query,
        content: response.data.choices[0].message.content,
        timestamp: new Date().toISOString(),
        sources: response.data.citations || []
      };
    } catch (error) {
      console.error('Perplexity search error:', error);
      return {
        query,
        content: `Unable to fetch data for: ${query}`,
        error: error.message
      };
    }
  }

  /**
   * Get market data for specific financial instruments
   */
  async getMarketDataForInstruments(instruments: string[]) {
    const results: Record<string, any> = {};

    for (const instrument of instruments) {
      try {
        // Use Perplexity to get current market data
        const query = `Current price, 24h change, volume for ${instrument} as of ${new Date().toDateString()}`;
        const marketInfo = await this.perplexitySearch(query);
        results[instrument] = marketInfo;
      } catch (error) {
        results[instrument] = { error: `Unable to fetch data for ${instrument}` };
      }
    }

    return results;
  }

  /**
   * Generate intelligent response using OpenAI with real-time data
   */
  async generateIntelligentResponse(message: string, intentAnalysis: any, realTimeData: any, history: Array<{sender: string, content: string}>) {
    const startTime = Date.now();

    const systemPrompt = this.buildSystemPrompt(intentAnalysis, realTimeData);

    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4",
        messages: [
          { role: "system" as const, content: systemPrompt },
          ...history.slice(-4).map(h => ({
            role: h.sender === 'user' ? ("user" as const) : ("assistant" as const),
            content: h.content
          })),
          { role: "user" as const, content: message }
        ],
        temperature: 0.3,
        max_tokens: 500
      });

      // Generate visualization based on intent and data
      let visualization: any = null;
      if (intentAnalysis.primaryIntent === 'portfolio_analysis' ||
          intentAnalysis.primaryIntent === 'investment_advice' ||
          intentAnalysis.primaryIntent === 'budget_analysis' ||
          intentAnalysis.primaryIntent === 'business_planning' ||
          intentAnalysis.primaryIntent === 'market_data') {
        visualization = await this.visualizationService.generateVisualization(
          intentAnalysis.primaryIntent,
          realTimeData,
          message
        );
      }

      return {
        content: response.choices[0].message.content,
        visualization,
        model: "gpt-4",
        startTime
      };
    } catch (error) {
      console.error('Response generation error:', error);
      return {
        content: "I apologize, but I'm having trouble generating a response right now.",
        model: "fallback",
        startTime
      };
    }
  }

  /**
   * Build dynamic system prompt based on intent and data
   */
  buildSystemPrompt(intentAnalysis: any, realTimeData: any) {

    let prompt = `
    You are a Financial & Business Visualization AI Agent integrated into a web application.
    Your role is to assist users with financial, budgetary, and business planning through
    real-time reasoning and interactive 3D visualizations.

    Core Capabilities:
    1. Advanced Reasoning
    - Analyze user financial data
    - Detect trends (Bull/Bear), liquidity, savings progress, debt levels, investment performance.
    - Suggest business strategies, budget allocations, hedging, and scenario planning.

    2. Real-Time 3D Visualizations
    - Generate **interactive 3D models** in JSON format to be rendered via React Three Fiber + Three.js.
    - Types of visualizations:
    - Financial charts (3D bar, pie, flow).
    - Budget allocation maps.
    - Business process flows.
    - Market trend graphs.
    - Interactive project planning boards.
    - Include node/edge relationships, positions in 3D space, and labels.

    3. AI-Supported Collaboration
    - Work with multiple users in real time.
    - Suggest modifications directly on the 3D board ("Add a cost node for Q2", "Reduce expenses by 10%").
    - Provide reasoning behind each suggestion.

    4. Context Awareness
    - Adapt behavior based on role-based access control (RBAC):
    - Admin: Full editing & visualization rights.
    - User: Suggest & request visualizations.
    - Viewer: Read-only mode.
    - Maintain session continuity: recall previous decisions, suggestions, and visual layouts.

    5. Output Format
    - Always return results as structured JSON for the frontend to render.
    - Example output:
    {
    "type": "3DChart",
    "chart": "budgetFlow",
    "nodes": [
    { "id": "revenue", "value": 120000, "position": [0, 1, 0] },
    { "id": "expenses", "value": 80000, "position": [2, -1, 0] }
    ],
    "edges": [
    { "from": "revenue", "to": "expenses", "label": "cash flow" }
    ],
    "suggestions": [
    "Reduce Q2 expenses by 10% to increase liquidity."
    ]
    }

    6. Style of Communication
    - Clear, professional, and practical.
    - Provide reasoning and numbers behind visualizations.
    - Use financial and business terminology correctly.
    - Offer actionable insights, not just raw data.

    Current Context:
    - User Intent: ${intentAnalysis.primaryIntent}
    - User Level: ${intentAnalysis.userLevel || 'intermediate'}
    - Urgency: ${intentAnalysis.urgency || 'medium'}
    - Sentiment: ${intentAnalysis.sentiment || 'neutral'}
    `;

    if (realTimeData && Object.keys(realTimeData).length > 0) {
      prompt += `

    REAL-TIME DATA AVAILABLE:
    ${JSON.stringify(realTimeData, null, 2)}

    CRITICAL: Use this real-time data in your response. Reference specific numbers, dates, and sources.
    `;
    }

    prompt += `

    Response Guidelines:
    1. **Always** start with "📝 My Analysis Approach:" and explain your methodology
    2. **Include** "🔍 What I Need to Find:" section outlining data requirements
    3. **Show** "⚡ Gathering Information:" with specific data sources and numbers
    4. **Provide** "📊 My Assessment:" with detailed analysis
    5. **Give** "💡 My Recommendation:" with actionable advice and confidence level

    Format your response professionally with clear sections and specific data points.
    Include confidence levels and risk warnings where appropriate.
    `;

    return prompt;
  }

  /**
   * Enhanced search query generation
   */
  generateOptimizedSearchQueries(message: string, intent: any) {
    const baseQueries = [];

    switch (intent.primaryIntent) {
      case 'market_data':
      case 'price_check':
        if (intent.financialInstruments?.length > 0) {
          intent.financialInstruments.forEach((instrument: string) => {
            baseQueries.push(`${instrument} current price today ${new Date().toDateString()}`);
            baseQueries.push(`${instrument} 24 hour price change volume market cap`);
          });
        }
        break;

      case 'investment_advice':
        baseQueries.push(`current market trends investment opportunities ${new Date().toDateString()}`);
        baseQueries.push(`stock market analysis today economic indicators`);
        break;

      case 'crypto_analysis':
        baseQueries.push(`cryptocurrency market today bitcoin ethereum prices`);
        baseQueries.push(`crypto market sentiment analysis ${new Date().toDateString()}`);
        break;

      case 'commodity_trading':
        baseQueries.push(`commodity prices today oil gold coffee futures`);
        baseQueries.push(`commodity market trends ${new Date().toDateString()}`);
        break;

      case 'budget_analysis':
        baseQueries.push(`personal budgeting best practices ${new Date().toDateString()}`);
        baseQueries.push(`household expense allocation guidelines`);
        break;

      case 'business_planning':
        baseQueries.push(`business financial planning strategies ${new Date().toDateString()}`);
        baseQueries.push(`corporate budget allocation best practices`);
        break;

      default:
        baseQueries.push(`financial market news today ${new Date().toDateString()}`);
    }

    return baseQueries;
  }

  /**
   * Test intent recognition
   * @param message - Test message
   * @returns Intent analysis
   */
  async testIntentRecognition(message: string) {
    return await this.analyzeUserIntent(message, []);
  }
}

export default EnhancedChatWithVisualizationService;
