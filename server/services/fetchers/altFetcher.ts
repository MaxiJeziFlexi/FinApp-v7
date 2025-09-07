
import { z } from "zod";
import { MarketData, MarketDataError } from "../../schemas/marketData";

/**
 * Alternative market data fetcher using Yahoo Finance and Coinbase APIs
 * Provides fallback data source when Perplexity is unavailable
 */
export class AltFetcher {
  private yahooApiKey: string;
  private timeout = 3000; // 3 seconds timeout

  constructor() {
    this.yahooApiKey = process.env.YAHOO_API_KEY || '';
    if (!this.yahooApiKey) {
      console.warn('YAHOO_API_KEY not set, Yahoo Finance fetcher will use public API with limitations');
    }
  }

  /**
   * Fetch market data using Yahoo Finance or Coinbase API
   * @param symbol - The financial symbol to fetch data for
   * @param market - Type of market (stock, crypto, commodity)
   * @returns Promise<MarketData> Validated market data
   */
  async fetchMarketData(symbol: string, market: 'stock' | 'crypto' | 'commodity' = 'stock'): Promise<MarketData> {
    try {
      // For crypto, use Coinbase API
      if (market === 'crypto') {
        return await this.fetchCryptoData(symbol);
      }

      // For stocks and commodities, use Yahoo Finance
      return await this.fetchYahooData(symbol);
    } catch (error) {
      console.error('Alt fetch error:', error);
      throw new MarketDataError({
        symbol,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now(),
        sources: []
      });
    }
  }

  /**
   * Fetch cryptocurrency data from Coinbase API
   * @param symbol - Cryptocurrency symbol (BTC, ETH, etc.)
   * @returns Promise<MarketData> Validated market data
   */
  private async fetchCryptoData(symbol: string): Promise<MarketData> {
    const normalizedSymbol = symbol.toUpperCase();

    try {
      // Use Coinbase API for crypto data
      const response = await fetch(`https://api.coinbase.com/v2/prices/${normalizedSymbol}-USD/spot`, {
        signal: AbortSignal.timeout(this.timeout)
      });

      if (!response.ok) {
        throw new Error(`Coinbase API error: ${response.status}`);
      }

      const data = await response.json();
      const price = parseFloat(data.data.amount);
      const timestamp = Date.now();

      // Get additional market data from another source for volume
      const volumeResponse = await fetch(`https://api.coinbase.com/v2/exchange-rates?currency=${normalizedSymbol}`, {
        signal: AbortSignal.timeout(this.timeout)
      });

      if (volumeResponse.ok) {
        const volumeData = await volumeResponse.json();
        const usdVolume = volumeData.data.rates?.USD || '0';

        return MarketData.parse({
          symbol: normalizedSymbol,
          price,
          change: 0, // Not directly available from spot price
          percentChange: 0, // Not directly available from spot price
          timestamp,
          sources: ['Coinbase'],
          analysis: `Current ${normalizedSymbol} price from Coinbase: $${price.toFixed(2)}`
        });
      }

      // Fallback if volume fetch fails
      return MarketData.parse({
        symbol: normalizedSymbol,
        price,
        change: 0,
        percentChange: 0,
        timestamp,
        sources: ['Coinbase'],
        analysis: `Current ${normalizedSymbol} price from Coinbase: $${price.toFixed(2)}`
      });

    } catch (error) {
      throw new Error(`Failed to fetch crypto data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Fetch stock/commodity data from Yahoo Finance
   * @param symbol - Stock symbol (AAPL, MSFT, etc.)
   * @returns Promise<MarketData> Validated market data
   */
  private async fetchYahooData(symbol: string): Promise<MarketData> {
    const normalizedSymbol = symbol.toUpperCase();

    try {
      // Use Yahoo Finance API
      const response = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${normalizedSymbol}`, {
        signal: AbortSignal.timeout(this.timeout)
      });

      if (!response.ok) {
        throw new Error(`Yahoo Finance API error: ${response.status}`);
      }

      const data = await response.json();
      const chart = data.chart?.result?.[0];

      if (!chart || !chart.meta?.regularMarketPrice) {
        throw new Error('Invalid response from Yahoo Finance');
      }

      const price = chart.meta.regularMarketPrice;
      const timestamp = chart.meta.regularMarketTime * 1000; // Convert to ms

      // Calculate change and percent change
      let change = 0;
      let percentChange = 0;

      if (chart.indicators?.quote?.[0]?.close?.length > 1) {
        const previousClose = chart.indicators.quote[0].close[chart.indicators.quote[0].close.length - 2];
        change = price - previousClose;
        percentChange = (change / previousClose) * 100;
      }

      return MarketData.parse({
        symbol: normalizedSymbol,
        price,
        change,
        percentChange,
        timestamp,
        sources: ['Yahoo Finance'],
        analysis: `Current ${normalizedSymbol} price from Yahoo Finance: $${price.toFixed(2)}`
      });

    } catch (error) {
      throw new Error(`Failed to fetch Yahoo data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

// Export singleton instance
export const altFetcher = new AltFetcher();
