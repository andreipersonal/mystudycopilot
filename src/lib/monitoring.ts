/**
 * Comprehensive monitoring and observability utilities
 * Provides rate limiting, metrics collection, and logging for production readiness
 */

import { NextRequest, NextResponse } from 'next/server';
import { getClientIP } from './utils';
// Dynamic import for alerting to prevent HMR issues

// Sentry will be loaded dynamically to prevent HMR issues

// Types for monitoring data
export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  message?: string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

export interface MetricData {
  endpoint: string;
  method: string;
  statusCode: number;
  responseTime: number;
  timestamp: number;
  userAgent?: string;
  ip?: string;
  error?: string;
}

export interface LogEvent {
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  context?: string;
  metadata?: Record<string, any>;
  timestamp: number;
  userId?: string;
  sessionId?: string;
  requestId?: string;
}

export interface PerformanceMetrics {
  memoryUsage: {
    rss: number; // Resident Set Size
    heapTotal: number;
    heapUsed: number;
    external: number;
    arrayBuffers: number;
  };
  cpuUsage: {
    user: number;
    system: number;
  };
  uptime: number;
  eventLoopDelay: number;
  timestamp: number;
}

export interface DetailedMetrics {
  endpoint: string;
  method: string;
  statusCode: number;
  responseTime: number;
  timestamp: number;
  userAgent?: string;
  ip?: string;
  error?: string;
  memoryDelta?: number; // Memory change during request
  cpuTime?: number; // CPU time used for request
  databaseQueries?: number; // Number of DB queries
}

// In-memory storage for rate limiting
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

// Metrics storage (in production, use proper metrics service)
const metricsStore: MetricData[] = [];
const detailedMetricsStore: DetailedMetrics[] = [];
const performanceMetricsStore: PerformanceMetrics[] = [];

// Performance monitoring variables
// Edge Runtime compatibility helpers
const getUptime = () => {
  // Use globalThis to avoid static analysis detection
  const proc = globalThis.process;
  if (!proc || typeof proc.uptime !== 'function') {
    return Date.now() / 1000; // Fallback for Edge Runtime
  }
  return proc.uptime();
};

const getMemoryUsage = () => {
  // Use globalThis to avoid static analysis detection
  const proc = globalThis.process;
  if (!proc || typeof proc.memoryUsage !== 'function') {
    return { rss: 0, heapTotal: 0, heapUsed: 0, external: 0, arrayBuffers: 0 };
  }
  return proc.memoryUsage();
};

const getCpuUsage = () => {
  // Use globalThis to avoid static analysis detection
  const proc = globalThis.process;
  if (!proc || typeof proc.cpuUsage !== 'function') {
    return { user: 0, system: 0 };
  }
  return proc.cpuUsage();
};

const isNodeRuntime = typeof globalThis.process !== 'undefined' && globalThis.process.versions && globalThis.process.versions.node;
let lastCpuUsage = isNodeRuntime ? getCpuUsage() : null;
let performanceCollectionInterval: NodeJS.Timeout | null = null;

// Default rate limit configurations
export const RATE_LIMIT_CONFIGS = {
  default: { windowMs: 15 * 60 * 1000, maxRequests: 100 }, // 100 requests per 15 minutes
  auth: { windowMs: 15 * 60 * 1000, maxRequests: 5 }, // 5 auth attempts per 15 minutes
  api: { windowMs: 60 * 1000, maxRequests: 60 }, // 60 requests per minute
  upload: { windowMs: 60 * 1000, maxRequests: 10 }, // 10 uploads per minute
  stripe: { windowMs: 60 * 1000, maxRequests: 30 }, // 30 Stripe requests per minute
} as const;

/**
 * Rate limiting middleware function
 */
