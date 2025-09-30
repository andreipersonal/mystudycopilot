import { NextRequest, NextResponse } from 'next/server';
import { uptimeMonitor } from '@/lib/uptime';
import { logEvent } from '@/lib/monitoring';

// GET /api/monitoring/uptime - Get uptime statistics and status
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action') || 'stats';
    const checkId = searchParams.get('checkId');
    const timeWindow = parseInt(searchParams.get('timeWindow') || '86400000'); // 24 hours default
    const limit = parseInt(searchParams.get('limit') || '100');

    let data;

    switch (action) {
      case 'stats':
        data = uptimeMonitor.getUptimeStats(checkId || undefined, timeWindow);
        break;
      
      case 'status':
        data = uptimeMonitor.getCurrentStatus();
        break;
      
      case 'results':
        data = uptimeMonitor.getRecentResults(limit);
        break;
      
      default:
        return NextResponse.json(
          { error: 'Invalid action. Use: stats, status, or results' },
          { status: 400 }
        );
    }

    // Log access
    logEvent({
      level: 'debug',
      message: `Uptime monitoring data accessed: ${action}`,
      context: 'api',
      metadata: {
        action,
        checkId,
        timeWindow,
        limit,
        userAgent: request.headers.get('user-agent'),
        ip: request.headers.get('x-forwarded-for') || 'unknown'
      },
      timestamp: Date.now()
    });

    return NextResponse.json({
      success: true,
      data,
      timestamp: Date.now()
    });

  } catch (error) {
    // Log error
    logEvent({
      level: 'error',
      message: 'Failed to retrieve uptime monitoring data',
      context: 'api',
      metadata: {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        url: request.url,
        method: request.method
      },
      timestamp: Date.now()
    });

    return NextResponse.json(
      { 
        error: 'Failed to retrieve uptime data',
        message: process.env.NODE_ENV === 'development' 
          ? (error instanceof Error ? error.message : 'Unknown error')
          : 'Internal server error'
      },
      { status: 500 }
    );
  }
}

// POST /api/monitoring/uptime - Add or update uptime check
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, checkId, check } = body;

    if (!action) {
      return NextResponse.json(
        { error: 'Action is required' },
        { status: 400 }
      );
    }

    let result;

    switch (action) {
      case 'add':
        if (!check || !check.id || !check.name || !check.url) {
          return NextResponse.json(
            { error: 'Check object with id, name, and url is required' },
            { status: 400 }
          );
        }
        
        // Set defaults
        const newCheck = {
          method: 'GET',
          interval: 60000,
          timeout: 10000,
          expectedStatus: [200],
          enabled: true,
          consecutiveFailures: 0,
          maxFailures: 3,
          ...check
        };
        
        uptimeMonitor.addCheck(newCheck);
        result = { message: 'Uptime check added successfully', checkId: newCheck.id };
        break;
      
      case 'update':
        if (!checkId) {
          return NextResponse.json(
            { error: 'Check ID is required for update' },
            { status: 400 }
          );
        }
        
        const updated = uptimeMonitor.updateCheck(checkId, check);
        if (!updated) {
          return NextResponse.json(
            { error: 'Check not found' },
            { status: 404 }
          );
        }
        
        result = { message: 'Uptime check updated successfully', checkId };
        break;
      
      case 'start':
        uptimeMonitor.startMonitoring();
        result = { message: 'Uptime monitoring started' };
        break;
      
      case 'stop':
        uptimeMonitor.stopMonitoring();
        result = { message: 'Uptime monitoring stopped' };
        break;
      
      default:
        return NextResponse.json(
          { error: 'Invalid action. Use: add, update, start, or stop' },
          { status: 400 }
        );
    }

    // Log action
    logEvent({
      level: 'info',
      message: `Uptime monitoring action performed: ${action}`,
      context: 'api',
      metadata: {
        action,
        checkId,
        userAgent: request.headers.get('user-agent'),
        ip: request.headers.get('x-forwarded-for') || 'unknown'
      },
      timestamp: Date.now()
    });

    return NextResponse.json({
      success: true,
      ...result,
      timestamp: Date.now()
    });

  } catch (error) {
    // Log error
    logEvent({
      level: 'error',
      message: 'Failed to perform uptime monitoring action',
      context: 'api',
      metadata: {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        url: request.url,
        method: request.method
      },
      timestamp: Date.now()
    });

    return NextResponse.json(
      { 
        error: 'Failed to perform uptime action',
        message: process.env.NODE_ENV === 'development' 
          ? (error instanceof Error ? error.message : 'Unknown error')
          : 'Internal server error'
      },
      { status: 500 }
    );
  }
}

// DELETE /api/monitoring/uptime - Remove uptime check
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const checkId = searchParams.get('checkId');

    if (!checkId) {
      return NextResponse.json(
        { error: 'Check ID is required' },
        { status: 400 }
      );
    }

    const removed = uptimeMonitor.removeCheck(checkId);
    
    if (!removed) {
      return NextResponse.json(
        { error: 'Check not found' },
        { status: 404 }
      );
    }

    // Log removal
    logEvent({
      level: 'info',
      message: `Uptime check removed: ${checkId}`,
      context: 'api',
      metadata: {
        checkId,
        userAgent: request.headers.get('user-agent'),
        ip: request.headers.get('x-forwarded-for') || 'unknown'
      },
      timestamp: Date.now()
    });

    return NextResponse.json({
      success: true,
      message: 'Uptime check removed successfully',
      checkId,
      timestamp: Date.now()
    });

  } catch (error) {
    // Log error
    logEvent({
      level: 'error',
      message: 'Failed to remove uptime check',
      context: 'api',
      metadata: {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        url: request.url,
        method: request.method
      },
      timestamp: Date.now()
    });

    return NextResponse.json(
      { 
        error: 'Failed to remove uptime check',
        message: process.env.NODE_ENV === 'development' 
          ? (error instanceof Error ? error.message : 'Unknown error')
          : 'Internal server error'
      },
      { status: 500 }
    );
  }
}