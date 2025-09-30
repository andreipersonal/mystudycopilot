// Sentry will be loaded dynamically only when needed to prevent HMR issues

// Alert configuration types
export interface AlertRule {
  id: string;
  name: string;
  description: string;
  condition: AlertCondition;
  threshold: number;
  timeWindow: number; // in milliseconds
  severity: 'low' | 'medium' | 'high' | 'critical';
  enabled: boolean;
  channels: AlertChannel[];
  cooldown: number; // minimum time between alerts in milliseconds
  lastTriggered?: number;
}

export interface AlertCondition {
  metric: 'error_rate' | 'response_time' | 'memory_usage' | 'cpu_usage' | 'request_count';
  operator: 'gt' | 'lt' | 'gte' | 'lte' | 'eq';
  aggregation: 'avg' | 'max' | 'min' | 'sum' | 'count';
}

export interface AlertChannel {
  type: 'email' | 'slack' | 'webhook' | 'sentry';
  config: Record<string, any>;
}

export interface Alert {
  id: string;
  ruleId: string;
  ruleName: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: number;
  value: number;
  threshold: number;
  resolved: boolean;
  resolvedAt?: number;
}

// Default alert rules
const DEFAULT_ALERT_RULES: AlertRule[] = [
  {
    id: 'high-error-rate',
    name: 'High Error Rate',
    description: 'Triggers when error rate exceeds 5% over 5 minutes',
    condition: {
      metric: 'error_rate',
      operator: 'gt',
      aggregation: 'avg'
    },
    threshold: 5, // 5%
    timeWindow: 5 * 60 * 1000, // 5 minutes
    severity: 'high',
    enabled: true,
    channels: [
      { type: 'sentry', config: {} },
      { type: 'email', config: { recipients: ['admin@example.com'] } }
    ],
    cooldown: 15 * 60 * 1000 // 15 minutes
  },
  {
    id: 'slow-response-time',
    name: 'Slow Response Time',
    description: 'Triggers when average response time exceeds 2 seconds',
    condition: {
      metric: 'response_time',
      operator: 'gt',
      aggregation: 'avg'
    },
    threshold: 2000, // 2 seconds in ms
    timeWindow: 10 * 60 * 1000, // 10 minutes
    severity: 'medium',
    enabled: true,
    channels: [
      { type: 'sentry', config: {} }
    ],
    cooldown: 10 * 60 * 1000 // 10 minutes
  },
  {
    id: 'high-memory-usage',
    name: 'High Memory Usage',
    description: 'Triggers when memory usage exceeds 80%',
    condition: {
      metric: 'memory_usage',
      operator: 'gt',
      aggregation: 'avg'
    },
    threshold: 80, // 80%
    timeWindow: 5 * 60 * 1000, // 5 minutes
    severity: 'high',
    enabled: true,
    channels: [
      { type: 'sentry', config: {} }
    ],
    cooldown: 20 * 60 * 1000 // 20 minutes
  },
  {
    id: 'critical-error-spike',
    name: 'Critical Error Spike',
    description: 'Triggers when 5xx errors exceed 10 in 1 minute',
    condition: {
      metric: 'error_rate',
      operator: 'gt',
      aggregation: 'count'
    },
    threshold: 10,
    timeWindow: 60 * 1000, // 1 minute
    severity: 'critical',
    enabled: true,
    channels: [
      { type: 'sentry', config: {} },
      { type: 'email', config: { recipients: ['admin@example.com'] } }
    ],
    cooldown: 5 * 60 * 1000 // 5 minutes
  }
];

// In-memory storage for alerts (in production, use a database)
let alertRules: AlertRule[] = [...DEFAULT_ALERT_RULES];
let activeAlerts: Alert[] = [];

// Alert manager class
export class AlertManager {
  private static instance: AlertManager;
  
  static getInstance(): AlertManager {
    if (!AlertManager.instance) {
      AlertManager.instance = new AlertManager();
    }
    return AlertManager.instance;
  }

  // Check all alert rules against current metrics
  async checkAlerts(metrics: {
    errorRate: number;
    averageResponseTime: number;
    memoryUsage: number;
    cpuUsage: number;
    requestCount: number;
  }): Promise<void> {
    const now = Date.now();
    
    for (const rule of alertRules) {
      if (!rule.enabled) continue;
      
      // Check cooldown period
      if (rule.lastTriggered && (now - rule.lastTriggered) < rule.cooldown) {
        continue;
      }
      
      const shouldTrigger = this.evaluateRule(rule, metrics);
      
      if (shouldTrigger) {
        await this.triggerAlert(rule, metrics);
        rule.lastTriggered = now;
      }
    }
  }

  private evaluateRule(rule: AlertRule, metrics: any): boolean {
    const value = this.getMetricValue(rule.condition.metric, metrics);
    
    switch (rule.condition.operator) {
      case 'gt':
        return value > rule.threshold;
      case 'gte':
        return value >= rule.threshold;
      case 'lt':
        return value < rule.threshold;
      case 'lte':
        return value <= rule.threshold;
      case 'eq':
        return value === rule.threshold;
      default:
        return false;
    }
  }

