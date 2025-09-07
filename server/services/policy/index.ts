
import { MarketData, MarketDataError } from "../../schemas/marketData";

/**
 * Configuration for market data fetching policies
 */
interface PolicyConfig {
  ttl: number; // Time to live in milliseconds
  retries: number; // Number of retries
  timeout: number; // Request timeout in milliseconds
  errorThreshold: number; // Error threshold for circuit breaker (0-1)
  resetTimeout: number; // Circuit breaker reset timeout in milliseconds
  backoffFactor: number; // Exponential backoff factor
  jitter: boolean; // Whether to add jitter to backoff
}

/**
 * Default policy configuration
 */
const DEFAULT_CONFIG: PolicyConfig = {
  ttl: 60000, // 60 seconds default TTL
  retries: 2,
  timeout: 3000,
  errorThreshold: 0.5,
  resetTimeout: 15000,
  backoffFactor: 2,
  jitter: true
};

/**
 * Symbol-specific policy overrides
 */
const SYMBOL_POLICIES: Record<string, Partial<PolicyConfig>> = {
  'BTC': { ttl: 20000 }, // 20 seconds for BTC
  'ETH': { ttl: 20000 }, // 20 seconds for ETH
  'SPY': { ttl: 20000 }, // 20 seconds for SPY
};

/**
 * Circuit breaker state
 */
interface CircuitBreakerState {
  state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
  failures: number;
  lastFailure: number | null;
  nextAttempt: number;
}

/**
 * Policy service for managing market data fetching policies
 * Handles TTL, retries, and circuit breaker logic
 */
export class PolicyService {
  private config: PolicyConfig;
  private circuitBreakers: Map<string, CircuitBreakerState> = new Map();
  private requestCounts: Map<string, { success: number; failure: number; lastReset: number }> = new Map();

  constructor(config: Partial<PolicyConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Get policy configuration for a specific symbol
   * @param symbol - The financial symbol
   * @returns Policy configuration for the symbol
   */
  getPolicy(symbol: string): PolicyConfig {
    const symbolConfig = SYMBOL_POLICIES[symbol.toUpperCase()] || {};
    return { ...this.config, ...symbolConfig };
  }

  /**
   * Check if a request should be allowed based on circuit breaker state
   * @param symbol - The financial symbol
   * @returns Whether the request is allowed
   */
  allowRequest(symbol: string): boolean {
    const state = this.getCircuitBreakerState(symbol);

    if (state.state === 'OPEN') {
      if (Date.now() >= state.nextAttempt) {
        // Move to HALF_OPEN state
        this.circuitBreakers.set(symbol, {
          state: 'HALF_OPEN',
          failures: 0,
          lastFailure: null,
          nextAttempt: Date.now() + this.config.resetTimeout
        });
        return true;
      }
      return false;
    }

    return true;
  }

  /**
   * Record a successful request
   * @param symbol - The financial symbol
   */
  recordSuccess(symbol: string): void {
    const state = this.getCircuitBreakerState(symbol);

    if (state.state === 'HALF_OPEN') {
      // Close the circuit breaker after success
      this.circuitBreakers.set(symbol, {
        state: 'CLOSED',
        failures: 0,
        lastFailure: null,
        nextAttempt: 0
      });
    }

    this.updateRequestCount(symbol, true);
  }

  /**
   * Record a failed request
   * @param symbol - The financial symbol
   * @param error - The error that occurred
   */
  recordFailure(symbol: string, error: Error): void {
    const state = this.getCircuitBreakerState(symbol);
    const policy = this.getPolicy(symbol);

    // Update failure count
    const newFailures = state.failures + 1;
    this.circuitBreakers.set(symbol, {
      ...state,
      failures: newFailures,
      lastFailure: Date.now()
    });

    // Check if we should open the circuit breaker
    if (newFailures >= Math.ceil(policy.errorThreshold * policy.retries)) {
      this.circuitBreakers.set(symbol, {
        state: 'OPEN',
        failures: newFailures,
        lastFailure: Date.now(),
        nextAttempt: Date.now() + policy.resetTimeout
      });

      console.warn(`Circuit breaker opened for ${symbol} after ${newFailures} failures`);
    }

    this.updateRequestCount(symbol, false);
  }

  /**
   * Check if cached data is still valid
   * @param symbol - The financial symbol
   * @param timestamp - Timestamp of the cached data
   * @returns Whether the cached data is still valid
   */
  isDataValid(symbol: string, timestamp: number): boolean {
    const policy = this.getPolicy(symbol);
    const age = Date.now() - timestamp;
    return age < policy.ttl;
  }

  /**
   * Calculate backoff delay for retry
   * @param attempt - Current attempt number (0-based)
   * @returns Delay in milliseconds
   */
  calculateBackoff(attempt: number): number {
    const delay = this.config.timeout * Math.pow(this.config.backoffFactor, attempt);

    if (this.config.jitter) {
      // Add jitter (random factor between 0.5 and 1.5)
      const jitter = 0.5 + Math.random();
      return Math.floor(delay * jitter);
    }

    return Math.floor(delay);
  }

  /**
   * Get circuit breaker state for a symbol
   * @param symbol - The financial symbol
   * @returns Circuit breaker state
   */
  private getCircuitBreakerState(symbol: string): CircuitBreakerState {
    if (!this.circuitBreakers.has(symbol)) {
      this.circuitBreakers.set(symbol, {
        state: 'CLOSED',
        failures: 0,
        lastFailure: null,
        nextAttempt: 0
      });
    }

    return this.circuitBreakers.get(symbol)!;
  }

  /**
   * Update request count for a symbol
   * @param symbol - The financial symbol
   * @param success - Whether the request was successful
   */
  private updateRequestCount(symbol: string, success: boolean): void {
    const now = Date.now();
    const count = this.requestCounts.get(symbol) || {
      success: 0,
      failure: 0,
      lastReset: now
    };

    if (success) {
      count.success++;
    } else {
      count.failure++;
    }

    // Reset counters if they're getting too old
    if (now - count.lastReset > 300000) { // 5 minutes
      count.success = success ? 1 : 0;
      count.failure = success ? 0 : 1;
      count.lastReset = now;
    }

    this.requestCounts.set(symbol, count);
  }

  /**
   * Get request statistics for a symbol
   * @param symbol - The financial symbol
   * @returns Request statistics
   */
  getRequestStats(symbol: string): { success: number; failure: number; successRate: number } {
    const count = this.requestCounts.get(symbol) || {
      success: 0,
      failure: 0,
      lastReset: Date.now()
    };

    const total = count.success + count.failure;
    const successRate = total > 0 ? count.success / total : 0;

    return {
      success: count.success,
      failure: count.failure,
      successRate
    };
  }
}

// Export singleton instance
export const policyService = new PolicyService();
