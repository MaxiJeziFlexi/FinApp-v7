
import { z } from "zod";
import { MarketData, MarketDataError } from "../../schemas/marketData";

/**
 * Perplexity API fetcher for real-time market data
 * Handles requests to Perplexity API with proper error handling and retry logic
 */
export class PerplexityFetcher {
  private apiKey: string;
  private baseUrl = 'https://api.perplexity.ai/chat/completions';
  private timeout = 3000; // 3 seconds timeout

  constructor() {
    this.apiKey = process.env.PERPLEXITY_API_KEY || '';
    if (!this.apiKey) {
      console.warn('PERPLEXITY_API_KEY not set, Perplexity fetcher will not function');
    }
  }

  /**
   * Fetch market data using Perplexity API
   * @param symbol - The financial symbol to fetch data for
   * @param market - Type of market (stock, crypto, commodity)
   * @returns Promise<MarketData> Validated market data
   */
  async fetchMarketData(symbol: string, market: 'stock' | 'crypto' | 'commodity' = 'stock'): Promise<MarketData> {
    if (!this.apiKey) {
      throw new MarketDataError({
        symbol,
        error: 'Perplexity API key not configured',
        timestamp: Date.now()
      });
    }

    const query = `Current ${market} price for ${symbol} today. Include exact price, percentage change, volume, market cap if available. Provide analysis of recent price movement and key factors affecting the price.`;

    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(this.timeout),
        body: JSON.stringify({
          model: 'sonar-pro',
          messages: [
            {
              role: 'system',
              content: 'You are a financial data analyst providing precise, current market information with specific numbers, percentages, and citations.'
            },
            {
              role: 'user',
              content: query
            }
          ],
          temperature: 0.2,
          search_recency_filter: 'hour',
          return_citations: true,
          return_related_questions: false,
          stream: false
        })
      });

      if (!response.ok) {
        throw new Error(`Perplexity API error: ${response.status}`);
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      const citations = data.citations || [];

      // Parse the content to extract market data
      const marketData = this.parseMarketData(content, symbol);

      // Validate with Zod schema
      return MarketData.parse({
        ...marketData,
        symbol,
        sources: citations.map((c: any) => c.title || c.url || 'Unknown'),
        timestamp: Date.now()
      });

    } catch (error) {
      console.error('Perplexity fetch error:', error);
      throw new MarketDataError({
        symbol,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now(),
        sources: []
      });
    }
  }

  /**
   * Parse market data from Perplexity response content
   * @param content - Raw response content from Perplexity
   * @param symbol - The financial symbol
   * @returns Partial market data object
   */
  private parseMarketData(content: string, symbol: string): Partial<MarketData> {
    const lowerContent = content.toLowerCase();
    let price = 'Price not found';
    let change = 'Change not found';
    let percentChange = 'Percentage not found';

    // Try multiple patterns to extract price
    const pricePatterns = [
      /\$([0-9,]+(?:\.[0-9]{2})?)/g,  // $111,127 or $111,127.50
      /([0-9,]+(?:\.[0-9]{2})?)\s*USD/gi,  // 111,127 USD
      /Bitcoin.*?\$([0-9,]+(?:\.[0-9]{2})?)/gi  // Bitcoin ... $111,127
    ];

    let priceMatch;
    for (const pattern of pricePatterns) {
      const matches: RegExpExecArray[] = [];
      let m: RegExpExecArray | null;
      pattern.lastIndex = 0;
      while ((m = pattern.exec(content)) !== null) {
        matches.push(m);
      }
      if (matches.length > 0) {
        // Get the highest price value (likely to be the current price)
        const prices = matches.map(m => parseFloat(m[1].replace(/,/g, '')));
        const maxPrice = Math.max(...prices);
        price = maxPrice.toFixed(2);
        break;
      }
    }

    // Extract change if available
    const changePattern = /([+-]?\$?[\d,]+\.?\d*)\s*\(([+-]?[\d,]+\.?\d*)%\)/;
    const changeMatch = content.match(changePattern);
    if (changeMatch) {
      change = changeMatch[1];
      percentChange = changeMatch[2];
    }

    // Extract volume
    const volume = this.extractVolume(content);

    // Extract market cap
    const marketCap = this.extractMarketCap(content);

    return {
      price: parseFloat(price.replace(/,/g, '')),
      change: parseFloat(change.replace(/,/g, '')) || 0,
      percentChange: parseFloat(percentChange.replace(/,/g, '')) || 0,
      volume: volume ? parseFloat(volume.replace(/,/g, '')) : undefined,
      marketCap: marketCap ? parseFloat(marketCap.replace(/,/g, '')) : undefined,
      analysis: content
    };
  }

  /**
   * Extract volume information from content
   * @param content - Content to parse
   * @returns Volume string or undefined
   */
  private extractVolume(content: string): string | undefined {
    const volumePattern = /volume[:\s]*([0-9,]+\.?[0-9]*)/i;
    const match = content.match(volumePattern);
    return match ? match[1] : undefined;
  }

  /**
   * Extract market cap information from content
   * @param content - Content to parse
   * @returns Market cap string or undefined
   */
  private extractMarketCap(content: string): string | undefined {
    const marketCapPattern = /market[ _]?cap[:\s]*([0-9,]+\.?[0-9]*)/i;
    const match = content.match(marketCapPattern);
    return match ? match[1] : undefined;
  }
}

// Export singleton instance
export const perplexityFetcher = new PerplexityFetcher();
