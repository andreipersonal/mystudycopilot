import { NextRequest, NextResponse } from 'next/server';
import { cacheGet, cacheSet, cacheGetJSON, cacheSetJSON } from './redis';

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  keyPrefix?: string;
  skipCache?: boolean;
  staleWhileRevalidate?: boolean;
  revalidateAfter?: number; // Seconds after which to revalidate in background
}

// Generate cache key from request
export function generateCacheKey(
  request: NextRequest, 
  prefix: string = 'api'
): string {
  const url = new URL(request.url);
  const method = request.method;
  const pathname = url.pathname;
  const searchParams = url.searchParams.toString();
  
  // Include relevant headers for cache key
  const userAgent = request.headers.get('user-agent') || '';
  const authorization = request.headers.get('authorization') ? 'auth' : 'noauth';
  
  const keyParts = [
    prefix,
    method,
    pathname.replace(/\//g, '_'),
    searchParams,
    authorization
  ].filter(Boolean);
  
  return keyParts.join(':');
}

// Cache wrapper for API responses
export async function withCache<T>(
  cacheKey: string,
  dataFetcher: () => Promise<T>,
  options: CacheOptions = {}
): Promise<T> {
  const {
    ttl = 300, // 5 minutes default
    skipCache = false,
    staleWhileRevalidate = false,
    revalidateAfter = ttl * 0.8 // Revalidate at 80% of TTL
  } = options;

  // Skip cache if disabled
  if (skipCache) {
    return await dataFetcher();
  }

  // Try to get from cache first
  const cached = await cacheGetJSON<{
    data: T;
    timestamp: number;
    ttl: number;
  }>(cacheKey);

  const now = Date.now();
  
  if (cached) {
    const age = (now - cached.timestamp) / 1000; // Age in seconds
    
    // If data is fresh, return it
    if (age < cached.ttl) {
      // Check if we should revalidate in background
      if (staleWhileRevalidate && age > revalidateAfter) {
        // Revalidate in background without blocking
        setImmediate(async () => {
          try {
            const freshData = await dataFetcher();
            await cacheSetJSON(cacheKey, {
              data: freshData,
              timestamp: now,
              ttl
            }, ttl);
          } catch (error) {
            console.warn('Background revalidation failed:', error);
          }
        });
      }
      
      return cached.data;
    }
  }

  // Fetch fresh data
  try {
    const freshData = await dataFetcher();
    
    // Cache the result
    await cacheSetJSON(cacheKey, {
      data: freshData,
      timestamp: now,
      ttl
    }, ttl);
    
    return freshData;
  } catch (error) {
    // If we have stale data and fresh fetch fails, return stale data
    if (cached && staleWhileRevalidate) {
      console.warn('Fresh fetch failed, returning stale data:', error);
      return cached.data;
    }
    
    throw error;
  }
}

// Response caching middleware
export function createCacheMiddleware(options: CacheOptions = {}) {
  return async function cacheMiddleware(
    request: NextRequest,
    handler: (req: NextRequest) => Promise<NextResponse>
  ): Promise<NextResponse> {
    const {
      keyPrefix = 'api',
      ttl = 300,
      skipCache = false
    } = options;

    // Skip caching for non-GET requests
    if (request.method !== 'GET' || skipCache) {
      return await handler(request);
    }

    const cacheKey = generateCacheKey(request, keyPrefix);
    
    try {
      // Try to get cached response
      const cached = await cacheGet(cacheKey);
      
      if (cached) {
        const cachedResponse = JSON.parse(cached);
        return new NextResponse(cachedResponse.body, {
          status: cachedResponse.status,
          headers: {
            ...cachedResponse.headers,
            'X-Cache': 'HIT',
            'Cache-Control': `public, max-age=${ttl}`
          }
        });
      }

      // Execute handler
      const response = await handler(request);
      
      // Cache successful responses
      if (response.status === 200) {
        const responseBody = await response.text();
        const responseHeaders = Object.fromEntries(response.headers.entries());
        
        const cacheData = {
          body: responseBody,
          status: response.status,
          headers: responseHeaders
        };
        
        await cacheSet(cacheKey, JSON.stringify(cacheData), ttl);
        
        // Return response with cache headers
        return new NextResponse(responseBody, {
          status: response.status,
          headers: {
            ...responseHeaders,
            'X-Cache': 'MISS',
            'Cache-Control': `public, max-age=${ttl}`
          }
        });
      }
      
      return response;
      
    } catch (error) {
      console.warn('Cache middleware error:', error);
      // Fallback to original handler
      return await handler(request);
    }
  };
}

// Utility to invalidate cache patterns
export async function invalidateCache(pattern: string): Promise<void> {
  try {
    // This would require Redis SCAN in a real implementation
    // For now, we'll just log the invalidation request
    console.log('Cache invalidation requested for pattern:', pattern);
  } catch (error) {
    console.warn('Cache invalidation error:', error);
  }
}

// Preload cache utility
export async function preloadCache<T>(
  cacheKey: string,
  dataFetcher: () => Promise<T>,
  ttl: number = 300
): Promise<void> {
  try {
    const data = await dataFetcher();
    await cacheSetJSON(cacheKey, {
      data,
      timestamp: Date.now(),
      ttl
    }, ttl);
  } catch (error) {
    console.warn('Cache preload error:', error);
  }
}