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

    // Filter and process errors from requests
    const issues = rawMetrics
      .filter(request => request.statusCode >= 400)
      .map(request => ({
        id: `${request.timestamp}-${request.endpoint}`,
        timestamp: request.timestamp,
        type: getErrorType(request.statusCode),
        severity: getErrorSeverity(request.statusCode),
        message: getErrorMessage(request.statusCode, request.endpoint),
        endpoint: `${request.method} ${request.endpoint}`,
        statusCode: request.statusCode,
        responseTime: request.responseTime,
        userAgent: request.userAgent || 'Unknown',
        ip: request.ip || 'Unknown'
      }))
      .sort((a, b) => b.timestamp - a.timestamp) // Most recent first
      .slice(0, 50); // Limit to 50 most recent issues
    
    // Group issues by type for summary
    const issueSummary = issues.reduce((acc, issue) => {
      acc[issue.type] = (acc[issue.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    // Calculate issue trends (compare with previous time window)
    const previousWindowStart = startTime - (validatedWindow * 2);
    const previousWindowEnd = startTime - validatedWindow;
    
    // Get previous window metrics for trend calculation
    const previousRawMetrics = getRawMetrics(validatedWindow * 2);
    const previousIssues = previousRawMetrics
      .filter(request => 
        request.statusCode >= 400 && 
        request.timestamp >= previousWindowStart && 
        request.timestamp < previousWindowEnd
      );
    
    const trend = issues.length - previousIssues.length;
    const trendPercentage = previousIssues.length > 0 
      ? ((trend / previousIssues.length) * 100).toFixed(1)
      : issues.length > 0 ? '100.0' : '0.0';
    
    const response = {
      issues,
      summary: {
        total: issues.length,
        byType: issueSummary,
        trend: {
          change: trend,
          percentage: trendPercentage,
          direction: trend > 0 ? 'up' : trend < 0 ? 'down' : 'stable'
        }
      },
      timeWindow: validatedWindow,
      timestamp: startTime
    };
    
    // Log issues request
    logEvent({
      level: 'debug',
      message: 'Issues endpoint accessed',
      context: 'issues',
      metadata: {
        timeWindow: validatedWindow,
        totalIssues: issues.length,
        trend: trend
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
      message: 'Issues endpoint error',
      context: 'issues',
      metadata: {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      },
      timestamp: Date.now()
    });
    
    return NextResponse.json(
      {
        error: 'Failed to retrieve issues',
        timestamp: Date.now()
      },
      { status: 500 }
    );
  }
}

function getErrorType(statusCode: number): string {
  if (statusCode >= 500) return 'Server Error';
  if (statusCode >= 400) return 'Client Error';
  return 'Unknown Error';
}

function getErrorSeverity(statusCode: number): 'low' | 'medium' | 'high' | 'critical' {
  if (statusCode >= 500) return 'high';
  if (statusCode === 404) return 'low';
  if (statusCode === 401 || statusCode === 403) return 'medium';
  if (statusCode >= 400) return 'medium';
  return 'low';
}

function getErrorMessage(statusCode: number, path: string): string {
  const messages: Record<number, string> = {
    400: 'Bad Request',
    401: 'Unauthorized Access',
    403: 'Forbidden Access',
    404: 'Resource Not Found',
    405: 'Method Not Allowed',
    429: 'Rate Limit Exceeded',
    500: 'Internal Server Error',
    502: 'Bad Gateway',
    503: 'Service Unavailable',
    504: 'Gateway Timeout'
  };
  
  const baseMessage = messages[statusCode] || `HTTP ${statusCode} Error`;
  return `${baseMessage} on ${path}`;
}