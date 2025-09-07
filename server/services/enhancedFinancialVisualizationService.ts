import { db } from "../db";
import OpenAI from "openai";
import axios from "axios";

// Define types for our financial visualizations
export interface FinancialVisualization {
  type: "3DChart" | "3DFlow" | "3DMap" | "3DBoard";
  chart: "budgetFlow" | "marketTrends" | "portfolioAllocation" | "businessProcess";
  nodes: VisualizationNode[];
  edges: VisualizationEdge[];
  suggestions: string[];
  metadata?: {
    dataSources: string[];
    analysisDepth: "basic" | "intermediate" | "advanced";
    insights: string[];
  };
}

interface VisualizationNode {
  id: string;
  value: number;
  position: [number, number, number];
  label?: string;
  color?: string;
  size?: number;
  metadata?: Record<string, any>;
}

interface VisualizationEdge {
  from: string;
  to: string;
  label?: string;
  value?: number;
  color?: string;
  metadata?: Record<string, any>;
}

interface FinancialData {
  liquidity: number;
  debt: number;
  investments: Record<string, number>;
  income: number;
  expenses: Record<string, number>;
  savings: number;
  marketData?: Record<string, any>;
}

class EnhancedFinancialVisualizationService {
  private openai: OpenAI;
  private perplexityClient: any;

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
  }

  /**
   * Perform a deep web search for financial data
   */
  async performDeepSearch(query: string, context: string = ""): Promise<any> {
    try {
      const enhancedQuery = this.enhanceSearchQuery(query, context);

      const response = await this.perplexityClient.post('/chat/completions', {
        model: "llama-3.1-sonar-small-128k-online",
        messages: [
          {
            role: "system",
            content: "You are a financial research expert. Provide comprehensive, up-to-date financial information with specific data points, percentages, and dates. Include sources and be thorough in your analysis."
          },
          {
            role: "user",
            content: enhancedQuery
          }
        ],
        temperature: 0.1,
        max_tokens: 2000,
        return_citations: true
      });

      return {
        query: enhancedQuery,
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
   * Enhance search query with context for better results
   */
  private enhanceSearchQuery(query: string, context: string): string {
    const currentDate = new Date().toISOString().split('T')[0];
    const timeContext = `as of ${currentDate}`;

    let enhancedQuery = query;

    // Add time context if not present
    if (!query.includes('current') && !query.includes('latest') && !query.includes('today')) {
      enhancedQuery += ` ${timeContext}`;
    }

    // Add context if provided
    if (context) {
      enhancedQuery += `. Context: ${context}`;
    }

    // Add request for specific data points
    enhancedQuery += ". Please provide specific numbers, percentages, trends, and comprehensive analysis.";

    return enhancedQuery;
  }

  /**
   * Analyze financial trends using LLM
   */
  async analyzeFinancialTrendsWithLLM(data: any, userQuery: string): Promise<FinancialData> {
    try {
      // Default values
      const financialData: FinancialData = {
        liquidity: 50000,
        debt: 20000,
        investments: {
          stocks: 40000,
          bonds: 30000,
          realEstate: 80000,
          crypto: 10000
        },
        income: 120000,
        expenses: {
          housing: 36000,
          food: 12000,
          transportation: 6000,
          utilities: 3600,
          entertainment: 6000,
          healthcare: 4800,
          other: 9600
        },
        savings: 30000
      };

      // If we have real-time data, process it with LLM
      if (data && Object.keys(data).length > 0) {
        const analysisPrompt = `
          Analyze the following financial data and extract key insights about the user's financial situation.
          Focus on trends, opportunities, risks, and actionable insights.

          User Query: ${userQuery}
          Available Data: ${JSON.stringify(data, null, 2)}

          Return a JSON object with this structure:
          {
            "liquidity": number,
            "debt": number,
            "investments": { "assetClass": number },
            "income": number,
            "expenses": { "category": number },
            "savings": number,
            "marketData": { "instrument": data },
            "insights": ["insight1", "insight2"],
            "trends": ["trend1", "trend2"],
            "recommendations": ["rec1", "rec2"]
          }
        `;

        const response = await this.openai.chat.completions.create({
          model: "gpt-4",
          messages: [{ role: "user", content: analysisPrompt }],
          temperature: 0.3,
          max_tokens: 1500
        });

        try {
          const analysisResult = JSON.parse(response.choices[0].message.content);

          // Update our financial data with the analysis
          return {
            ...financialData,
            ...analysisResult,
            marketData: {
              ...financialData.marketData,
              ...analysisResult.marketData
            }
          };
        } catch (parseError) {
          console.error('Failed to parse financial analysis:', parseError);
          return financialData;
        }
      }

      return financialData;
    } catch (error) {
      console.error('Error analyzing financial trends:', error);
      // Return default values in case of error
      return {
        liquidity: 50000,
        debt: 20000,
        investments: {
          stocks: 40000,
          bonds: 30000,
          realEstate: 80000,
          crypto: 10000
        },
        income: 120000,
        expenses: {
          housing: 36000,
          food: 12000,
          transportation: 6000,
          utilities: 3600,
          entertainment: 6000,
          healthcare: 4800,
          other: 9600
        },
        savings: 30000
      };
    }
  }

  /**
   * Generate a 3D budget allocation visualization with LLM enhancement
   */
  async generateEnhanced3DBudgetAllocation(budgetData: { revenue: number; expenses: number }, context: string = ""): Promise<FinancialVisualization> {
    // Perform deep search for budget optimization insights
    const budgetOptimizationQuery = `Best practices for budget allocation and optimization for a budget with ${budgetData.revenue} revenue and ${budgetData.expenses} expenses`;
    const budgetInsights = await this.performDeepSearch(budgetOptimizationQuery, context);

    // Use LLM to analyze budget data and generate insights
    const budgetAnalysisPrompt = `
      Analyze this budget data and provide specific recommendations for optimization:
      - Revenue: $${budgetData.revenue}
      - Expenses: $${budgetData.expenses}
      - Profit: $${budgetData.revenue - budgetData.expenses}

      Recent Research: ${budgetInsights.content}

      Return a JSON object with:
      {
        "nodes": [
          { "id": "revenue", "value": number, "position": [0, 1, 0], "label": "Revenue", "color": "#4ade80" },
          { "id": "expenses", "value": number, "position": [2, -1, 0], "label": "Expenses", "color": "#f87171" },
          { "id": "profit", "value": number, "position": [1, 0, 0], "label": "Profit", "color": "#60a5fa" }
        ],
        "edges": [
          { "from": "revenue", "to": "expenses", "label": "cash flow", "value": number },
          { "from": "revenue", "to": "profit", "label": "net income", "value": number }
        ],
        "suggestions": ["specific suggestion 1", "specific suggestion 2"],
        "insights": ["insight 1", "insight 2"]
      }
    `;

    const response = await this.openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: budgetAnalysisPrompt }],
      temperature: 0.3,
      max_tokens: 1000
    });

    try {
      const visualizationData = JSON.parse(response.choices[0].message.content);

      return {
        type: "3DChart",
        chart: "budgetFlow",
        nodes: visualizationData.nodes,
        edges: visualizationData.edges,
        suggestions: visualizationData.suggestions,
        metadata: {
          dataSources: budgetInsights.sources,
          analysisDepth: "advanced",
          insights: visualizationData.insights
        }
      };
    } catch (parseError) {
      console.error('Failed to parse budget visualization:', parseError);

      // Fallback to basic visualization
      const nodes = [
        { id: "revenue", value: budgetData.revenue, position: [0, 1, 0], label: "Revenue", color: "#4ade80" },
        { id: "expenses", value: budgetData.expenses, position: [2, -1, 0], label: "Expenses", color: "#f87171" },
        { id: "profit", value: budgetData.revenue - budgetData.expenses, position: [1, 0, 0], label: "Profit", color: "#60a5fa" }
      ];

      const edges = [
        { from: "revenue", to: "expenses", label: "cash flow", value: budgetData.expenses },
        { from: "revenue", to: "profit", label: "net income", value: budgetData.revenue - budgetData.expenses }
      ];

      return {
        type: "3DChart",
        chart: "budgetFlow",
        nodes,
        edges,
        suggestions: [
          budgetData.revenue > budgetData.expenses 
            ? "Consider increasing investments with your surplus revenue" 
            : "Look for opportunities to reduce expenses or increase revenue"
        ],
        metadata: {
          dataSources: ["OpenAI Analysis"],
          analysisDepth: "basic",
          insights: ["Basic analysis performed due to parsing error"]
        }
      };
    }
  }

  /**
   * Generate a 3D market trends visualization with LLM enhancement
   */
  async generateEnhanced3DMarketTrends(marketData: any, userQuery: string): Promise<FinancialVisualization> {
    // Perform deep search for current market trends
    const marketTrendsQuery = `Current financial market trends, analysis, and forecasts for ${userQuery}`;
    const marketInsights = await this.performDeepSearch(marketTrendsQuery);

    // Use LLM to analyze market data and generate visualization
    const marketAnalysisPrompt = `
      Analyze this market data and create a comprehensive 3D market trends visualization:

      User Query: ${userQuery}
      Market Data: ${JSON.stringify(marketData, null, 2)}
      Market Research: ${marketInsights.content}

      Create a visualization that shows:
      1. Key market instruments and their relationships
      2. Market trends and correlations
      3. Potential investment opportunities

      Return a JSON object with:
      {
        "nodes": [
          { "id": "instrument1", "value": number, "position": [x, y, z], "label": "Name", "color": "hex" },
          ...
        ],
        "edges": [
          { "from": "instrument1", "to": "instrument2", "label": "relationship", "value": strength },
          ...
        ],
        "suggestions": ["specific suggestion 1", "specific suggestion 2"],
        "insights": ["market insight 1", "market insight 2"]
      }
    `;

    const response = await this.openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: marketAnalysisPrompt }],
      temperature: 0.3,
      max_tokens: 1500
    });

    try {
      const visualizationData = JSON.parse(response.choices[0].message.content);

      return {
        type: "3DChart",
        chart: "marketTrends",
        nodes: visualizationData.nodes,
        edges: visualizationData.edges,
        suggestions: visualizationData.suggestions,
        metadata: {
          dataSources: marketInsights.sources,
          analysisDepth: "advanced",
          insights: visualizationData.insights
        }
      };
    } catch (parseError) {
      console.error('Failed to parse market trends visualization:', parseError);

      // Fallback to basic visualization
      const nodes: any[] = [];
      const edges: any[] = [];

      if (marketData && marketData.marketData) {
        let index = 0;
        for (const [instrument, data] of Object.entries(marketData.marketData)) {
          const position: [number, number, number] = [
            Math.cos(index * (Math.PI * 2) / Object.keys(marketData.marketData).length) * 2,
            0,
            Math.sin(index * (Math.PI * 2) / Object.keys(marketData.marketData).length) * 2
          ];

          nodes.push({
            id: instrument,
            value: 100,
            position,
            label: instrument,
            color: index % 2 === 0 ? "#60a5fa" : "#a78bfa"
          });

          if (index > 0) {
            edges.push({
              from: Object.keys(marketData.marketData)[index - 1],
              to: instrument,
              label: "correlation"
            });
          }

          index++;
        }
      }

      return {
        type: "3DChart",
        chart: "marketTrends",
        nodes,
        edges,
        suggestions: [
          "Diversify your portfolio across different asset classes",
          "Monitor market trends regularly to adjust your investment strategy"
        ],
        metadata: {
          dataSources: ["OpenAI Analysis"],
          analysisDepth: "basic",
          insights: ["Basic analysis performed due to parsing error"]
        }
      };
    }
  }

  /**
   * Generate a 3D portfolio allocation visualization with LLM enhancement
   */
  async generateEnhanced3DPortfolioAllocation(portfolioData: FinancialData, userQuery: string): Promise<FinancialVisualization> {
    // Perform deep search for portfolio optimization strategies
    const portfolioOptimizationQuery = `Modern portfolio optimization strategies, diversification best practices, and risk management for ${userQuery}`;
    const portfolioInsights = await this.performDeepSearch(portfolioOptimizationQuery);

    // Use LLM to analyze portfolio data and generate visualization
    const portfolioAnalysisPrompt = `
      Analyze this portfolio data and create an optimized 3D portfolio allocation visualization:

      User Query: ${userQuery}
      Portfolio Data: ${JSON.stringify(portfolioData, null, 2)}
      Portfolio Research: ${portfolioInsights.content}

      Create a visualization that shows:
      1. Current asset allocation
      2. Recommended allocation based on modern portfolio theory
      3. Risk distribution across assets
      4. Potential optimization opportunities

      Return a JSON object with:
      {
        "nodes": [
          { "id": "asset1", "value": number, "position": [x, y, z], "label": "Name", "color": "hex" },
          ...
        ],
        "edges": [
          { "from": "central", "to": "asset1", "label": "allocation %", "value": percentage },
          ...
        ],
        "suggestions": ["specific suggestion 1", "specific suggestion 2"],
        "insights": ["portfolio insight 1", "portfolio insight 2"]
      }
    `;

    const response = await this.openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: portfolioAnalysisPrompt }],
      temperature: 0.3,
      max_tokens: 1500
    });

    try {
      const visualizationData = JSON.parse(response.choices[0].message.content);

      return {
        type: "3DChart",
        chart: "portfolioAllocation",
        nodes: visualizationData.nodes,
        edges: visualizationData.edges,
        suggestions: visualizationData.suggestions,
        metadata: {
          dataSources: portfolioInsights.sources,
          analysisDepth: "advanced",
          insights: visualizationData.insights
        }
      };
    } catch (parseError) {
      console.error('Failed to parse portfolio allocation visualization:', parseError);

      // Fallback to basic visualization
      const nodes = [
        {
          id: "portfolio",
          value: portfolioData.liquidity + portfolioData.savings + 
                 Object.values(portfolioData.investments).reduce((sum, val) => sum + val, 0),
          position: [0, 0, 0],
          label: "Total Portfolio",
          color: "#fbbf24",
          size: 1.5
        }
      ];

      const edges = [];

      // Add investment nodes
      let index = 0;
      for (const [assetClass, value] of Object.entries(portfolioData.investments)) {
        const position: [number, number, number] = [
          Math.cos(index * (Math.PI * 2) / Object.keys(portfolioData.investments).length) * 3,
          1,
          Math.sin(index * (Math.PI * 2) / Object.keys(portfolioData.investments).length) * 3
        ];

        nodes.push({
          id: assetClass,
          value: value as number,
          position,
          label: assetClass,
          color: this.getAssetClassColor(assetClass)
        });

        // Connect to portfolio
        edges.push({
          from: "portfolio",
          to: assetClass,
          label: `${((value as number) / nodes[0].value * 100).toFixed(1)}%`,
          value: value as number
        });

        index++;
      }

      // Add liquidity node
      nodes.push({
        id: "liquidity",
        value: portfolioData.liquidity,
        position: [0, -1, 2],
        label: "Liquidity",
        color: "#60a5fa"
      });

      edges.push({
        from: "portfolio",
        to: "liquidity",
        label: `${((portfolioData.liquidity / nodes[0].value) * 100).toFixed(1)}%`,
        value: portfolioData.liquidity
      });

      // Add savings node
      nodes.push({
        id: "savings",
        value: portfolioData.savings,
        position: [0, -1, -2],
        label: "Savings",
        color: "#34d399"
      });

      edges.push({
        from: "portfolio",
        to: "savings",
        label: `${((portfolioData.savings / nodes[0].value) * 100).toFixed(1)}%`,
        value: portfolioData.savings
      });

      return {
        type: "3DChart",
        chart: "portfolioAllocation",
        nodes,
        edges,
        suggestions: [
          portfolioData.liquidity / nodes[0].value < 0.1 
            ? "Consider increasing your emergency fund for better financial security" 
            : "Your liquidity position looks healthy",
          "Review your investment allocation quarterly to ensure it aligns with your goals"
        ],
        metadata: {
          dataSources: ["OpenAI Analysis"],
          analysisDepth: "basic",
          insights: ["Basic analysis performed due to parsing error"]
        }
      };
    }
  }

  /**
   * Generate a 3D business process visualization with LLM enhancement
   */
  async generateEnhanced3DBusinessProcess(businessData: any, userQuery: string): Promise<FinancialVisualization> {
    // Perform deep search for business process optimization
    const businessProcessQuery = `Modern business process optimization, efficiency strategies, and workflow management for ${userQuery}`;
    const businessInsights = await this.performDeepSearch(businessProcessQuery);

    // Use LLM to analyze business data and generate visualization
    const businessAnalysisPrompt = `
      Analyze this business context and create an optimized 3D business process visualization:

      User Query: ${userQuery}
      Business Context: ${JSON.stringify(businessData, null, 2)}
      Business Research: ${businessInsights.content}

      Create a visualization that shows:
      1. Key business processes and their relationships
      2. Optimization opportunities
      3. Efficiency metrics and KPIs
      4. Recommended process improvements

      Return a JSON object with:
      {
        "nodes": [
          { "id": "process1", "value": number, "position": [x, y, z], "label": "Name", "color": "hex" },
          ...
        ],
        "edges": [
          { "from": "process1", "to": "process2", "label": "relationship", "value": strength },
          ...
        ],
        "suggestions": ["specific suggestion 1", "specific suggestion 2"],
        "insights": ["business insight 1", "business insight 2"]
      }
    `;

    const response = await this.openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: businessAnalysisPrompt }],
      temperature: 0.3,
      max_tokens: 1500
    });

    try {
      const visualizationData = JSON.parse(response.choices[0].message.content);

      return {
        type: "3DFlow",
        chart: "businessProcess",
        nodes: visualizationData.nodes,
        edges: visualizationData.edges,
        suggestions: visualizationData.suggestions,
        metadata: {
          dataSources: businessInsights.sources,
          analysisDepth: "advanced",
          insights: visualizationData.insights
        }
      };
    } catch (parseError) {
      console.error('Failed to parse business process visualization:', parseError);

      // Fallback to basic visualization
      const nodes = [
        { id: "planning", value: 100, position: [0, 0, 0], label: "Planning", color: "#a78bfa" },
        { id: "execution", value: 100, position: [3, 0, 0], label: "Execution", color: "#60a5fa" },
        { id: "monitoring", value: 100, position: [6, 0, 0], label: "Monitoring", color: "#34d399" },
        { id: "optimization", value: 100, position: [9, 0, 0], label: "Optimization", color: "#fbbf24" }
      ];

      const edges = [
        { from: "planning", to: "execution", label: "strategy implementation" },
        { from: "execution", to: "monitoring", label: "performance tracking" },
        { from: "monitoring", to: "optimization", label: "improvement identification" },
        { from: "optimization", to: "planning", label: "feedback loop" }
      ];

      return {
        type: "3DFlow",
        chart: "businessProcess",
        nodes,
        edges,
        suggestions: [
          "Ensure regular communication between all process stages",
          "Implement KPIs to measure success at each stage"
        ],
        metadata: {
          dataSources: ["OpenAI Analysis"],
          analysisDepth: "basic",
          insights: ["Basic analysis performed due to parsing error"]
        }
      };
    }
  }

  /**
   * Generate appropriate visualization based on user intent and data with LLM enhancement
   */
  async generateEnhancedVisualization(
    intent: string, 
    data: any, 
    message: string
  ): Promise<FinancialVisualization | null> {
    try {
      // First, analyze financial trends with LLM
      const financialData = await this.analyzeFinancialTrendsWithLLM(data, message);

      switch (intent) {
        case 'portfolio_analysis':
          return await this.generateEnhanced3DPortfolioAllocation(financialData, message);

        case 'investment_advice':
          // For investment advice, we'll create a market trends visualization
          return await this.generateEnhanced3DMarketTrends(data, message);

        case 'budget_analysis':
          // Extract budget data from message or use defaults
          const budgetData = data?.budgetData || { revenue: 120000, expenses: 80000 };
          return await this.generateEnhanced3DBudgetAllocation(budgetData, message);

        case 'business_planning':
          // Generate a business process visualization
          return await this.generateEnhanced3DBusinessProcess(data || {}, message);

        default:
          // For other intents, we can ask AI what visualization would be most appropriate
          if (data && Object.keys(data).length > 0) {
            return await this.generateAIVisualization(intent, data, message);
          }
          return null;
      }
    } catch (error) {
      console.error('Error generating enhanced visualization:', error);
      return null;
    }
  }

  /**
   * Let AI determine the best visualization for the given data
   */
  private async generateAIVisualization(
    intent: string,
    data: any,
    message: string
  ): Promise<FinancialVisualization | null> {
    try {
      // First, perform a deep search to get more context
      const contextQuery = `Financial analysis and visualization best practices for ${intent} related to ${message}`;
      const contextData = await this.performDeepSearch(contextQuery);

      const prompt = `
        Based on the following user query, financial data, and research context, determine what type of 3D visualization would be most helpful.
        Use the research context to enhance your analysis.

        User Intent: ${intent}
        User Message: ${message}
        Available Data: ${JSON.stringify(data, null, 2)}
        Research Context: ${contextData.content}

        Choose one of these visualization types: "3DChart", "3DFlow", "3DMap", "3DBoard"
        And one of these chart types: "budgetFlow", "marketTrends", "portfolioAllocation", "businessProcess"

        Your response should be a JSON object with this structure:
        {
          "type": "visualization type",
          "chart": "chart type",
          "nodes": [
            { "id": "node1", "value": 100, "position": [0, 1, 0], "label": "Node 1" },
            { "id": "node2", "value": 200, "position": [2, -1, 0], "label": "Node 2" }
          ],
          "edges": [
            { "from": "node1", "to": "node2", "label": "connection" }
          ],
          "suggestions": ["Suggestion 1", "Suggestion 2"],
          "insights": ["Insight 1", "Insight 2"]
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: "gpt-4",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 1500
      });

      try {
        const visualizationData = JSON.parse(response.choices[0].message.content);

        return {
          type: visualizationData.type,
          chart: visualizationData.chart,
          nodes: visualizationData.nodes,
          edges: visualizationData.edges,
          suggestions: visualizationData.suggestions,
          metadata: {
            dataSources: contextData.sources,
            analysisDepth: "advanced",
            insights: visualizationData.insights
          }
        } as FinancialVisualization;
      } catch (parseError) {
        console.error('Failed to parse AI visualization response:', parseError);
        return null;
      }
    } catch (error) {
      console.error('Error generating AI visualization:', error);
      return null;
    }
  }

  /**
   * Get color for asset class
   */
  private getAssetClassColor(assetClass: string): string {
    const colorMap: Record<string, string> = {
      stocks: "#60a5fa",
      bonds: "#34d399",
      realEstate: "#fbbf24",
      crypto: "#a78bfa",
      commodities: "#f87171",
      cash: "#d1d5db"
    };

    return colorMap[assetClass.toLowerCase()] || "#d1d5db";
  }
}

export default EnhancedFinancialVisualizationService;
