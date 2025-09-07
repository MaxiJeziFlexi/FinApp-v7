import { RealtimeDataService } from "./realTimeDataService";
import { v4 as uuidv4 } from 'uuid';

/**
 * Service for creating standardized market snapshots
 * Ensures consistent data format across the application
 */
export class MarketSnapshotService {
  private realTimeDataService: RealtimeDataService;

  constructor() {
    this.realTimeDataService = new RealtimeDataService();
  }

  /**
   * Get a standardized market snapshot for a symbol
   * @param symbol - The financial symbol (e.g., BTC)
   * @param market - Type of market (stock, crypto, commodity)
   * @returns Promise<MarketSnapshot> Standardized market snapshot
   */
  async getMarketSnapshot(symbol: string, market: 'stock' | 'crypto' | 'commodity' = 'crypto'): Promise<{
    marketSnapshot: {
      symbol: string;
      price: number;
      change24hPct: number;
      volume24h: number;
      marketCap: number;
      timestamp: number;
      sources: string[];
      tolerancePct: number;
      stale: boolean;
    };
    analysis: {
      methodology: string;
      dataRequirements: string[];
      gathering: string;
      assessment: string;
      recommendation: string;
    };
    visuals: {
      metrics: Array<{
        label: string;
        value: string;
      }>;
      charts: Array<{
        type: string;
        title: string;
        xKey: string;
        yKey: string;
        data: any[];
      }>;
    };
  }> {
    const requestId = uuidv4();
    const symbolUpper = symbol.toUpperCase();

    try {
      // Get market data using existing service
      const marketData = await this.realTimeDataService.getMarketData(symbolUpper, market);

      // Parse numeric values
      const price = this.parseNumericValue(marketData.price);
      const change = this.parseNumericValue(marketData.change);
      const percentChange = this.parseNumericValue(marketData.percentChange);
      const volume = this.parseVolumeValue(marketData.volume);
      const marketCap = this.parseMarketCapValue(marketData.marketCap);

      // Check if data is stale (older than 2 minutes)
      const timestamp = new Date(marketData.timestamp).getTime();
      const now = Date.now();
      const stale = (now - timestamp) > 120000; // 2 minutes in milliseconds

      // Create market snapshot
      const marketSnapshot = {
        symbol: symbolUpper,
        price: price || 0,
        change24hPct: percentChange || 0,
        volume24h: volume || 0,
        marketCap: marketCap || 0,
        timestamp,
        sources: marketData.sources || [],
        tolerancePct: 0.15, // 0.15% tolerance
        stale
      };

      // Create analysis object
      const analysis = {
        methodology: "Multi-source market data analysis with real-time validation",
        dataRequirements: [
          "Market sentiment & price trend",
          "Macro (rates, CPI)",
          "ETF flows & regulation",
          "On-chain (hash rate, accumulation)",
          "Geopolitics"
        ],
        gathering: `Using ONLY marketSnapshot + cited sources. Current price: $${marketSnapshot.price.toFixed(2)} as of ${new Date(timestamp).toISOString()}`,
        assessment: marketData.analysis || "Market analysis not available",
        recommendation: "Keep this block visible as the AI recommendation."
      };

      // Create visuals object
      const visuals = {
        metrics: [
          { label: "Current Price", value: `$${marketSnapshot.price.toLocaleString()}` },
          { label: "24h Change", value: `${marketSnapshot.change24hPct >= 0 ? '+' : ''}${marketSnapshot.change24hPct.toFixed(2)}%` },
          { label: "Market Cap", value: `$${(marketSnapshot.marketCap / 1e12).toFixed(2)}T` }
        ],
        charts: [
          { 
            type: "line", 
            title: `${symbolUpper} — Last 7d`, 
            xKey: "t", 
            yKey: "price", 
            data: [] 
          }
        ]
      };

      return {
        marketSnapshot,
        analysis,
        visuals
      };
    } catch (error) {
      console.error(`Error fetching market snapshot for ${symbolUpper}:`, error);

      // Return fallback data with stale flag
      const fallbackTimestamp = Date.now() - 300000; // 5 minutes ago to ensure stale

      return {
        marketSnapshot: {
          symbol: symbolUpper,
          price: 0,
          change24hPct: 0,
          volume24h: 0,
          marketCap: 0,
          timestamp: fallbackTimestamp,
          sources: [],
          tolerancePct: 0.15,
          stale: true
        },
        analysis: {
          methodology: "Failed to fetch real-time data",
          dataRequirements: [],
          gathering: "Unable to gather real-time data due to service error",
          assessment: "Market data temporarily unavailable",
          recommendation: "Please try again later or check with alternative sources."
        },
        visuals: {
          metrics: [
            { label: "Current Price", value: "N/A" },
            { label: "24h Change", value: "N/A" },
            { label: "Market Cap", value: "N/A" }
          ],
          charts: [
            { 
              type: "line", 
              title: `${symbolUpper} — Data Unavailable`, 
              xKey: "t", 
              yKey: "price", 
              data: [] 
            }
          ]
        }
      };
    }
  }

  /**
   * Parse numeric value from string
   * @param valueString - String containing numeric value
   * @returns Parsed number or 0 if parsing fails
   */
  private parseNumericValue(valueString: string): number {
    if (!valueString || valueString === "Price not found" || valueString === "Change not found" || valueString === "Percentage not found") {
      return 0;
    }

    // Extract numeric part, removing currency symbols and commas
    const numericMatch = valueString.replace(/[$,]/g, '').match(/-?\d+(\.\d+)?/);

    if (numericMatch) {
      return parseFloat(numericMatch[0]);
    }

    return 0;
  }

  /**
   * Parse volume value with suffixes (K, M, B)
   * @param volumeString - String containing volume value
   * @returns Parsed number or 0 if parsing fails
   */
  private parseVolumeValue(volumeString: string): number {
    if (!volumeString || volumeString === "Volume not found") {
      return 0;
    }

    // Extract numeric part and suffix
    const volumeMatch = volumeString.replace(/[$,]/g, '').match(/(\d+(\.\d+)?)\s*([KMGT]?)/i);

    if (volumeMatch) {
      const value = parseFloat(volumeMatch[1]);
      const suffix = volumeMatch[3].toUpperCase();

      switch (suffix) {
        case 'K': return value * 1e3;
        case 'M': return value * 1e6;
        case 'B': return value * 1e9;
        case 'T': return value * 1e12;
        case 'G': return value * 1e9;
        default: return value;
      }
    }

    return 0;
  }

  /**
   * Parse market cap value with suffixes (K, M, B, T)
   * @param marketCapString - String containing market cap value
   * @returns Parsed number or 0 if parsing fails
   */
  private parseMarketCapValue(marketCapString: string): number {
    if (!marketCapString || marketCapString === "Market cap not found") {
      return 0;
    }

    // Extract numeric part and suffix
    const capMatch = marketCapString.replace(/[$,]/g, '').match(/(\d+(\.\d+)?)\s*([KMGT]?)/i);

    if (capMatch) {
      const value = parseFloat(capMatch[1]);
      const suffix = capMatch[3].toUpperCase();

      switch (suffix) {
        case 'K': return value * 1e3;
        case 'M': return value * 1e6;
        case 'B': return value * 1e9;
        case 'T': return value * 1e12;
        case 'G': return value * 1e9;
        default: return value;
      }
    }

    return 0;
  }
}

// Export singleton instance
export const marketSnapshotService = new MarketSnapshotService();
