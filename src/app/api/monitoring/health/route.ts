import { NextRequest, NextResponse } from 'next/server';
import { getMetricsSummary, logEvent, getHealthStatus, getPerformanceMetricsSummary } from '@/lib/monitoring';
import { getClientIP, getSystemInfo } from '@/lib/utils';

/**
 * Health check endpoint for monitoring system status
 * GET /api/monitoring/health
 */
export async function GET(request: NextRequest) {
  try {
    const startTime = Date.now();
    
    // Get comprehensive health status
    const healthStatus = getHealthStatus();
    
    // Get performance metrics summary
    const performanceMetrics = getPerformanceMetricsSummary();
    
    // Log health check request
    logEvent({
      level: 'debug',
      message: 'Health check requested',
      context: 'health_check',
      metadata: {
        status: healthStatus.status,
        ip: getClientIP(request),
        userAgent: request.headers.get('user-agent')
      },
      timestamp: startTime
    });
    
    // Determine HTTP status code based on health
    let httpStatus = 200;
    if (healthStatus.status === 'degraded') {
      httpStatus = 200; // Still operational
    } else if (healthStatus.status === 'unhealthy') {
      httpStatus = 503; // Service unavailable
    }
    
    // Add additional system information (Edge Runtime compatible)
    const systemInfo = getSystemInfo();
    const response = {
      ...healthStatus,
      performance: performanceMetrics,
      version: systemInfo.environment === 'development' ? '1.0.0' : globalThis.process?.env?.npm_package_version || '1.0.0',
      environment: systemInfo.environment,
      uptime: systemInfo.uptime,
      memory: systemInfo.memory,
      responseTime: Date.now() - startTime
    };
    
    return NextResponse.json(response, { 
      status: httpStatus,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });
    
  } catch (error) {
    // Log health check error
    logEvent({
      level: 'error',
      message: 'Health check endpoint error',
      context: 'health_check',
      metadata: {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      },
      timestamp: Date.now()
    });
    
    return NextResponse.json(
      {
        status: 'unhealthy',
        timestamp: Date.now(),
        error: 'Health check failed',
        checks: {}
      },
      { status: 500 }
    );
  }
}