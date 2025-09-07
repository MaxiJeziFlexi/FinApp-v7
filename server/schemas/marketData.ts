
import { z } from "zod";

/**
 * Market data schema for real-time financial information
 * Ensures type safety and data validation for all market data responses
 */
export const MarketData = z.object({
  symbol: z.string(),
  price: z.number().finite(),
  change: z.number(),
  percentChange: z.number(),
  volume: z.number().optional(),
  marketCap: z.number().optional(),
  timestamp: z.number().int().positive(), // ms since epoch
  sources: z.array(z.string()).min(1),
  analysis: z.string().optional(),
  confidence: z.number().min(0).max(1).optional(),
  stale: z.boolean().default(false)
});

export type MarketDataT = z.infer<typeof MarketData>;

/**
 * Error schema for market data failures
 */
export const MarketDataError = z.object({
  symbol: z.string(),
  error: z.string(),
  timestamp: z.number().int().positive(),
  sources: z.array(z.string()).optional(),
  fallbackUsed: z.boolean().default(false)
});

export type MarketDataErrorT = z.infer<typeof MarketDataError>;
