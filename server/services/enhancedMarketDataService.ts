
import { MarketData, MarketDataError } from "../../schemas/marketData";
import { dataReconciler } from "../reconciler";
import { policyService } from "../policy";
import { snapshotFormatter } from "../formatters/snapshot";
import { cacheService } from "../cache";
import { v4 as uuidv4 } from 'uuid';

/**
 * Enhanced market data service that integrates all components:
 * - Fetching from multiple sources
 * - Data reconciliation
 * - Policy enforcement (TTL, retries, circuit breaker)
 * - Caching
 * - Snapshot creation
 */
export class EnhancedMarketDataService {
  /**
   * Get a market data snapshot for a symbol
   * @param symbol - The financial symbol
   * @param market - Type of market (stock, crypto, commodity)
   * @returns Promise<MarketDataSnapshot> Market data snapshot
   */
  async getMarketSnapshot(symbol: string, market: 'stock' | 'crypto' | 'commodity' = 'stock'): Promise<any> {
    const requestId = uuidv4();
    const symbolUpper = symbol.toUpperCase();

    // Check circuit breaker state
    if (!policyService.allowRequest(symbolUpper)) {
      throw new MarketDataError({
        symbol: symbolUpper,
        error: 'Circuit breaker open - request temporarily blocked',
        timestamp: Date.now()
      });
    }

    // Try to get from cache first
    try {
      const cachedSnapshot = await cacheService.getOrSet(
        symbolUpper,
        'reconciled',
        async () => {
          // Fetch and reconcile data
          const marketData = await dataReconciler.reconcileMarketData(symbolUpper, market);

          // Create snapshot
          const snapshot = snapshotFormatter.createSnapshot(marketData, requestId);

          // Record success
          policyService.recordSuccess(symbolUpper);

          return snapshot;
        }
      );

      // Check if cached data is stale
      const isStale = !policyService.isDataValid(symbolUpper, cachedSnapshot.timestamp);

      // Return cached snapshot with stale flag if needed
      return {
        ...cachedSnapshot,
        stale: isStale || cachedSnapshot.stale
      };

    } catch (error) {
      // Record failure
      policyService.recordFailure(symbolUpper, error instanceof Error ? error : new Error('Unknown error'));

      // If we have a cached snapshot, return it with stale flag
      try {
        const cachedSnapshot = await cacheService.get(cacheService.generateKey(symbolUpper, 'reconciled'));
        if (cachedSnapshot) {
          console.warn(`Using stale cached data for ${symbolUpper} due to fetch error`);
          return {
            ...cachedSnapshot,
            stale: true,
            analysis: cachedSnapshot.analysis ? `${cachedSnapshot.analysis}

⚠️ Note: Using cached data due to fetch error.` : 'Using cached data due to fetch error.'
          };
        }
      } catch (cacheError) {
        console.error('Error accessing cached data:', cacheError);
      }

      // Re-throw the original error
      throw error;
    }
  }

  /**
   * Get multiple market data snapshots
   * @param symbols - Array of financial symbols
   * @param market - Type of market (stock, crypto, commodity)
   * @returns Promise<Map<string, MarketDataSnapshot>> Map of symbol to snapshot
   */
  async getMarketSnapshots(symbols: string[], market: 'stock' | 'crypto' | 'commodity' = 'stock'): Promise<Map<string, any>> {
    const snapshots = new Map<string, any>();
    const errors = new Map<string, Error>();

    // Fetch all symbols concurrently
    const promises = symbols.map(async (symbol) => {
      try {
        const snapshot = await this.getMarketSnapshot(symbol, market);
        snapshots.set(symbol.toUpperCase(), snapshot);
      } catch (error) {
        errors.set(symbol.toUpperCase(), error instanceof Error ? error : new Error('Unknown error'));
      }
    });

    await Promise.all(promises);

    // If there were errors, log them
    if (errors.size > 0) {
      console.error(`Failed to fetch data for ${errors.size} symbols:`, Array.from(errors.entries()));
    }

    return snapshots;
  }

  /**
   * Get cache statistics
   * @returns Promise<Object> Cache statistics
   */
  async getCacheStats(): Promise<{
    keys: number;
    hitRate?: number;
    hotSymbols: string[];
  }> {
    const keys = await cacheService.keys();
    const hotSymbols = ['BTC', 'ETH', 'SPY'];

    return {
      keys: keys.length,
      hotSymbols
    };
  }

  /**
   * Clear the cache
   * @returns Promise<void>
   */
  async clearCache(): Promise<void> {
    await cacheService.clear();
    console.log('Market data cache cleared');
  }

  /**
   * Get request statistics for a symbol
   * @param symbol - The financial symbol
   * @returns Request statistics
   */
  getRequestStats(symbol: string) {
    return policyService.getRequestStats(symbol.toUpperCase());
  }
}

// Export singleton instance
export const enhancedMarketDataService = new EnhancedMarketDataService();