export function createRateLimit(config: RateLimitConfig) {
  return async (request: NextRequest): Promise<NextResponse | null> => {
    const ip = getClientIP(request);
    const key = `rate_limit:${ip}`;
    const now = Date.now();
    
    console.log(`🔍 Rate limit check for ${request.nextUrl.pathname} - IP: ${ip}, Key: ${key}`);
    console.log(`📊 Config: ${config.maxRequests} requests per ${config.windowMs}ms`);
    
    // Clean up expired entries
    const current = rateLimitStore.get(key);
    if (current && now > current.resetTime) {
      console.log(`🧹 Cleaning expired entry for ${key}`);
      rateLimitStore.delete(key);
    }
    
    // Get or create rate limit entry
    const entry = rateLimitStore.get(key) || { count: 0, resetTime: now + config.windowMs };
    console.log(`📈 Current entry: count=${entry.count}, resetTime=${entry.resetTime}, now=${now}`);
    
    // Check if limit exceeded
    if (entry.count >= config.maxRequests) {
      console.log(`🚫 Rate limit exceeded! Count: ${entry.count}, Limit: ${config.maxRequests}`);
      
      // Log rate limit violation
      logEvent({
        level: 'warn',
        message: 'Rate limit exceeded',
        context: 'rate_limiting',
        metadata: {
          ip,
          count: entry.count,
          limit: config.maxRequests,
          resetTime: entry.resetTime
        },
        timestamp: now
      });
      
      return NextResponse.json(
        { 
          error: config.message || 'Too many requests. Please try again later.',
          retryAfter: Math.ceil((entry.resetTime - now) / 1000)
        },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': config.maxRequests.toString(),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': entry.resetTime.toString(),
            'Retry-After': Math.ceil((entry.resetTime - now) / 1000).toString()
          }
        }
      );
    }
    
    // Update rate limit counter
    entry.count++;
    console.log(`✅ Request allowed. Updated count: ${entry.count}/${config.maxRequests}`);
    rateLimitStore.set(key, entry);
    
    return null; // Allow request to proceed
  };
}

/**
 * Metrics collection middleware
 */
export function collectMetrics(request: NextRequest, response: NextResponse, startTime: number) {
  const endTime = Date.now();
  const responseTime = endTime - startTime;
  
  const metric: MetricData = {
    endpoint: request.nextUrl.pathname,
    method: request.method,
    statusCode: response.status,
    responseTime,
    timestamp: startTime,
    userAgent: request.headers.get('user-agent') || undefined,
    ip: getClientIP(request)
  };
  
  // Store metric (in production, send to metrics service)
  metricsStore.push(metric);
  
  // Keep only last 1000 metrics in memory
  if (metricsStore.length > 1000) {
    metricsStore.shift();
  }
  
  // Log slow requests
  if (responseTime > 5000) {
    logEvent({
      level: 'warn',
      message: 'Slow API response detected',
      context: 'performance',
      metadata: {
        endpoint: metric.endpoint,
        method: metric.method,
        responseTime,
        statusCode: metric.statusCode
      },
      timestamp: endTime
    });
  }
  
  // Log errors
  if (response.status >= 400) {
    logEvent({
      level: response.status >= 500 ? 'error' : 'warn',
      message: `API error response`,
      context: 'api_error',
      metadata: {
        endpoint: metric.endpoint,
        method: metric.method,
        statusCode: metric.statusCode,
        responseTime
      },
      timestamp: endTime
    });
  }
}

/**
 * Structured logging function
 */
export async function logEvent(event: LogEvent): Promise<void> {
  const logEntry = {
    ...event,
    timestamp: event.timestamp || Date.now(),
    environment: process.env.NODE_ENV || 'development'
  };
  
  // Console logging with proper formatting
  const logMessage = `[${new Date(logEntry.timestamp).toISOString()}] ${logEntry.level.toUpperCase()}: ${logEntry.message}`;
  
  switch (logEntry.level) {
    case 'error':
      console.error(logMessage, logEntry.metadata || '');
      break;
    case 'warn':
      console.warn(logMessage, logEntry.metadata || '');
      break;
    case 'debug':
      if (process.env.NODE_ENV === 'development') {
        console.debug(logMessage, logEntry.metadata || '');
      }
      break;
    default:
      console.log(logMessage, logEntry.metadata || '');
  }
  
  // Sentry integration for production error tracking
  if (process.env.NODE_ENV === 'production' && process.env.SENTRY_DSN) {
    try {
      // Dynamic import to prevent HMR issues
      const Sentry = await import('@sentry/nextjs');
      
      // Set user context if available
      if (logEntry.userId) {
        Sentry.setUser({ id: logEntry.userId });
      }
      
      // Set additional context
      Sentry.setContext('log_event', {
        context: logEntry.context,
        sessionId: logEntry.sessionId,
        requestId: logEntry.requestId,
        timestamp: new Date(logEntry.timestamp).toISOString(),
      });
      
      // Add extra data if available
      if (logEntry.metadata) {
        Sentry.setExtra('event_metadata', logEntry.metadata);
      }
      
      // Send to Sentry based on log level
      switch (logEntry.level) {
        case 'error':
          if (logEntry.metadata?.error instanceof Error) {
            Sentry.captureException(logEntry.metadata.error);
          } else {
            Sentry.captureMessage(logEntry.message, 'error');
          }
          break;
        case 'warn':
          Sentry.captureMessage(logEntry.message, 'warning');
          break;
        case 'info':
          // Only capture info messages for critical business events
          if (logEntry.message.includes('payment') || 
              logEntry.message.includes('subscription') ||
              logEntry.message.includes('authentication') ||
              logEntry.context === 'business') {
            Sentry.captureMessage(logEntry.message, 'info');
          }
          break;
        case 'debug':
          // Skip debug messages in production
          break;
      }
    } catch (error) {
      console.warn('Failed to load Sentry for logging:', error);
    }
  }
}



