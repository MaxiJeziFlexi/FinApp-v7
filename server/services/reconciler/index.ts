
import { MarketData, MarketDataError } from "../../schemas/marketData";
import { perplexityFetcher } from "../fetchers/perplexityFetcher";
import { altFetcher } from "../fetchers/altFetcher";

/**
 * Market data reconciler that combines data from multiple sources
 * Implements median calculation with tolerance checking for data consistency
 */
export class DataReconciler {
  private tolerance = 0.15; // 0.15% tolerance for price agreement

  /**
   * Get reconciled market data from multiple sources
   * @param symbol - The financial symbol to fetch
   * @param market - Type of market (stock, crypto, commodity)
   * @returns Promise<MarketData> Reconciled and validated market data
   */
  async reconcileMarketData(symbol: string, market: 'stock' | 'crypto' | 'commodity' = 'stock'): Promise<MarketData> {
    const sources: MarketData[] = [];
    const errors: MarketDataError[] = [];

    try {
      // Fetch from Perplexity
      try {
        const perplexityData = await perplexityFetcher.fetchMarketData(symbol, market);
        sources.push(perplexityData);
      } catch (error) {
        if (error instanceof MarketDataError) {
          errors.push(error);
        }
      }

      // Fetch from alternative source
      try {
        const altData = await altFetcher.fetchMarketData(symbol, market);
        sources.push(altData);
      } catch (error) {
        if (error instanceof MarketDataError) {
          errors.push(error);
        }
      }

      // If we have at least one valid source, reconcile the data
      if (sources.length > 0) {
        return this.reconcile(sources, symbol);
      }

      // If all sources failed, throw the first error
      if (errors.length > 0) {
        throw errors[0];
      }

      throw new MarketDataError({
        symbol,
        error: 'No data sources available',
        timestamp: Date.now()
      });

    } catch (error) {
      console.error('Reconciliation error:', error);
      throw error;
    }
  }

  /**
   * Reconcile data from multiple sources using median calculation
   * @param sources - Array of market data from different sources
   * @param symbol - The financial symbol
   * @returns MarketData Reconciled data
   */
  private reconcile(sources: MarketData[], symbol: string): MarketData {
    if (sources.length === 1) {
      // Only one source, return it directly
      return sources[0];
    }

    // Extract prices from all sources
    const prices = sources.map(source => source.price);

    // Calculate median price
    const medianPrice = this.calculateMedian(prices);

    // Filter sources within tolerance
    const validSources = sources.filter(source => {
      const priceDiff = Math.abs(source.price - medianPrice) / medianPrice;
      return priceDiff <= this.tolerance;
    });

    if (validSources.length === 0) {
      // No sources within tolerance, use the median
      console.warn(`No sources within tolerance for ${symbol}, using median price`);
      const medianSource = {
        ...sources[0],
        price: medianPrice,
        sources: sources.flatMap(s => s.sources)
      };
      return MarketData.parse(medianSource);
    }

    // Calculate average from valid sources
    const avgPrice = validSources.reduce((sum, source) => sum + source.price, 0) / validSources.length;
    const avgChange = validSources.reduce((sum, source) => sum + source.change, 0) / validSources.length;
    const avgPercentChange = validSources.reduce((sum, source) => sum + source.percentChange, 0) / validSources.length;

    // Combine sources
    const combinedSources = validSources.flatMap(source => source.sources);

    // Create reconciled data
    const reconciledData: Partial<MarketData> = {
      symbol,
      price: avgPrice,
      change: avgChange,
      percentChange: avgPercentChange,
      volume: this.getMostCommonValue(validSources.map(s => s.volume)),
      marketCap: this.getMostCommonValue(validSources.map(s => s.marketCap)),
      sources: [...new Set(combinedSources)], // Remove duplicates
      timestamp: Date.now(),
      analysis: `Reconciled data from ${validSources.length} sources with ${this.tolerance * 100}% tolerance`
    };

    // Validate and return
    return MarketData.parse(reconciledData);
  }

  /**
   * Calculate median value from array of numbers
   * @param values - Array of numbers
   * @returns Median value
   */
  private calculateMedian(values: number[]): number {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);

    if (sorted.length % 2 === 0) {
      return (sorted[mid - 1] + sorted[mid]) / 2;
    }

    return sorted[mid];
  }

  /**
   * Get the most common value from an array of optional values
   * @param values - Array of optional values
   * @returns Most common value or undefined
   */
  private getMostCommonValue<T>(values: (T | undefined)[]): T | undefined {
    const definedValues = values.filter(v => v !== undefined) as T[];

    if (definedValues.length === 0) {
      return undefined;
    }

    if (definedValues.length === 1) {
      return definedValues[0];
    }

    // Count occurrences of each value
    const counts = new Map<T, number>();
    for (const value of definedValues) {
      counts.set(value, (counts.get(value) || 0) + 1);
    }

    // Find the most common value
    let maxCount = 0;
    let mostCommon: T | undefined = undefined;

    for (const [value, count] of counts) {
      if (count > maxCount) {
        maxCount = count;
        mostCommon = value;
      }
    }

    return mostCommon;
  }
}

// Export singleton instance
export const dataReconciler = new DataReconciler();
