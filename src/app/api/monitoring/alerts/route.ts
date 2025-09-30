import { NextRequest, NextResponse } from 'next/server';
// Dynamic imports for alerting to prevent HMR issues
import { logEvent } from '@/lib/monitoring';

export async function GET(request: NextRequest) {
  try {
    const { alertManager } = await import('@/lib/alerting');
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'active';
    
    let response;
    
    switch (type) {
      case 'active':
        response = {
          alerts: alertManager.getActiveAlerts(),
          timestamp: Date.now()
        };
        break;
      case 'rules':
        response = {
          rules: alertManager.getAlertRules(),
          timestamp: Date.now()
        };
        break;
      case 'all':
        response = {
          activeAlerts: alertManager.getActiveAlerts(),
          rules: alertManager.getAlertRules(),
          timestamp: Date.now()
        };
        break;
      default:
        return NextResponse.json(
          { error: 'Invalid type parameter. Use: active, rules, or all' },
          { status: 400 }
        );
    }
    
    logEvent({
      level: 'debug',
      message: `Alerts endpoint accessed - type: ${type}`,
      context: 'alerts',
      metadata: {
        type,
        activeAlertsCount: alertManager.getActiveAlerts().length,
        rulesCount: alertManager.getAlertRules().length
      },
      timestamp: Date.now()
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
      message: 'Alerts endpoint error',
      context: 'alerts',
      metadata: {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      },
      timestamp: Date.now()
    });
    
    return NextResponse.json(
      {
        error: 'Failed to retrieve alerts',
        timestamp: Date.now()
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { alertManager } = await import('@/lib/alerting');
    const body = await request.json();
    const { action, ...data } = body;
    
    switch (action) {
      case 'resolve':
        const { alertId } = data;
        if (!alertId) {
          return NextResponse.json(
            { error: 'Alert ID is required' },
            { status: 400 }
          );
        }
        
        const resolved = alertManager.resolveAlert(alertId);
        if (!resolved) {
          return NextResponse.json(
            { error: 'Alert not found or already resolved' },
            { status: 404 }
          );
        }
        
        logEvent({
          level: 'info',
          message: `Alert resolved via API: ${alertId}`,
          context: 'alerts',
          metadata: { alertId },
          timestamp: Date.now()
        });
        
        return NextResponse.json({ success: true, alertId });
        
      case 'create_rule':
        const rule = data;
        if (!rule.id || !rule.name || !rule.condition) {
          return NextResponse.json(
            { error: 'Invalid rule data. Required: id, name, condition' },
            { status: 400 }
          );
        }
        
        alertManager.addAlertRule(rule);
        
        logEvent({
          level: 'info',
          message: `New alert rule created: ${rule.name}`,
          context: 'alerts',
          metadata: { ruleId: rule.id, ruleName: rule.name },
          timestamp: Date.now()
        });
        
        return NextResponse.json({ success: true, rule });
        
      case 'update_rule':
        const { ruleId, updates } = data;
        if (!ruleId || !updates) {
          return NextResponse.json(
            { error: 'Rule ID and updates are required' },
            { status: 400 }
          );
        }
        
        const updated = alertManager.updateAlertRule(ruleId, updates);
        if (!updated) {
          return NextResponse.json(
            { error: 'Rule not found' },
            { status: 404 }
          );
        }
        
        logEvent({
          level: 'info',
          message: `Alert rule updated: ${ruleId}`,
          context: 'alerts',
          metadata: { ruleId, updates },
          timestamp: Date.now()
        });
        
        return NextResponse.json({ success: true, ruleId });
        
      default:
        return NextResponse.json(
          { error: 'Invalid action. Use: resolve, create_rule, or update_rule' },
          { status: 400 }
        );
    }
    
  } catch (error) {
    logEvent({
      level: 'error',
      message: 'Alerts POST endpoint error',
      context: 'alerts',
      metadata: {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      },
      timestamp: Date.now()
    });
    
    return NextResponse.json(
      {
        error: 'Failed to process alert request',
        timestamp: Date.now()
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { alertManager } = await import('@/lib/alerting');
    const { searchParams } = new URL(request.url);
    const ruleId = searchParams.get('ruleId');
    
    if (!ruleId) {
      return NextResponse.json(
        { error: 'Rule ID is required' },
        { status: 400 }
      );
    }
    
    const deleted = alertManager.removeAlertRule(ruleId);
    if (!deleted) {
      return NextResponse.json(
        { error: 'Rule not found' },
        { status: 404 }
      );
    }
    
    logEvent({
      level: 'info',
      message: `Alert rule deleted: ${ruleId}`,
      context: 'alerts',
      metadata: { ruleId },
      timestamp: Date.now()
    });
    
    return NextResponse.json({ success: true, ruleId });
    
  } catch (error) {
    logEvent({
      level: 'error',
      message: 'Alerts DELETE endpoint error',
      context: 'alerts',
      metadata: {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      },
      timestamp: Date.now()
    });
    
    return NextResponse.json(
      {
        error: 'Failed to delete alert rule',
        timestamp: Date.now()
      },
      { status: 500 }
    );
  }
}