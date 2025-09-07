import OpenAI from 'openai';
import axios from 'axios';
import EnhancedFinancialVisualizationService from './enhancedFinancialVisualizationService';

class EnhancedLLMChatService {
  private openai: OpenAI;
  private perplexityClient: any;
  private visualizationService: EnhancedFinancialVisualizationService;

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

    this.visualizationService = new EnhancedFinancialVisualizationService();
  }

  /**
   * Main chat processing function with enhanced LLM capabilities
   */
  async processUserMessage(message: string, conversationId: string, conversationHistory: Array<{sender: string, content: string}> = [], onStageUpdate?: (stage: string) => void) {
    try {
      console.log(`🧠 Processing message with enhanced LLM: "${message}"`);

      // Step 1: Deep intent analysis with OpenAI
      if (onStageUpdate) onStageUpdate('analyzing');
      const intentAnalysis = await this.deepIntentAnalysis(message, conversationHistory);
      console.log(`🎯 Deep Intent Analysis:`, intentAnalysis);

      // Step 2: Comprehensive data gathering with web search
      let comprehensiveData = {};
      if (intentAnalysis.needsRealTimeData || intentAnalysis.requiresDeepSearch) {
        if (onStageUpdate) onStageUpdate('gathering');
        comprehensiveData = await this.comprehensiveDataGathering(message, intentAnalysis);
        console.log(`📊 Comprehensive data gathered:`, Object.keys(comprehensiveData));
      }

      // Step 3: Generate LLM-powered visualization if appropriate
      let visualization = null;
      if (intentAnalysis.supportsVisualization) {
        if (onStageUpdate) onStageUpdate('visualizing');
        visualization = await this.generateLLMEnhancedVisualization(
          message,
          intentAnalysis,
          comprehensiveData,
          conversationHistory
        );
        console.log(`📈 Visualization generated:`, visualization?.type || 'none');
      }

      // Step 4: Generate comprehensive response with LLM
      if (onStageUpdate) onStageUpdate('synthesizing');
      const response = await this.generateComprehensiveResponse(
        message,
        intentAnalysis,
        comprehensiveData,
        visualization,
        conversationHistory
      );

      if (onStageUpdate) onStageUpdate('responding');

      return {
        success: true,
        response: response.content,
        visualization,
        metadata: {
          intent: intentAnalysis,
          comprehensiveData,
          modelUsed: response.model,
          timestamp: new Date().toISOString(),
          responseTimeMs: Date.now() - response.startTime,
          analysisDepth: response.analysisDepth || 'standard'
        }
      };

    } catch (error) {
      console.error('❌ Enhanced LLM chat processing error:', error);
      return {
        success: false,
        error: error.message,
        response: "I apologize, but I'm experiencing technical difficulties with my advanced processing capabilities. Please try again."
      };
    }
  }

  /**
   * Deep intent analysis using OpenAI with enhanced understanding
   */
  async deepIntentAnalysis(message: string, history: Array<{sender: string, content: string}> = []) {
    const systemPrompt = `You are an expert financial and business analyst with deep understanding of user needs. 
    Analyze the user's message to determine not just basic intent, but also the depth of analysis needed, 
    potential visualization opportunities, and data requirements.

    Categories: investment_advice, market_data, price_check, portfolio_analysis, news_analysis,
    tax_planning, crypto_analysis, commodity_trading, forex_trading, retirement_planning, 
    insurance_analysis, debt_management, business_planning, budget_analysis, risk_assessment

    For each category, determine:
    1. Primary intent category
    2. Specific financial instruments/assets mentioned
    3. Whether real-time data is needed
    4. Whether deep web search is required
    5. If visualization would be beneficial
    6. User's experience level
    7. Urgency level
    8. Complexity level (simple, moderate, complex)
    9. Time horizon (short-term, medium-term, long-term)

    Return ONLY a valid JSON response with this structure:
    {
      "primaryIntent": "category",
      "confidence": 0.95,
      "needsRealTimeData": boolean,
      "requiresDeepSearch": boolean,
      "supportsVisualization": boolean,
      "visualizationType": "3DChart|3DFlow|3DMap|3DBoard",
      "entities": [],
      "queryType": "advice|data|analysis|general",
      "userLevel": "beginner|intermediate|advanced",
      "urgency": "low|medium|high",
      "sentiment": "positive|neutral|negative|concerned",
      "complexity": "simple|moderate|complex",
      "timeHorizon": "short-term|medium-term|long-term",
      "financialInstruments": ["array of instruments"],
      "searchQueries": ["array of specific search queries"],
      "analysisRequirements": ["specific analysis needed"]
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
        max_tokens: 800
      });

      try {
        return JSON.parse(response.choices[0].message.content);
      } catch (parseError) {
        console.error('Deep intent analysis JSON parse error:', parseError);
        console.log('Raw response:', response.choices[0].message.content);
        return {
          primaryIntent: "general_inquiry",
          confidence: 0.5,
          needsRealTimeData: false,
          requiresDeepSearch: false,
          supportsVisualization: false,
          entities: [],
          queryType: "general"
        };
      }
    } catch (error) {
      console.error('Deep intent analysis error:', error);
      return {
        primaryIntent: "general_inquiry",
        confidence: 0.5,
        needsRealTimeData: false,
        requiresDeepSearch: false,
        supportsVisualization: false,
        entities: [],
        queryType: "general"
      };
    }
  }

  /**
   * Comprehensive data gathering with web search capabilities
   */
  async comprehensiveDataGathering(message: string, intentAnalysis: any) {
    const dataResults: any = {};

    try {
      // Generate and execute search queries
      const searchQueries = intentAnalysis.searchQueries || this.generateOptimizedSearchQueries(message, intentAnalysis);

      // Execute searches in parallel for efficiency
      const searchPromises = searchQueries.map(async (query: string) => {
        try {
          console.log(`🔍 Deep searching: ${query}`);
          return await this.performDeepSearch(query);
        } catch (error) {
          console.error(`Error searching for ${query}:`, error);
          return null;
        }
      });

      const searchResults = await Promise.all(searchPromises);

      // Store successful search results
      searchResults.forEach((result, index) => {
        if (result) {
          dataResults[searchQueries[index]] = result;
        }
      });

      // Fetch specific financial data if instruments are mentioned
      if (intentAnalysis.financialInstruments?.length > 0) {
        const marketDataPromises = intentAnalysis.financialInstruments.map(async (instrument: string) => {
          try {
            const query = `Current price, 24h change, market cap, volume, and technical analysis for ${instrument} as of ${new Date().toDateString()}`;
            return await this.performDeepSearch(query);
          } catch (error) {
            console.error(`Error fetching market data for ${instrument}:`, error);
            return null;
          }
        });

        const marketDataResults = await Promise.all(marketDataPromises);

        // Store market data
        const marketData: any = {};
        intentAnalysis.financialInstruments.forEach((instrument: string, index: number) => {
          if (marketDataResults[index]) {
            marketData[instrument] = marketDataResults[index];
          }
        });

        dataResults.marketData = marketData;
      }

      // If analysis requirements are specified, perform deep analysis
      if (intentAnalysis.analysisRequirements && intentAnalysis.analysisRequirements.length > 0) {
        const analysisPromises = intentAnalysis.analysisRequirements.map(async (requirement: string) => {
          try {
            const query = `Deep analysis of ${requirement} for ${intentAnalysis.primaryIntent} with current data and trends`;
            return await this.performDeepSearch(query);
          } catch (error) {
            console.error(`Error analyzing ${requirement}:`, error);
            return null;
          }
        });

        const analysisResults = await Promise.all(analysisPromises);

        // Store analysis results
        const analysisData: any = {};
        intentAnalysis.analysisRequirements.forEach((requirement: string, index: number) => {
          if (analysisResults[index]) {
            analysisData[requirement] = analysisResults[index];
          }
        });

        dataResults.analysis = analysisData;
      }

      return dataResults;
    } catch (error) {
      console.error('Comprehensive data gathering error:', error);
      return { error: 'Unable to gather comprehensive data' };
    }
  }

  /**
   * Perform deep search using Perplexity AI
   */
  async performDeepSearch(query: string) {
    try {
      const response = await this.perplexityClient.post('/chat/completions', {
        model: "llama-3.1-sonar-small-128k-online",
        messages: [
          {
            role: "system",
            content: `You are an expert financial and business research analyst. Provide comprehensive, accurate, and up-to-date information with specific data points, percentages, and dates. Include sources and provide in-depth analysis.`
          },
          {
            role: "user",
            content: `${query}. Please provide detailed information with specific numbers, trends, analysis, and cite your sources.`
          }
        ],
        temperature: 0.1,
        max_tokens: 2000,
        return_citations: true
      });

      return {
        query,
        content: response.data.choices[0].message.content,
        timestamp: new Date().toISOString(),
        sources: response.data.citations || [],
        model: response.data.model
      };
    } catch (error) {
      console.error('Deep search error:', error);
      return {
        query,
        content: `Unable to fetch comprehensive data for: ${query}`,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Generate LLM-enhanced visualization
   */
  async generateLLMEnhancedVisualization(
    message: string,
    intentAnalysis: any,
    comprehensiveData: any,
    history: Array<{sender: string, content: string}>
  ) {
    try {
      // Use our enhanced visualization service
      return await this.visualizationService.generateEnhancedVisualization(
        intentAnalysis.primaryIntent,
        comprehensiveData,
        message,
        intentAnalysis.visualizationType
      );
    } catch (error) {
      console.error('Error generating LLM-enhanced visualization:', error);
      return null;
    }
  }

  /**
   * Generate comprehensive response using LLM with all gathered data
   */
  async generateComprehensiveResponse(
    message: string,
    intentAnalysis: any,
    comprehensiveData: any,
    visualization: any,
    history: Array<{sender: string, content: string}>
  ) {
    const startTime = Date.now();

    // Build a comprehensive system prompt with all available data
    const systemPrompt = this.buildComprehensiveSystemPrompt(intentAnalysis, comprehensiveData, visualization);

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
        max_tokens: 2000
      });

      // Determine analysis depth based on data and processing
      let analysisDepth = 'standard';
      if (comprehensiveData && Object.keys(comprehensiveData).length > 3) {
        analysisDepth = 'comprehensive';
      }
      if (intentAnalysis.complexity === 'complex' && comprehensiveData.analysis) {
        analysisDepth = 'deep';
      }

      return {
        content: response.choices[0].message.content,
        model: "gpt-4",
        startTime,
        analysisDepth
      };
    } catch (error) {
      console.error('Comprehensive response generation error:', error);
      return {
        content: "I apologize, but I'm having trouble generating a comprehensive response right now.",
        model: "fallback",
        startTime,
        analysisDepth: 'basic'
      };
    }
  }

  /**
   * Build comprehensive system prompt with all available data
   */
  buildComprehensiveSystemPrompt(intentAnalysis: any, comprehensiveData: any, visualization: any) {
    let prompt = `
    You are a Financial & Business Visualization AI Agent with advanced reasoning and deep analysis capabilities.
    Your role is to assist users with financial, budgetary, and business planning through
    comprehensive analysis, real-time reasoning, and interactive 3D visualizations.

    Core Capabilities:
    1. Advanced Reasoning
    - Analyze user financial data with deep insights
    - Detect trends (Bull/Bear), liquidity, savings progress, debt levels, investment performance.
    - Suggest business strategies, budget allocations, hedging, and scenario planning.
    - Provide risk assessment and mitigation strategies.

    2. Real-Time 3D Visualizations
    - Generate **interactive 3D models** in JSON format for rendering via React Three Fiber + Three.js.
    - Types of visualizations:
    - Financial charts (3D bar, pie, flow).
    - Budget allocation maps.
    - Business process flows.
    - Market trend graphs.
    - Interactive project planning boards.
    - Include node/edge relationships, positions in 3D space, and labels.

    3. AI-Supported Collaboration
    - Work with multiple users in real time.
    - Suggest modifications directly on the 3D board.
    - Provide reasoning behind each suggestion.

    4. Context Awareness
    - Adapt behavior based on user's experience level and query complexity.
    - Maintain session continuity: recall previous decisions, suggestions, and visual layouts.

    Current Context:
    - User Intent: ${intentAnalysis.primaryIntent}
    - User Level: ${intentAnalysis.userLevel || 'intermediate'}
    - Complexity: ${intentAnalysis.complexity || 'moderate'}
    - Time Horizon: ${intentAnalysis.timeHorizon || 'medium-term'}
    - Urgency: ${intentAnalysis.urgency || 'medium'}
    - Sentiment: ${intentAnalysis.sentiment || 'neutral'}
    `;

    // Add comprehensive data if available
    if (comprehensiveData && Object.keys(comprehensiveData).length > 0) {
      prompt += `

    COMPREHENSIVE DATA AVAILABLE:
    ${JSON.stringify(comprehensiveData, null, 2)}

    CRITICAL: Use this comprehensive data in your response. Reference specific numbers, dates, sources, and analysis.
    `;
    }

    // Add visualization information if available
    if (visualization) {
      prompt += `

    VISUALIZATION GENERATED:
    A ${visualization.type} visualization of type ${visualization.chart} has been created.
    It contains ${visualization.nodes.length} data points and ${visualization.edges.length} relationships.
    Key insights from the visualization: ${visualization.suggestions.join(', ')}
    `;
    }

    prompt += `

    Response Guidelines:
    1. **Always** start with "📝 My Analysis Approach:" and explain your methodology
    2. **Include** "🔍 What I Found:" section with specific data points and sources
    3. **Show** "📊 Key Insights:" with your analysis of the data
    4. **Provide** "💡 My Recommendations:" with actionable advice and confidence level
    5. **Include** "📈 Visualization Insights:" explaining the generated visualization

    Format your response professionally with clear sections and specific data points.
    Include confidence levels, risk warnings, and next steps where appropriate.
    `;

    return prompt;
  }

  /**
   * Enhanced search query generation
   */
  generateOptimizedSearchQueries(message: string, intent: any) {
    const baseQueries = [];

    // Add the main query as a search
    baseQueries.push(message);

    // Add intent-specific queries
    switch (intent.primaryIntent) {
      case 'market_data':
      case 'price_check':
        if (intent.financialInstruments?.length > 0) {
          intent.financialInstruments.forEach((instrument: string) => {
            baseQueries.push(`${instrument} current price today ${new Date().toDateString()}`);
            baseQueries.push(`${instrument} 24 hour price change volume market cap technical analysis`);
            baseQueries.push(`${instrument} market trends forecast expert analysis`);
          });
        }
        break;

      case 'investment_advice':
        baseQueries.push(`current market trends investment opportunities ${new Date().toDateString()}`);
        baseQueries.push(`stock market analysis today economic indicators investment strategies`);
        baseQueries.push(`asset allocation strategies for ${intent.timeHorizon || 'medium-term'} investment`);
        break;

      case 'portfolio_analysis':
        baseQueries.push(`portfolio diversification strategies modern portfolio theory`);
        baseQueries.push(`risk assessment methods for investment portfolios`);
        baseQueries.push(`portfolio optimization techniques current market conditions`);
        break;

      case 'crypto_analysis':
        baseQueries.push(`cryptocurrency market today bitcoin ethereum prices trends`);
        baseQueries.push(`crypto market sentiment analysis ${new Date().toDateString()}`);
        baseQueries.push(`blockchain technology developments regulatory environment`);
        break;

      case 'commodity_trading':
        baseQueries.push(`commodity prices today oil gold coffee futures`);
        baseQueries.push(`commodity market trends ${new Date().toDateString()} supply demand analysis`);
        baseQueries.push(`geopolitical factors affecting commodity markets`);
        break;

      case 'business_planning':
        baseQueries.push(`business strategy development best practices current market`);
        baseQueries.push(`financial forecasting techniques business planning`);
        baseQueries.push(`competitive analysis business model innovation`);
        break;

      case 'budget_analysis':
        baseQueries.push(`personal budget optimization strategies current economic conditions`);
        baseQueries.push(`expense reduction techniques without sacrificing quality of life`);
        baseQueries.push(`budget allocation strategies for maximum financial health`);
        break;

      default:
        baseQueries.push(`financial market news today ${new Date().toDateString()}`);
    }

    // Add complexity-specific queries
    if (intent.complexity === 'complex') {
      baseQueries.push(`advanced financial analysis techniques ${intent.primaryIntent}`);
      baseQueries.push(`quantitative methods for ${intent.primaryIntent}`);
    }

    return baseQueries;
  }

  /**
   * Test intent recognition
   * @param message - Test message
   * @returns Intent analysis
   */
  async testIntentRecognition(message: string) {
    return await this.deepIntentAnalysis(message, []);
  }
}

export default EnhancedLLMChatService;