  private getMetricValue(metric: string, metrics: any): number {
    switch (metric) {
      case 'error_rate':
        return metrics.errorRate;
      case 'response_time':
        return metrics.averageResponseTime;
      case 'memory_usage':
        return metrics.memoryUsage;
      case 'cpu_usage':
        return metrics.cpuUsage;
      case 'request_count':
        return metrics.requestCount;
      default:
        return 0;
    }
  }

  private async triggerAlert(rule: AlertRule, metrics: any): Promise<void> {
    const value = this.getMetricValue(rule.condition.metric, metrics);
    
    const alert: Alert = {
      id: `${rule.id}-${Date.now()}`,
      ruleId: rule.id,
      ruleName: rule.name,
      message: `${rule.name}: ${rule.condition.metric} is ${value} (threshold: ${rule.threshold})`,
      severity: rule.severity,
      timestamp: Date.now(),
      value,
      threshold: rule.threshold,
      resolved: false
    };
    
    activeAlerts.push(alert);
    
    // Log the alert
    console.log(`[ALERT ${rule.severity.toUpperCase()}] ${alert.message}`, {
      ruleId: rule.id,
      ruleName: rule.name,
      value,
      threshold: rule.threshold,
      severity: rule.severity,
      timestamp: alert.timestamp
    });
    
    // Send notifications through configured channels
    for (const channel of rule.channels) {
      await this.sendNotification(channel, alert, rule);
    }
  }

  private async sendNotification(channel: AlertChannel, alert: Alert, rule: AlertRule): Promise<void> {
    try {
      switch (channel.type) {
        case 'sentry':
          await this.sendSentryNotification(alert, rule);
          break;
        case 'email':
          await this.sendEmailNotification(channel, alert, rule);
          break;
        case 'slack':
          await this.sendSlackNotification(channel, alert, rule);
          break;
        case 'webhook':
          await this.sendWebhookNotification(channel, alert, rule);
          break;
      }
    } catch (error) {
      console.error('[ALERT ERROR] Failed to send alert notification', {
        channelType: channel.type,
        alertId: alert.id,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now()
      });
    }
  }

  private async sendSentryNotification(alert: Alert, rule: AlertRule): Promise<void> {
    try {
      // Dynamic import to prevent HMR issues
      const { captureMessage } = await import('@sentry/nextjs');
      
      captureMessage(alert.message, {
        level: alert.severity === 'critical' ? 'error' : 'warning',
        tags: {
          alertRule: rule.id,
          alertSeverity: alert.severity
        },
        extra: {
          value: alert.value,
          threshold: alert.threshold,
          ruleDescription: rule.description
        }
      });
    } catch (error) {
      console.warn('Failed to send Sentry notification:', error);
    }
  }

  private async sendEmailNotification(channel: AlertChannel, alert: Alert, rule: AlertRule): Promise<void> {
    // In production, integrate with email service (SendGrid, AWS SES, etc.)
    console.log(`Email notification would be sent to: ${channel.config.recipients?.join(', ')}`);
    console.log(`Subject: [${alert.severity.toUpperCase()}] ${alert.message}`);
  }

  private async sendSlackNotification(channel: AlertChannel, alert: Alert, rule: AlertRule): Promise<void> {
    // In production, integrate with Slack API
    console.log(`Slack notification would be sent to: ${channel.config.webhook || channel.config.channel}`);
  }

  private async sendWebhookNotification(channel: AlertChannel, alert: Alert, rule: AlertRule): Promise<void> {
    if (!channel.config.url) return;
    
    try {
      await fetch(channel.config.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(channel.config.headers || {})
        },
        body: JSON.stringify({
          alert,
          rule: {
            id: rule.id,
            name: rule.name,
            description: rule.description,
            severity: rule.severity
          },
          timestamp: Date.now()
        })
      });
    } catch (error) {
      throw new Error(`Webhook notification failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get active alerts
  getActiveAlerts(): Alert[] {
    return activeAlerts.filter(alert => !alert.resolved);
  }

  // Resolve an alert
  resolveAlert(alertId: string): boolean {
    const alert = activeAlerts.find(a => a.id === alertId);
    if (alert && !alert.resolved) {
      alert.resolved = true;
      alert.resolvedAt = Date.now();
      
      console.log(`[ALERT RESOLVED] Alert resolved: ${alert.message}`, {
        alertId: alert.id,
        ruleId: alert.ruleId,
        resolvedAt: alert.resolvedAt,
        timestamp: Date.now()
      });
      
      return true;
    }
    return false;
  }

  // Get alert rules
  getAlertRules(): AlertRule[] {
    return [...alertRules];
  }

  // Update alert rule
  updateAlertRule(ruleId: string, updates: Partial<AlertRule>): boolean {
    const ruleIndex = alertRules.findIndex(rule => rule.id === ruleId);
    if (ruleIndex !== -1) {
      alertRules[ruleIndex] = { ...alertRules[ruleIndex], ...updates };
      return true;
    }
    return false;
  }

  // Add new alert rule
  addAlertRule(rule: AlertRule): void {
    alertRules.push(rule);
  }

  // Remove alert rule
  removeAlertRule(ruleId: string): boolean {
    const initialLength = alertRules.length;
    alertRules = alertRules.filter(rule => rule.id !== ruleId);
    return alertRules.length < initialLength;
  }
}

// Export singleton instance
export const alertManager = AlertManager.getInstance();