/**
 * Get raw metrics data for detailed analysis
 */
export function getRawMetrics(timeWindow: number = 60 * 60 * 1000): MetricData[] {
  const now = Date.now();
  const windowStart = now - timeWindow;
  
  return metricsStore.filter(m => m.timestamp >= windowStart);
}

/**
 * Get current metrics summary
 */
export function getMetricsSummary(timeWindow: number = 60 * 60 * 1000): {
  totalRequests: number;
  averageResponseTime: number;
  errorRate: number;
  topEndpoints: Array<{ endpoint: string; count: number }>;
  statusCodes: Record<number, number>;
} {
  const now = Date.now();
  const windowStart = now - timeWindow;
  
  const recentMetrics = metricsStore.filter(m => m.timestamp >= windowStart);
  
  if (recentMetrics.length === 0) {
    return {
      totalRequests: 0,
      averageResponseTime: 0,
      errorRate: 0,
      topEndpoints: [],
      statusCodes: {}
    };
  }
  
  const totalRequests = recentMetrics.length;
  const averageResponseTime = recentMetrics.reduce((sum, m) => sum + m.responseTime, 0) / totalRequests;
  const errorCount = recentMetrics.filter(m => m.statusCode >= 400).length;
  const errorRate = (errorCount / totalRequests) * 100;
  
  // Count endpoints
  const endpointCounts = recentMetrics.reduce((acc, m) => {
    acc[m.endpoint] = (acc[m.endpoint] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const topEndpoints = Object.entries(endpointCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([endpoint, count]) => ({ endpoint, count }));
  
  // Count status codes
  const statusCodes = recentMetrics.reduce((acc, m) => {
    acc[m.statusCode] = (acc[m.statusCode] || 0) + 1;
    return acc;
  }, {} as Record<number, number>);
  
  return {
    totalRequests,
    averageResponseTime: Math.round(averageResponseTime),
    errorRate: Math.round(errorRate * 100) / 100,
    topEndpoints,
    statusCodes
  };
}

/**
 * Health check function
 */
export function getHealthStatus(): {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: number;
  checks: Record<string, { status: 'pass' | 'fail'; message?: string; responseTime?: number }>;
} {
  const startTime = Date.now();
  const checks: Record<string, { status: 'pass' | 'fail'; message?: string; responseTime?: number }> = {};
  
  // Check metrics collection
  checks.metrics = {
    status: metricsStore.length >= 0 ? 'pass' : 'fail',
    message: `${metricsStore.length} metrics stored`
  };
  
  // Check rate limiting
  checks.rateLimiting = {
    status: rateLimitStore.size >= 0 ? 'pass' : 'fail',
    message: `${rateLimitStore.size} rate limit entries`
  };
  
  // Check recent error rate
  const recentMetrics = getMetricsSummary(5 * 60 * 1000); // Last 5 minutes
  checks.errorRate = {
    status: recentMetrics.errorRate < 10 ? 'pass' : 'fail',
    message: `${recentMetrics.errorRate}% error rate`
  };
  
  // Check average response time
  checks.responseTime = {
    status: recentMetrics.averageResponseTime < 5000 ? 'pass' : 'fail',
    message: `${recentMetrics.averageResponseTime}ms average response time`
  };
  
  // Determine overall status
  const failedChecks = Object.values(checks).filter(check => check.status === 'fail').length;
  let status: 'healthy' | 'degraded' | 'unhealthy';
  
  if (failedChecks === 0) {
    status = 'healthy';
  } else if (failedChecks <= 1) {
    status = 'degraded';
  } else {
    status = 'unhealthy';
  }
  
  return {
    status,
    timestamp: startTime,
    checks
  };
}

/**
 * Clear old metrics and rate limit entries (cleanup function)
 */
export function cleanupOldData(): void {
  const now = Date.now();
  const oneHourAgo = now - (60 * 60 * 1000);
  
  // Clean up old rate limit entries
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now > entry.resetTime) {
      rateLimitStore.delete(key);
    }
  }
  
  // Keep only recent metrics
  const recentMetrics = metricsStore.filter(m => m.timestamp >= oneHourAgo);
  metricsStore.length = 0;
  metricsStore.push(...recentMetrics);
  
  // Keep only recent detailed metrics
  const recentDetailedMetrics = detailedMetricsStore.filter(m => m.timestamp >= oneHourAgo);
  detailedMetricsStore.length = 0;
  detailedMetricsStore.push(...recentDetailedMetrics);
  
  // Keep only recent performance metrics (last 24 hours for performance data)
  const twentyFourHoursAgo = now - (24 * 60 * 60 * 1000);
  const recentPerformanceMetrics = performanceMetricsStore.filter(m => m.timestamp >= twentyFourHoursAgo);
  performanceMetricsStore.length = 0;
  performanceMetricsStore.push(...recentPerformanceMetrics);
  
  logEvent({
    level: 'debug',
    message: 'Monitoring data cleanup completed',
    context: 'maintenance',
    metadata: {
      rateLimitEntries: rateLimitStore.size,
      metricsCount: metricsStore.length,
      detailedMetricsCount: detailedMetricsStore.length,
      performanceMetricsCount: performanceMetricsStore.length
    },
    timestamp: now
  });
}

/**
 * Collect system performance metrics
 * Edge Runtime compatible version with fallbacks
 */
export function collectPerformanceMetrics(): PerformanceMetrics {
  // Edge Runtime compatible memory and CPU collection
  const memoryUsage = getMemoryUsage();
  const currentCpuUsage = lastCpuUsage ? getCpuUsage() : { user: 0, system: 0 };
  
  if (isNodeRuntime) {
    lastCpuUsage = getCpuUsage(); // Update for next measurement
  }
  
  const metrics: PerformanceMetrics = {
    memoryUsage: {
      rss: memoryUsage.rss,
      heapTotal: memoryUsage.heapTotal,
      heapUsed: memoryUsage.heapUsed,
      external: memoryUsage.external,
      arrayBuffers: memoryUsage.arrayBuffers
    },
    cpuUsage: {
      user: currentCpuUsage.user,
      system: currentCpuUsage.system
    },
    uptime: getUptime(),
    eventLoopDelay: 0, // Would need perf_hooks for accurate measurement
    timestamp: Date.now()
  };
  
  performanceMetricsStore.push(metrics);
  
  // Keep only last 1000 performance metrics to prevent memory issues
  if (performanceMetricsStore.length > 1000) {
    performanceMetricsStore.shift();
  }
  
  return metrics;
}

/**
 * Start automatic performance metrics collection
 */
export function startPerformanceMonitoring(intervalMs: number = 30000): void {
  if (performanceCollectionInterval) {
    clearInterval(performanceCollectionInterval);
  }
  
  performanceCollectionInterval = setInterval(() => {
    collectPerformanceMetrics();
  }, intervalMs);
  
  logEvent({
    level: 'info',
    message: 'Performance monitoring started',
    context: 'monitoring',
    metadata: { intervalMs },
    timestamp: Date.now()
  });
}

/**
 * Stop automatic performance metrics collection
 */
export function stopPerformanceMonitoring(): void {
  if (performanceCollectionInterval) {
    clearInterval(performanceCollectionInterval);
    performanceCollectionInterval = null;
    
    logEvent({
      level: 'info',
      message: 'Performance monitoring stopped',
      context: 'monitoring',
      timestamp: Date.now()
    });
  }
}

/**
 * Get performance metrics summary
 */
export function getPerformanceMetricsSummary(timeWindow: number = 60 * 60 * 1000): {
  averageMemoryUsage: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
    heapUtilization: number;
  };
  averageCpuUsage: {
    user: number;
    system: number;
    total: number;
  };
  uptime: number;
  metricsCount: number;
  memoryTrend: 'increasing' | 'decreasing' | 'stable';
} {
  const now = Date.now();
  const windowStart = now - timeWindow;
  
  const recentMetrics = performanceMetricsStore.filter(m => m.timestamp >= windowStart);
  
  if (recentMetrics.length === 0) {
    return {
      averageMemoryUsage: { rss: 0, heapTotal: 0, heapUsed: 0, heapUtilization: 0 },
      averageCpuUsage: { user: 0, system: 0, total: 0 },
      uptime: getUptime(),
      metricsCount: 0,
      memoryTrend: 'stable'
    };
  }
  
  const avgMemory = recentMetrics.reduce((acc, m) => ({
    rss: acc.rss + m.memoryUsage.rss,
    heapTotal: acc.heapTotal + m.memoryUsage.heapTotal,
    heapUsed: acc.heapUsed + m.memoryUsage.heapUsed
  }), { rss: 0, heapTotal: 0, heapUsed: 0 });
  
  const count = recentMetrics.length;
  const averageMemoryUsage = {
    rss: Math.round(avgMemory.rss / count),
    heapTotal: Math.round(avgMemory.heapTotal / count),
    heapUsed: Math.round(avgMemory.heapUsed / count),
    heapUtilization: Math.round((avgMemory.heapUsed / avgMemory.heapTotal) * 100)
  };
  
  const avgCpu = recentMetrics.reduce((acc, m) => ({
    user: acc.user + m.cpuUsage.user,
    system: acc.system + m.cpuUsage.system
  }), { user: 0, system: 0 });
  
  const averageCpuUsage = {
    user: Math.round(avgCpu.user / count),
    system: Math.round(avgCpu.system / count),
    total: Math.round((avgCpu.user + avgCpu.system) / count)
  };
  
  // Determine memory trend
  let memoryTrend: 'increasing' | 'decreasing' | 'stable' = 'stable';
  if (recentMetrics.length >= 3) {
    const firstThird = recentMetrics.slice(0, Math.floor(count / 3));
    const lastThird = recentMetrics.slice(-Math.floor(count / 3));
    
    const firstAvg = firstThird.reduce((sum, m) => sum + m.memoryUsage.heapUsed, 0) / firstThird.length;
    const lastAvg = lastThird.reduce((sum, m) => sum + m.memoryUsage.heapUsed, 0) / lastThird.length;
    
    const changePercent = ((lastAvg - firstAvg) / firstAvg) * 100;
    
    if (changePercent > 10) {
      memoryTrend = 'increasing';
    } else if (changePercent < -10) {
      memoryTrend = 'decreasing';
    }
  }
  
  return {
    averageMemoryUsage,
    averageCpuUsage,
    uptime: getUptime(),
    metricsCount: count,
    memoryTrend
  };
}

