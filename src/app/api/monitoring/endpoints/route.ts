import { NextRequest, NextResponse } from 'next/server';
import { getRawMetrics, logEvent } from '@/lib/monitoring';

export async function GET(request: NextRequest) {
  try {
    const startTime = Date.now();
    const { searchParams } = new URL(request.url);
    
    // Get time window from query params (default: 1 hour)
    const timeWindow = parseInt(searchParams.get('window') || '3600000');
    const validatedWindow = Math.min(timeWindow, 24 * 60 * 60 * 1000);
    
    // Get raw metrics data
    const rawMetrics = getRawMetrics(validatedWindow);
    
    // Group requests by endpoint
    const endpointStats = new Map<string, {
      path: string;
      method: string;
      totalRequests: number;
      errorCount: number;
      totalResponseTime: number;
      minResponseTime: number;
      maxResponseTime: number;
      responseTimes: number[];
    }>();
    
    // Process requests to calculate endpoint statistics
    rawMetrics.forEach(request => {
      const key = `${request.method} ${request.endpoint}`;
      
      if (!endpointStats.has(key)) {
        endpointStats.set(key, {
          path: request.endpoint,
          method: request.method,
          totalRequests: 0,
          errorCount: 0,
          totalResponseTime: 0,
          minResponseTime: Infinity,
          maxResponseTime: 0,
          responseTimes: []
        });
      }
      
      const stats = endpointStats.get(key)!;
      stats.totalRequests++;
      stats.totalResponseTime += request.responseTime;
      stats.minResponseTime = Math.min(stats.minResponseTime, request.responseTime);
      stats.maxResponseTime = Math.max(stats.maxResponseTime, request.responseTime);
      stats.responseTimes.push(request.responseTime);
      
      if (request.statusCode >= 400) {
        stats.errorCount++;
      }
    });
    
    // Calculate final statistics for each endpoint
    const endpoints = Array.from(endpointStats.entries()).map(([key, stats]) => {
      const sortedTimes = stats.responseTimes.sort((a, b) => a - b);
      const p95Index = Math.floor(sortedTimes.length * 0.95);
      const p99Index = Math.floor(sortedTimes.length * 0.99);
      
      return {
        endpoint: key,
        path: stats.path,
        method: stats.method,
        totalRequests: stats.totalRequests,
        errorRate: (stats.errorCount / stats.totalRequests) * 100,
        averageResponseTime: stats.totalResponseTime / stats.totalRequests,
        minResponseTime: stats.minResponseTime === Infinity ? 0 : stats.minResponseTime,
        maxResponseTime: stats.maxResponseTime,
        p95ResponseTime: sortedTimes[p95Index] || 0,
        p99ResponseTime: sortedTimes[p99Index] || 0,
        requestsPerMinute: (stats.totalRequests / (validatedWindow / 60000)).toFixed(2)
      };
    });
    
    // Sort by total requests (most active endpoints first)
    endpoints.sort((a, b) => b.totalRequests - a.totalRequests);
    
    const response = {
      endpoints: endpoints.slice(0, 20), // Top 20 endpoints
      timeWindow: validatedWindow,
      timestamp: startTime,
      totalEndpoints: endpoints.length
    };
    
    // Log endpoint metrics request
    logEvent({
      level: 'debug',
      message: 'Endpoint metrics accessed',
      context: 'endpoints',
      metadata: {
        timeWindow: validatedWindow,
        totalEndpoints: endpoints.length,
        topEndpoint: endpoints[0]?.endpoint || 'none'
      },
      timestamp: startTime
    });
    
    return NextResponse.json(response, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });
    
  } catch (error) {
    logEvent({
      level: 'error',
      message: 'Endpoint metrics error',
      context: 'endpoints',
      metadata: {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      },
      timestamp: Date.now()
    });
    
    return NextResponse.json(
      {
        error: 'Failed to retrieve endpoint metrics',
        timestamp: Date.now()
      },
      { status: 500 }
    );
  }
}