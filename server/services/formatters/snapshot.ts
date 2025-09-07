
import { MarketData, MarketDataError } from "../../schemas/marketData";

/**
 * Market data snapshot for LLM and UI consumption
 * Provides a frozen, immutable view of market data at a specific point in time
 */
export interface MarketDataSnapshot {
  requestId: string;
  symbol: string;
  price: number;
  change: number;
  percentChange: number;
  volume?: number;
  marketCap?: number;
  timestamp: number;
  sources: string[];
  analysis?: string;
  confidence?: number;
  stale: boolean;
  dataAge: number; // Age in milliseconds
  tolerance: number; // Tolerance used in reconciliation
}

/**
 * Formatter service for creating market data snapshots
 * Ensures data is properly formatted and immutable for LLM consumption
 */
export class SnapshotFormatter {
  private tolerance = 0.15; // 0.15% tolerance for price reconciliation

  /**
   * Create a snapshot from market data
   * @param marketData - Validated market data
   * @param requestId - Unique request ID
   * @param stale - Whether the data is stale
   * @returns MarketDataSnapshot Immutable snapshot
   */
  createSnapshot(
    marketData: MarketData, 
    requestId: string, 
    stale: boolean = false
  ): MarketDataSnapshot {
    const now = Date.now();
    const dataAge = now - marketData.timestamp;

    return Object.freeze({
      requestId,
      symbol: marketData.symbol,
      price: marketData.price,
      change: marketData.change,
      percentChange: marketData.percentChange,
      volume: marketData.volume,
      marketCap: marketData.marketCap,
      timestamp: marketData.timestamp,
      sources: [...marketData.sources], // Create a copy to ensure immutability
      analysis: marketData.analysis,
      confidence: marketData.confidence,
      stale,
      dataAge,
      tolerance: this.tolerance
    });
  }

  /**
   * Format snapshot for LLM consumption
   * @param snapshot - Market data snapshot
   * @returns Formatted string representation of the snapshot
   */
  formatForLLM(snapshot: MarketDataSnapshot): string {
    const timestamp = new Date(snapshot.timestamp).toISOString();
    const ageMinutes = Math.round(snapshot.dataAge / 60000);

    let formatted = `
🔴 **LIVE MARKET DATA** (Snapshot ID: ${snapshot.requestId.slice(0, 8)})
**${snapshot.symbol}**: $${snapshot.price.toFixed(2)}
**24h Change**: ${snapshot.change >= 0 ? '+' : ''}${snapshot.change.toFixed(2)} (${snapshot.percentChange >= 0 ? '+' : ''}${snapshot.percentChange.toFixed(2)}%)
**Last Updated**: ${timestamp}
**Data Age**: ${ageMinutes} minute${ageMinutes !== 1 ? 's' : ''} ago
**Sources**: ${snapshot.sources.join(', ')}
**Tolerance**: ±${(snapshot.tolerance * 100).toFixed(1)}% agreement
`;

    if (snapshot.volume) {
      formatted += `**Volume**: ${this.formatNumber(snapshot.volume)}
`;
    }

    if (snapshot.marketCap) {
      formatted += `**Market Cap**: ${this.formatNumber(snapshot.marketCap)}
`;
    }

    if (snapshot.analysis) {
      formatted += `
📊 **Analysis**: ${snapshot.analysis}
`;
    }

    if (snapshot.stale) {
      formatted += `
⚠️ **WARNING**: This data may be stale. Last updated ${ageMinutes} minutes ago.
`;
    }

    if (snapshot.confidence !== undefined) {
      formatted += `
🎯 **Confidence**: ${(snapshot.confidence * 100).toFixed(1)}%
`;
    }

    formatted += `
🎯 **CRITICAL**: Use ONLY the above price ($${snapshot.price.toFixed(2)}) in your analysis. Do not use any other price data.
`;

    return formatted;
  }

  /**
   * Format snapshot for UI consumption
   * @param snapshot - Market data snapshot
   * @returns Object formatted for UI components
   */
  formatForUI(snapshot: MarketDataSnapshot): {
    price: string;
    change: string;
    percentChange: string;
    timestamp: string;
    sources: string;
    age: string;
    stale: boolean;
    confidence?: string;
  } {
    return {
      price: `$${snapshot.price.toFixed(2)}`,
      change: snapshot.change >= 0 ? `+${snapshot.change.toFixed(2)}` : snapshot.change.toFixed(2),
      percentChange: `${snapshot.percentChange >= 0 ? '+' : ''}${snapshot.percentChange.toFixed(2)}%`,
      timestamp: new Date(snapshot.timestamp).toLocaleString(),
      sources: snapshot.sources.join(', '),
      age: this.formatAge(snapshot.dataAge),
      stale: snapshot.stale,
      confidence: snapshot.confidence ? `${(snapshot.confidence * 100).toFixed(1)}%` : undefined
    };
  }

  /**
   * Format a large number with appropriate units
   * @param num - Number to format
   * @returns Formatted number string
   */
  private formatNumber(num: number): string {
    if (num >= 1e12) {
      return `$${(num / 1e12).toFixed(2)}T`;
    } else if (num >= 1e9) {
      return `$${(num / 1e9).toFixed(2)}B`;
    } else if (num >= 1e6) {
      return `$${(num / 1e6).toFixed(2)}M`;
    } else if (num >= 1e3) {
      return `$${(num / 1e3).toFixed(2)}K`;
    }
    return `$${num.toFixed(2)}`;
  }

  /**
   * Format age in milliseconds to human-readable string
   * @param ms - Age in milliseconds
   * @returns Formatted age string
   */
  private formatAge(ms: number): string {
    if (ms < 1000) {
      return `${ms}ms`;
    } else if (ms < 60000) {
      return `${Math.round(ms / 1000)}s`;
    } else if (ms < 3600000) {
      return `${Math.round(ms / 60000)}m`;
    } else {
      return `${Math.round(ms / 3600000)}h`;
    }
  }
}

// Export singleton instance
export const snapshotFormatter = new SnapshotFormatter();