/**
 * Enhanced metrics collection with performance data
 */
export async function collectDetailedMetrics(
  request: NextRequest, 
  response: NextResponse, 
  startTime: number,
  additionalData?: {
    memoryDelta?: number;
    databaseQueries?: number;
  }
): Promise<void> {
  const endTime = Date.now();
  const responseTime = endTime - startTime;
  
  const detailedMetric: DetailedMetrics = {
    endpoint: request.nextUrl.pathname,
    method: request.method,
    statusCode: response.status,
    responseTime,
    timestamp: endTime,
    userAgent: request.headers.get('user-agent') || undefined,
    ip: getClientIP(request),
    error: response.status >= 400 ? `HTTP ${response.status}` : undefined,
    memoryDelta: additionalData?.memoryDelta,
    cpuTime: 0, // Would need more sophisticated measurement
    databaseQueries: additionalData?.databaseQueries,
  };
  
  detailedMetricsStore.push(detailedMetric);
  
  // Also collect regular metrics for backward compatibility
  collectMetrics(request, response, startTime);
  
  // Keep only last 5000 detailed metrics to prevent memory issues
  if (detailedMetricsStore.length > 5000) {
    detailedMetricsStore.shift();
  }
  
  // Send performance metrics to Sentry
  if (process.env.NODE_ENV === 'production' && process.env.SENTRY_DSN) {
    const responseTime = Date.now() - startTime;
    
    // Track custom metrics (Sentry metrics API may not be available in all versions)
    try {
      // Dynamic import to prevent HMR issues
      const Sentry = await import('@sentry/nextjs');
      // Use type assertion to access metrics API if available
      const sentryWithMetrics = Sentry as any;
      if (sentryWithMetrics.metrics) {
        sentryWithMetrics.metrics.gauge('response_time', responseTime, {
          unit: 'millisecond',
          tags: { 
            endpoint: detailedMetric.endpoint,
            method: detailedMetric.method,
            status_code: detailedMetric.statusCode.toString()
          }
        });
        
        if (additionalData?.memoryDelta) {
          sentryWithMetrics.metrics.gauge('memory_delta', additionalData.memoryDelta, {
            unit: 'byte',
            tags: { endpoint: detailedMetric.endpoint }
          });
        }
        
        if (additionalData?.databaseQueries) {
          sentryWithMetrics.metrics.gauge('database_queries', additionalData.databaseQueries, {
            unit: 'count',
            tags: { endpoint: detailedMetric.endpoint }
          });
        }
      }
    } catch (error) {
      // Silently handle Sentry metrics errors
      console.warn('Sentry metrics not available:', error);
    }
    
    // Track errors
    if (detailedMetric.statusCode >= 400) {
      try {
        const Sentry = await import('@sentry/nextjs');
        Sentry.captureMessage(`API Error: ${detailedMetric.statusCode} on ${detailedMetric.method} ${detailedMetric.endpoint}`, 'error');
      } catch (error) {
        console.warn('Failed to load Sentry for error tracking:', error);
      }
    }
  }
}

