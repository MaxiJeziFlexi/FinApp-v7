import { db } from "../db";
import OpenAI from "openai";

// Define types for our financial visualizations
export interface FinancialVisualization {
  type: "3DChart" | "3DFlow" | "3DMap" | "3DBoard";
  chart: "budgetFlow" | "marketTrends" | "portfolioAllocation" | "businessProcess";
  nodes: VisualizationNode[];
  edges: VisualizationEdge[];
  suggestions: string[];
}

interface VisualizationNode {
  id: string;
  value: number;
  position: [number, number, number];
  label?: string;
  color?: string;
  size?: number;
}

interface VisualizationEdge {
  from: string;
  to: string;
  label?: string;
  value?: number;
  color?: string;
}

interface FinancialData {
  liquidity: number;
  debt: number;
  investments: Record<string, number>;
  income: number;
  expenses: Record<string, number>;
  savings: number;
}

class FinancialVisualizationService {
  private openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  /**
   * Generate a 3D budget allocation visualization
   */
  generate3DBudgetAllocation(budgetData: { revenue: number; expenses: number }): FinancialVisualization {
    const nodes: VisualizationNode[] = [
      { id: "revenue", value: budgetData.revenue, position: [0, 1, 0], label: "Revenue", color: "#4ade80" },
      { id: "expenses", value: budgetData.expenses, position: [2, -1, 0], label: "Expenses", color: "#f87171" },
      { id: "profit", value: budgetData.revenue - budgetData.expenses, position: [1, 0, 0], label: "Profit", color: "#60a5fa" }
    ];

    const edges: VisualizationEdge[] = [
      { from: "revenue", to: "expenses", label: "cash flow", value: budgetData.expenses },
      { from: "revenue", to: "profit", label: "net income", value: budgetData.revenue - budgetData.expenses }
    ];

    const suggestions = [
      budgetData.revenue > budgetData.expenses 
        ? "Consider increasing investments with your surplus revenue" 
        : "Look for opportunities to reduce expenses or increase revenue"
    ];

    return {
      type: "3DChart",
      chart: "budgetFlow",
      nodes,
      edges,
      suggestions
    };
  }

  /**
   * Generate a 3D market trends visualization
   */
  generate3DMarketTrends(marketData: any): FinancialVisualization {
    const nodes: VisualizationNode[] = [];
    const edges: VisualizationEdge[] = [];

    // Process market data to create nodes and edges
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
          value: 100, // Default value, would be calculated from actual data
          position,
          label: instrument,
          color: index % 2 === 0 ? "#60a5fa" : "#a78bfa"
        });

        // Create edges between related instruments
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

    const suggestions = [
      "Diversify your portfolio across different asset classes",
      "Monitor market trends regularly to adjust your investment strategy"
    ];

    return {
      type: "3DChart",
      chart: "marketTrends",
      nodes,
      edges,
      suggestions
    };
  }

  /**
   * Generate a 3D portfolio allocation visualization
   */
  generate3DPortfolioAllocation(portfolioData: FinancialData): FinancialVisualization {
    const nodes: VisualizationNode[] = [];
    const edges: VisualizationEdge[] = [];

    // Add main portfolio node
    nodes.push({
      id: "portfolio",
      value: portfolioData.liquidity + portfolioData.savings + 
             Object.values(portfolioData.investments).reduce((sum, val) => sum + val, 0),
      position: [0, 0, 0],
      label: "Total Portfolio",
      color: "#fbbf24",
      size: 1.5
    });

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
        value,
        position,
        label: assetClass,
        color: this.getAssetClassColor(assetClass)
      });

      // Connect to portfolio
      edges.push({
        from: "portfolio",
        to: assetClass,
        label: `${((value / nodes[0].value) * 100).toFixed(1)}%`,
        value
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

    const suggestions = [
      portfolioData.liquidity / nodes[0].value < 0.1 
        ? "Consider increasing your emergency fund for better financial security" 
        : "Your liquidity position looks healthy",
      "Review your investment allocation quarterly to ensure it aligns with your goals"
    ];

    return {
      type: "3DChart",
      chart: "portfolioAllocation",
      nodes,
      edges,
      suggestions
    };
  }

  /**
   * Generate a 3D business process flow visualization
   */
  generate3DBusinessProcess(businessData: any): FinancialVisualization {
    const nodes: VisualizationNode[] = [
      { id: "planning", value: 100, position: [0, 0, 0], label: "Planning", color: "#a78bfa" },
      { id: "execution", value: 100, position: [3, 0, 0], label: "Execution", color: "#60a5fa" },
      { id: "monitoring", value: 100, position: [6, 0, 0], label: "Monitoring", color: "#34d399" },
      { id: "optimization", value: 100, position: [9, 0, 0], label: "Optimization", color: "#fbbf24" }
    ];

    const edges: VisualizationEdge[] = [
      { from: "planning", to: "execution", label: "strategy implementation" },
      { from: "execution", to: "monitoring", label: "performance tracking" },
      { from: "monitoring", to: "optimization", label: "improvement identification" },
      { from: "optimization", to: "planning", label: "feedback loop" }
    ];

    const suggestions = [
      "Ensure regular communication between all process stages",
      "Implement KPIs to measure success at each stage"
    ];

    return {
      type: "3DFlow",
      chart: "businessProcess",
      nodes,
      edges,
      suggestions
    };
  }

  /**
   * Analyze financial trends from real-time data
   */
  analyzeFinancialTrends(realTimeData: any): FinancialData {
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

    // If we have real-time data, try to extract financial information
    if (realTimeData && realTimeData.marketData) {
      // This would normally process the real-time data to update the financialData object
      // For now, we'll just keep the default values
    }

    return financialData;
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

  /**
   * Generate appropriate visualization based on user intent and data
   */
  async generateVisualization(
    intent: string, 
    data: any, 
    message: string
  ): Promise<FinancialVisualization | null> {
    try {
      switch (intent) {
        case 'portfolio_analysis':
          const financialData = this.analyzeFinancialTrends(data);
          return this.generate3DPortfolioAllocation(financialData);

        case 'investment_advice':
          // For investment advice, we'll create a market trends visualization
          return this.generate3DMarketTrends(data);

        case 'budget_analysis':
          // Extract budget data from message or use defaults
          const budgetData = data?.budgetData || { revenue: 120000, expenses: 80000 };
          return this.generate3DBudgetAllocation(budgetData);

        case 'business_planning':
          // Generate a business process visualization
          return this.generate3DBusinessProcess(data || {});

        default:
          // For other intents, we can ask AI what visualization would be most appropriate
          if (data && Object.keys(data).length > 0) {
            return await this.generateAIVisualization(intent, data, message);
          }
          return null;
      }
    } catch (error) {
      console.error('Error generating visualization:', error);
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
      const prompt = `
        Based on the following user query and financial data, determine what type of 3D visualization would be most helpful.
        Respond with a JSON object describing the visualization.

        User Intent: ${intent}
        User Message: ${message}
        Available Data: ${JSON.stringify(data, null, 2)}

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
          "suggestions": ["Suggestion 1", "Suggestion 2"]
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: "gpt-4",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 1000
      });

      try {
        return JSON.parse(response.choices[0].message.content) as FinancialVisualization;
      } catch (parseError) {
        console.error('Failed to parse AI visualization response:', parseError);
        return null;
      }
    } catch (error) {
      console.error('Error generating AI visualization:', error);
      return null;
    }
  }
}

export default new FinancialVisualizationService();
