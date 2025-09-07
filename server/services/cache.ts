
import { MarketDataSnapshot, MarketDataError } from "../../schemas/marketData";

/**
 * Cache interface for market data snapshots
 */
interface CacheInterface {
  get(key: string): Promise<MarketDataSnapshot | null>;
  set(key: string, value: MarketDataSnapshot, ttl?: number): Promise<void>;
  del(key: string): Promise<void>;
  clear(): Promise<void>;
  keys(): Promise<string[]>;
}

/**
 * In-memory cache implementation with TTL support
 */
class InMemoryCache implements CacheInterface {
  private cache = new Map<string, { value: MarketDataSnapshot; expires: number }>();

  async get(key: string): Promise<MarketDataSnapshot | null> {
    const item = this.cache.get(key);

    if (!item) {
      return null;
    }

    // Check if item has expired
    if (Date.now() > item.expires) {
      this.cache.delete(key);
      return null;
    }

    return item.value;
  }

  async set(key: string, value: MarketDataSnapshot, ttl: number = 60000): Promise<void> {
    const expires = Date.now() + ttl;
    this.cache.set(key, { value, expires });

    // Set timeout to automatically clean up expired items
    setTimeout(() => {
      this.cache.delete(key);
    }, ttl);
  }

  async del(key: string): Promise<void> {
    this.cache.delete(key);
  }

  async clear(): Promise<void> {
    this.cache.clear();
  }

  async keys(): Promise<string[]> {
    return Array.from(this.cache.keys());
  }
}

/**
 * Redis cache implementation
 */
class RedisCache implements CacheInterface {
  private redis: any;
  private prefix = 'rtmd:'; // Real-time market data prefix

  constructor() {
    // Initialize Redis connection if REDIS_URL is provided
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
      throw new Error('Redis URL not provided');
    }

    // In a real implementation, you would use a Redis client here
    // This is a placeholder for the Redis implementation
    console.warn('Redis client not implemented, using in-memory fallback');
    throw new Error('Redis not implemented');
  }

  async get(key: string): Promise<MarketDataSnapshot | null> {
    const fullKey = `${this.prefix}${key}`;

    try {
      // In a real implementation, you would use Redis GET command here
      const value = await this.redis.get(fullKey);

      if (!value) {
        return null;
      }

      return JSON.parse(value);
    } catch (error) {
      console.error('Redis get error:', error);
      return null;
    }
  }

  async set(key: string, value: MarketDataSnapshot, ttl: number = 60000): Promise<void> {
    const fullKey = `${this.prefix}${key}`;

    try {
      // In a real implementation, you would use Redis SET command here
      await this.redis.setex(fullKey, Math.floor(ttl / 1000), JSON.stringify(value));
    } catch (error) {
      console.error('Redis set error:', error);
      throw error;
    }
  }

  async del(key: string): Promise<void> {
    const fullKey = `${this.prefix}${key}`;

    try {
      await this.redis.del(fullKey);
    } catch (error) {
      console.error('Redis del error:', error);
      throw error;
    }
  }

  async clear(): Promise<void> {
    try {
      // In a real implementation, you would use Redis KEYS and DEL commands here
      const keys = await this.redis.keys(`${this.prefix}*`);
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } catch (error) {
      console.error('Redis clear error:', error);
      throw error;
    }
  }

  async keys(): Promise<string[]> {
    try {
      const fullKeys = await this.redis.keys(`${this.prefix}*`);
      return fullKeys.map(key => key.replace(this.prefix, ''));
    } catch (error) {
      console.error('Redis keys error:', error);
      throw error;
    }
  }
}

/**
 * Cache service for market data snapshots
 * Provides a unified interface for caching with fallback to in-memory storage
 */
export class CacheService {
  private cache: CacheInterface;
  private defaultTTL = 60000; // 60 seconds default TTL
  private hotSymbols = new Set(['BTC', 'ETH', 'SPY']); // Hot symbols with shorter TTL

  constructor() {
    // Try to use Redis if available, otherwise fall back to in-memory cache
    try {
      this.cache = new RedisCache();
    } catch {
      console.warn('Redis not available, using in-memory cache');
      this.cache = new InMemoryCache();
    }
  }

  /**
   * Get a market data snapshot from cache
   * @param key - Cache key
   * @returns Promise<MarketDataSnapshot | null> Cached snapshot or null if not found
   */
  async get(key: string): Promise<MarketDataSnapshot | null> {
    return this.cache.get(key);
  }

  /**
   * Set a market data snapshot in cache
   * @param key - Cache key
   * @param snapshot - Market data snapshot to cache
   * @param symbol - Financial symbol (for TTL determination)
   * @returns Promise<void>
   */
  async set(key: string, snapshot: MarketDataSnapshot, symbol?: string): Promise<void> {
    // Determine TTL based on symbol
    let ttl = this.defaultTTL;
    if (symbol && this.hotSymbols.has(symbol.toUpperCase())) {
      ttl = 20000; // 20 seconds for hot symbols
    }

    return this.cache.set(key, snapshot, ttl);
  }

  /**
   * Delete a market data snapshot from cache
   * @param key - Cache key
   * @returns Promise<void>
   */
  async del(key: string): Promise<void> {
    return this.cache.del(key);
  }

  /**
   * Clear all market data snapshots from cache
   * @returns Promise<void>
   */
  async clear(): Promise<void> {
    return this.cache.clear();
  }

  /**
   * Get all cache keys
   * @returns Promise<string[]> Array of cache keys
   */
  async keys(): Promise<string[]> {
    return this.cache.keys();
  }

  /**
   * Generate cache key for market data
   * @param symbol - Financial symbol
   * @param provider - Data provider
   * @returns Cache key string
   */
  generateKey(symbol: string, provider: string = 'reconciled'): string {
    const timestamp = Math.floor(Date.now() / 15000); // 15-second intervals
    return `${provider}:${symbol}:${timestamp}`;
  }

  /**
   * Get or set pattern (cache-aside)
   * @param symbol - Financial symbol
   * @param provider - Data provider
   * @param fetchFn - Function to fetch data if not in cache
   * @returns Promise<MarketDataSnapshot> Market data snapshot
   */
  async getOrSet(
    symbol: string, 
    provider: string, 
    fetchFn: () => Promise<MarketDataSnapshot>
  ): Promise<MarketDataSnapshot> {
    const key = this.generateKey(symbol, provider);

    // Try to get from cache first
    let snapshot = await this.get(key);

    if (snapshot) {
      return snapshot;
    }

    // Not in cache, fetch and store
    snapshot = await fetchFn();
    await this.set(key, snapshot, symbol);

    return snapshot;
  }
}

// Export singleton instance
export const cacheService = new CacheService();
