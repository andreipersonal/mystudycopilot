import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { NextRequest } from 'next/server';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Helper function to get client IP address
 */
export function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  if (realIP) {
    return realIP;
  }
  
  return 'unknown';
}

/**
 * Helper function to safely access process APIs in Edge Runtime
 */
export function getSystemInfo() {
  const isNodeRuntime = typeof globalThis.process !== 'undefined' && 
                       globalThis.process.versions && 
                       globalThis.process.versions.node;

  return {
    uptime: isNodeRuntime && globalThis.process.uptime ? globalThis.process.uptime() : Date.now() / 1000,
    memory: isNodeRuntime && globalThis.process.memoryUsage ? globalThis.process.memoryUsage() : {
      rss: 0,
      heapUsed: 0,
      heapTotal: 0,
      external: 0,
      arrayBuffers: 0
    },
    cpuUsage: isNodeRuntime && globalThis.process.cpuUsage ? globalThis.process.cpuUsage() : {
      user: 0,
      system: 0
    },
    platform: isNodeRuntime ? globalThis.process.platform : 'unknown',
    nodeVersion: isNodeRuntime ? globalThis.process.version : 'unknown',
    environment: globalThis.process?.env?.NODE_ENV || 'development'
  };
}

/**
 * Retry configuration interface
 */
export interface RetryConfig {
  maxRetries?: number;
  baseDelay?: number;
  maxDelay?: number;
  backoffFactor?: number;
  retryCondition?: (error: any) => boolean;
}

/**
 * Default retry configuration for API calls
 */
export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 30000, // 30 seconds
  backoffFactor: 2,
  retryCondition: (error: any) => {
    // Retry on rate limiting (429) and temporary server errors (5xx)
    if (error?.status === 429) return true;
    if (error?.status >= 500 && error?.status < 600) return true;
    if (error?.message?.includes('429')) return true;
    if (error?.message?.includes('rate limit')) return true;
    return false;
  }
};

/**
 * Utility function to implement exponential backoff retry logic
 */
export async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  config: RetryConfig = DEFAULT_RETRY_CONFIG
): Promise<T> {
  const {
    maxRetries = 3,
    baseDelay = 1000,
    maxDelay = 30000,
    backoffFactor = 2,
    retryCondition = DEFAULT_RETRY_CONFIG.retryCondition!
  } = config;

  let lastError: any;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      
      // Don't retry if this is the last attempt or if retry condition is not met
      if (attempt === maxRetries || !retryCondition(error)) {
        throw error;
      }
      
      // Calculate delay with exponential backoff
      const delay = Math.min(baseDelay * Math.pow(backoffFactor, attempt), maxDelay);
      
      console.log(`[retryWithBackoff] Attempt ${attempt + 1} failed, retrying in ${delay}ms:`, {
        error: error instanceof Error ? error.message : String(error),
        status: (error as any)?.status,
        attempt: attempt + 1,
        maxRetries: maxRetries + 1,
        delay
      });
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
}
