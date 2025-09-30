import { NextRequest, NextResponse } from 'next/server';
import { collectPerformanceMetrics, getPerformanceMetricsSummary, logEvent } from '@/lib/monitoring';
import { getClientIP, getSystemInfo } from '@/lib/utils';

/**
 * Performance metrics endpoint for detailed system performance monitoring
 * GET /api/monitoring/performance
 */
export async function GET(request: NextRequest) {
  try {
    const startTime = Date.now();
    
    // Get comprehensive performance metrics
    const performanceMetrics = getPerformanceMetricsSummary();
    
    // Add system information (Edge Runtime compatible)
    const systemInfo = getSystemInfo();
    
    // Prepare response
    const response = {
      ...performanceMetrics,
      system: systemInfo,
      timestamp: startTime,
      responseTime: Date.now() - startTime
    };
    
    // Log performance metrics request
    logEvent({
      level: 'debug',
      message: 'Performance metrics accessed',
      context: 'performance_monitoring',
      metadata: {
        memoryUsage: systemInfo.memory.heapUsed,
        uptime: systemInfo.uptime,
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
    // Log performance metrics error
    logEvent({
      level: 'error',
      message: 'Performance metrics endpoint error',
      context: 'performance_monitoring',
      metadata: {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      },
      timestamp: Date.now()
    });
    
    return NextResponse.json(
      {
        error: 'Failed to retrieve performance metrics',
        timestamp: Date.now()
      },
      { status: 500 }
    );
  }
}