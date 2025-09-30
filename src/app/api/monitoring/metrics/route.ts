import { NextRequest, NextResponse } from 'next/server';
import { getMetricsSummary, logEvent } from '@/lib/monitoring';
import { getClientIP } from '@/lib/utils';

/**
 * Metrics endpoint for monitoring API performance and usage
 * GET /api/monitoring/metrics?window=3600000 (optional time window in ms)
 */
export async function GET(request: NextRequest) {
  try {
    const startTime = Date.now();
    const { searchParams } = new URL(request.url);
    
    // Get time window from query params (default: 1 hour)
    const timeWindow = parseInt(searchParams.get('window') || '3600000');
    
    // Validate time window (max 24 hours)
    const validatedWindow = Math.min(timeWindow, 24 * 60 * 60 * 1000);
    
    // Get metrics summary
    const metrics = getMetricsSummary(validatedWindow);
    
    // Add additional context
    const response = {
      ...metrics,
      timeWindow: validatedWindow,
      timeWindowHuman: formatDuration(validatedWindow),
      timestamp: startTime,
      environment: globalThis.process?.env?.NODE_ENV || 'development'
    };
    
    // Log metrics request
    logEvent({
      level: 'debug',
      message: 'Metrics endpoint accessed',
      context: 'metrics',
      metadata: {
        timeWindow: validatedWindow,
        totalRequests: metrics.totalRequests,
        errorRate: metrics.errorRate,
        ip: getClientIP(request)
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
    // Log metrics error
    logEvent({
      level: 'error',
      message: 'Metrics endpoint error',
      context: 'metrics',
      metadata: {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      },
      timestamp: Date.now()
    });
    
    return NextResponse.json(
      {
        error: 'Failed to retrieve metrics',
        timestamp: Date.now()
      },
      { status: 500 }
    );
  }
}

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) {
    return `${days}d ${hours % 24}h`;
  } else if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}