
/**
 * OpenTelemetry observability service for market data operations
 * Provides tracing and metrics for monitoring system performance
 */

// Only initialize if OTEL_ENABLED is set
if (process.env.OTEL_ENABLED === 'true') {
  try {
    // In a real implementation, you would import and initialize OpenTelemetry here
    console.log('OpenTelemetry enabled (simulated)');
  } catch (error) {
    console.error('Failed to initialize OpenTelemetry:', error);
  }
}

/**
 * Simple span interface for tracing
 */
interface Span {
  addEvent(name: string, attributes?: Record<string, any>): void;
  setAttribute(key: string, value: any): void;
  setStatus(status: { code: number; message?: string }): void;
  end(endTime?: number): void;
}

/**
 * Simple tracer interface
 */
interface Tracer {
  startSpan(name: string, options?: { attributes?: Record<string, any> }): Span;
}

/**
 * Mock OpenTelemetry implementation for development
 */
class MockTracer implements Tracer {
  startSpan(name: string, options?: { attributes?: Record<string, any> }): Span {
    console.log(`[OTEL] Starting span: ${name}`, options?.attributes);

    return {
      addEvent: (eventName: string, attributes?: Record<string, any>) => {
        console.log(`[OTEL] Event: ${eventName}`, attributes);
      },
      setAttribute: (key: string, value: any) => {
        console.log(`[OTEL] Attribute: ${key} = ${value}`);
      },
      setStatus: (status: { code: number; message?: string }) => {
        console.log(`[OTEL] Status: ${status.code} ${status.message || ''}`);
      },
      end: (endTime?: number) => {
        console.log(`[OTEL] Ending span: ${name}`);
      }
    };
  }
}

/**
 * Observability service for market data operations
 */
export class ObservabilityService {
  private tracer: Tracer;
  private enabled: boolean;

  constructor() {
    this.enabled = process.env.OTEL_ENABLED === 'true';

    if (this.enabled) {
      // In a real implementation, you would get a tracer from OpenTelemetry API
      this.tracer = new MockTracer();
    } else {
      this.tracer = new MockTracer();
    }
  }

  /**
   * Trace a market data fetch operation
   * @param symbol - The financial symbol
   * @param operation - The operation being performed
   * @param fn - Function to trace
   * @returns Promise<T> Result of the function
   */
  async traceMarketDataOperation<T>(
    symbol: string,
    operation: string,
    fn: () => Promise<T>
  ): Promise<T> {
    if (!this.enabled) {
      return fn();
    }

    const span = this.tracer.startSpan(`market_data.${operation}`, {
      attributes: {
        'symbol': symbol,
        'operation': operation
      }
    });

    try {
      const result = await fn();

      span.setAttribute('success', true);
      span.end();

      return result;
    } catch (error) {
      span.setAttribute('success', false);
      span.setAttribute('error.message', error instanceof Error ? error.message : 'Unknown error');
      span.setStatus({ code: 1, message: error instanceof Error ? error.message : 'Unknown error' });
      span.end();

      throw error;
    }
  }

  /**
   * Trace a cache operation
   * @param symbol - The financial symbol
   * @param operation - The operation being performed
   * @param fn - Function to trace
   * @returns Promise<T> Result of the function
   */
  async traceCacheOperation<T>(
    symbol: string,
    operation: string,
    fn: () => Promise<T>
  ): Promise<T> {
    if (!this.enabled) {
      return fn();
    }

    const span = this.tracer.startSpan(`cache.${operation}`, {
      attributes: {
        'symbol': symbol,
        'operation': operation
      }
    });

    try {
      const result = await fn();

      span.setAttribute('success', true);
      span.end();

      return result;
    } catch (error) {
      span.setAttribute('success', false);
      span.setAttribute('error.message', error instanceof Error ? error.message : 'Unknown error');
      span.setStatus({ code: 1, message: error instanceof Error ? error.message : 'Unknown error' });
      span.end();

      throw error;
    }
  }

  /**
   * Trace a fetcher operation
   * @param symbol - The financial symbol
   * @param fetcher - The fetcher being used
   * @param fn - Function to trace
   * @returns Promise<T> Result of the function
   */
  async traceFetcherOperation<T>(
    symbol: string,
    fetcher: string,
    fn: () => Promise<T>
  ): Promise<T> {
    if (!this.enabled) {
      return fn();
    }

    const span = this.tracer.startSpan(`fetcher.${fetcher}`, {
      attributes: {
        'symbol': symbol,
        'fetcher': fetcher
      }
    });

    try {
      const result = await fn();

      span.setAttribute('success', true);
      span.end();

      return result;
    } catch (error) {
      span.setAttribute('success', false);
      span.setAttribute('error.message', error instanceof Error ? error.message : 'Unknown error');
      span.setStatus({ code: 1, message: error instanceof Error ? error.message : 'Unknown error' });
      span.end();

      throw error;
    }
  }

  /**
   * Trace a reconciler operation
   * @param symbol - The financial symbol
   * @param sources - Number of sources being reconciled
   * @param fn - Function to trace
   * @returns Promise<T> Result of the function
   */
  async traceReconcilerOperation<T>(
    symbol: string,
    sources: number,
    fn: () => Promise<T>
  ): Promise<T> {
    if (!this.enabled) {
      return fn();
    }

    const span = this.tracer.startSpan('reconciler.reconcile', {
      attributes: {
        'symbol': symbol,
        'sources': sources
      }
    });

    try {
      const result = await fn();

      span.setAttribute('success', true);
      span.end();

      return result;
    } catch (error) {
      span.setAttribute('success', false);
      span.setAttribute('error.message', error instanceof Error ? error.message : 'Unknown error');
      span.setStatus({ code: 1, message: error instanceof Error ? error.message : 'Unknown error' });
      span.end();

      throw error;
    }
  }

  /**
   * Record a metric
   * @param name - Metric name
   * @param value - Metric value
   * @param attributes - Metric attributes
   */
  recordMetric(name: string, value: number, attributes: Record<string, any> = {}): void {
    if (!this.enabled) {
      return;
    }

    console.log(`[OTEL] Metric: ${name} = ${value}`, attributes);

    // In a real implementation, you would record the metric using OpenTelemetry API
  }

  /**
   * Record an event
   * @param name - Event name
   * @param attributes - Event attributes
   */
  recordEvent(name: string, attributes: Record<string, any> = {}): void {
    if (!this.enabled) {
      return;
    }

    console.log(`[OTEL] Event: ${name}`, attributes);

    // In a real implementation, you would record the event using OpenTelemetry API
  }
}

// Export singleton instance
export const observabilityService = new ObservabilityService();