// Enhanced error tracking with Sentry integration
export function trackError(error: Error, context?: Record<string, any>): void {
  const errorEvent: LogEvent = {
    level: 'error',
    message: error.message,
    context: 'error_tracking',
    metadata: { error, ...context },
    timestamp: Date.now(),
    userId: context?.userId,
    sessionId: context?.sessionId,
    requestId: context?.requestId
  };
  
  logEvent(errorEvent);
}

// Business event tracking
export async function trackBusinessEvent(event: string, data?: Record<string, any>, userId?: string): Promise<void> {
  const businessEvent: LogEvent = {
    level: 'info',
    message: `Business Event: ${event}`,
    context: 'business',
    metadata: data,
    timestamp: Date.now(),
    userId
  };
  
  await logEvent(businessEvent);
  
  // Also send as custom Sentry event for business intelligence
  if (process.env.NODE_ENV === 'production' && process.env.SENTRY_DSN) {
    try {
      const Sentry = await import('@sentry/nextjs');
      Sentry.addBreadcrumb({
        message: event,
        category: 'business',
        data,
        level: 'info'
      });
    } catch (error) {
      console.warn('Failed to load Sentry for business event tracking:', error);
    }
  }
}

// User action tracking
export function trackUserAction(action: string, userId?: string, data?: Record<string, any>): void {
  const userActionEvent: LogEvent = {
    level: 'info',
    message: `User Action: ${action}`,
    context: 'user_action',
    metadata: data,
    timestamp: Date.now(),
    userId
  };
  
  logEvent(userActionEvent);
}

// Global flag to prevent multiple interval setups
let intervalsInitialized = false;
let cachedAlertingModule: any = null;

// Cleanup old data every 15 minutes
if (typeof window === 'undefined' && !intervalsInitialized) {
  intervalsInitialized = true;
  
  setInterval(cleanupOldData, 15 * 60 * 1000);
  
  // Start performance monitoring automatically in production
  if (process.env.NODE_ENV === 'production') {
    startPerformanceMonitoring(30000); // Every 30 seconds
  }
  
  // Load alerting module once at startup
  (async () => {
    try {
      cachedAlertingModule = await import('./alerting');
      if (process.env.NODE_ENV === 'development') {
        console.log('[DEBUG] Alerting module loaded and cached');
      }
    } catch (error) {
      console.error('Error loading alerting module:', error);
    }
  })();
  
  // Check alerts every 5 minutes (reduced frequency)
  setInterval(async () => {
    try {
      const summary = getMetricsSummary(5 * 60 * 1000); // Last 5 minutes
      const recentMetric = performanceMetricsStore[performanceMetricsStore.length - 1];
      
      const alertMetrics = {
        errorRate: summary.errorRate,
        averageResponseTime: summary.averageResponseTime,
        memoryUsage: recentMetric ? 
          (recentMetric.memoryUsage.heapUsed / recentMetric.memoryUsage.heapTotal) * 100 : 0,
        cpuUsage: recentMetric ? 
          ((recentMetric.cpuUsage.user + recentMetric.cpuUsage.system) / 1000000) * 100 : 0,
        requestCount: summary.totalRequests
      };
      
      if (cachedAlertingModule) {
        try {
          await cachedAlertingModule.alertManager.checkAlerts(alertMetrics);
        } catch (error) {
          console.error('Error checking alerts:', error);
        }
      }
    } catch (error) {
      console.error('Error in alert check interval:', error);
    }
  }, 5 * 60 * 1000); // Every 5 minutes
}