import { logEvent } from './monitoring';

// Uptime monitoring configuration
export interface UptimeCheck {
  id: string;
  name: string;
  url: string;
  method: 'GET' | 'POST' | 'HEAD';
  interval: number; // in milliseconds
  timeout: number; // in milliseconds
  expectedStatus: number[];
  expectedContent?: string;
  headers?: Record<string, string>;
  body?: string;
  enabled: boolean;
  lastCheck?: number;
  lastStatus?: 'up' | 'down' | 'unknown';
  lastResponseTime?: number;
  consecutiveFailures: number;
  maxFailures: number; // Alert after this many consecutive failures
}

export interface UptimeResult {
  checkId: string;
  timestamp: number;
  status: 'up' | 'down';
  responseTime: number;
  statusCode?: number;
  error?: string;
  location?: string; // For external monitoring services
}

// Default uptime checks
const DEFAULT_UPTIME_CHECKS: UptimeCheck[] = [
  {
    id: 'main-app',
    name: 'Main Application',
    url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001',
    method: 'GET',
    interval: 60000, // 1 minute
    timeout: 10000, // 10 seconds
    expectedStatus: [200],
    enabled: true,
    consecutiveFailures: 0,
    maxFailures: 3
  },
  {
    id: 'api-health',
    name: 'API Health Check',
    url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001'}/api/monitoring/health`,
    method: 'GET',
    interval: 30000, // 30 seconds
    timeout: 5000, // 5 seconds
    expectedStatus: [200],
    expectedContent: 'healthy',
    enabled: true,
    consecutiveFailures: 0,
    maxFailures: 2
  },
  {
    id: 'auth-endpoint',
    name: 'Authentication Endpoint',
    url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001'}/api/auth/session`,
    method: 'GET',
    interval: 120000, // 2 minutes
    timeout: 8000, // 8 seconds
    expectedStatus: [200, 401], // 401 is expected when not authenticated
    enabled: true,
    consecutiveFailures: 0,
    maxFailures: 3
  }
];

// In-memory storage for uptime data (in production, use a database)
let uptimeChecks: UptimeCheck[] = [...DEFAULT_UPTIME_CHECKS];
let uptimeResults: UptimeResult[] = [];
const checkIntervals: Map<string, NodeJS.Timeout> = new Map();

export class UptimeMonitor {
  private static instance: UptimeMonitor;
  
  static getInstance(): UptimeMonitor {
    if (!UptimeMonitor.instance) {
      UptimeMonitor.instance = new UptimeMonitor();
    }
    return UptimeMonitor.instance;
  }

  // Start monitoring all enabled checks
  startMonitoring(): void {
    uptimeChecks.forEach(check => {
      if (check.enabled) {
        this.startCheck(check);
      }
    });
    
    logEvent({
      level: 'info',
      message: 'Uptime monitoring started',
      context: 'uptime',
      metadata: {
        enabledChecks: uptimeChecks.filter(c => c.enabled).length,
        totalChecks: uptimeChecks.length
      },
      timestamp: Date.now()
    });
  }

  // Stop monitoring all checks
  stopMonitoring(): void {
    checkIntervals.forEach((interval, checkId) => {
      clearInterval(interval);
    });
    checkIntervals.clear();
    
    logEvent({
      level: 'info',
      message: 'Uptime monitoring stopped',
      context: 'uptime',
      metadata: {
        stoppedChecks: checkIntervals.size
      },
      timestamp: Date.now()
    });
  }

  // Start monitoring a specific check
  private startCheck(check: UptimeCheck): void {
    // Clear existing interval if any
    const existingInterval = checkIntervals.get(check.id);
    if (existingInterval) {
      clearInterval(existingInterval);
    }

    // Perform initial check
    this.performCheck(check);

    // Set up recurring checks
    const interval = setInterval(() => {
      this.performCheck(check);
    }, check.interval);

    checkIntervals.set(check.id, interval);
  }

  // Perform a single uptime check
  private async performCheck(check: UptimeCheck): Promise<void> {
    const startTime = Date.now();
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), check.timeout);

      const response = await fetch(check.url, {
        method: check.method,
        headers: check.headers,
        body: check.body,
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      
      const responseTime = Date.now() - startTime;
      const isStatusOk = check.expectedStatus.includes(response.status);
      
      let isContentOk = true;
      if (check.expectedContent && response.ok) {
        try {
          const content = await response.text();
          isContentOk = content.includes(check.expectedContent);
        } catch (error) {
          isContentOk = false;
        }
      }

      const isUp = isStatusOk && isContentOk;
      const result: UptimeResult = {
        checkId: check.id,
        timestamp: startTime,
        status: isUp ? 'up' : 'down',
        responseTime,
        statusCode: response.status
      };

      if (!isUp) {
        result.error = `Status: ${response.status}, Content check: ${isContentOk}`;
      }

      this.processResult(check, result);

    } catch (error) {
      const result: UptimeResult = {
        checkId: check.id,
        timestamp: startTime,
        status: 'down',
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Unknown error'
      };

      this.processResult(check, result);
    }
  }

  // Process check result and handle alerts
  private processResult(check: UptimeCheck, result: UptimeResult): void {
    // Update check status
    check.lastCheck = result.timestamp;
    check.lastStatus = result.status;
    check.lastResponseTime = result.responseTime;

    // Handle consecutive failures
    if (result.status === 'down') {
      check.consecutiveFailures++;
    } else {
      check.consecutiveFailures = 0;
    }

    // Store result
    uptimeResults.push(result);

    // Keep only last 1000 results per check
    const checkResults = uptimeResults.filter(r => r.checkId === check.id);
    if (checkResults.length > 1000) {
      uptimeResults = uptimeResults.filter(r => 
        r.checkId !== check.id || 
        checkResults.slice(-1000).includes(r)
      );
    }

    // Log result
    logEvent({
      level: result.status === 'down' ? 'error' : 'debug',
      message: `Uptime check ${result.status}: ${check.name}`,
      context: 'uptime',
      metadata: {
        checkId: check.id,
        checkName: check.name,
        status: result.status,
        responseTime: result.responseTime,
        statusCode: result.statusCode,
        consecutiveFailures: check.consecutiveFailures,
        error: result.error
      },
      timestamp: result.timestamp
    });

    // Trigger alert if max failures reached
    if (check.consecutiveFailures >= check.maxFailures && result.status === 'down') {
      this.triggerDownAlert(check, result);
    } else if (check.consecutiveFailures === 0 && check.lastStatus === 'up') {
      // Service recovered
      this.triggerRecoveryAlert(check, result);
    }
  }

  // Trigger alert when service goes down
  private triggerDownAlert(check: UptimeCheck, result: UptimeResult): void {
    logEvent({
      level: 'error',
      message: `Service DOWN: ${check.name} has failed ${check.consecutiveFailures} consecutive checks`,
      context: 'uptime_alert',
      metadata: {
        checkId: check.id,
        checkName: check.name,
        url: check.url,
        consecutiveFailures: check.consecutiveFailures,
        maxFailures: check.maxFailures,
        lastError: result.error,
        responseTime: result.responseTime
      },
      timestamp: result.timestamp
    });

    // In production, integrate with alerting system
    // alertManager.triggerUptimeAlert('down', check, result);
  }

  // Trigger alert when service recovers
  private triggerRecoveryAlert(check: UptimeCheck, result: UptimeResult): void {
    logEvent({
      level: 'info',
      message: `Service RECOVERED: ${check.name} is back online`,
      context: 'uptime_alert',
      metadata: {
        checkId: check.id,
        checkName: check.name,
        url: check.url,
        responseTime: result.responseTime,
        statusCode: result.statusCode
      },
      timestamp: result.timestamp
    });

    // In production, integrate with alerting system
    // alertManager.triggerUptimeAlert('recovery', check, result);
  }

  // Get uptime statistics
  getUptimeStats(checkId?: string, timeWindow: number = 24 * 60 * 60 * 1000): any {
    const now = Date.now();
    const windowStart = now - timeWindow;
    
    let relevantResults = uptimeResults.filter(r => r.timestamp >= windowStart);
    
    if (checkId) {
      relevantResults = relevantResults.filter(r => r.checkId === checkId);
    }

    const totalChecks = relevantResults.length;
    const upChecks = relevantResults.filter(r => r.status === 'up').length;
    const downChecks = totalChecks - upChecks;
    
    const uptime = totalChecks > 0 ? (upChecks / totalChecks) * 100 : 0;
    
    const responseTimes = relevantResults
      .filter(r => r.status === 'up')
      .map(r => r.responseTime);
    
    const avgResponseTime = responseTimes.length > 0 
      ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length 
      : 0;

    return {
      uptime: Number(uptime.toFixed(2)),
      totalChecks,
      upChecks,
      downChecks,
      avgResponseTime: Math.round(avgResponseTime),
      timeWindow,
      timeWindowHuman: this.formatDuration(timeWindow)
    };
  }

  // Get current status of all checks
  getCurrentStatus(): any[] {
    return uptimeChecks.map(check => ({
      id: check.id,
      name: check.name,
      url: check.url,
      status: check.lastStatus || 'unknown',
      lastCheck: check.lastCheck,
      lastResponseTime: check.lastResponseTime,
      consecutiveFailures: check.consecutiveFailures,
      enabled: check.enabled
    }));
  }

  // Get recent results
  getRecentResults(limit: number = 100): UptimeResult[] {
    return uptimeResults
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  // Add new uptime check
  addCheck(check: UptimeCheck): void {
    uptimeChecks.push(check);
    if (check.enabled) {
      this.startCheck(check);
    }
  }

  // Update existing check
  updateCheck(checkId: string, updates: Partial<UptimeCheck>): boolean {
    const checkIndex = uptimeChecks.findIndex(c => c.id === checkId);
    if (checkIndex === -1) return false;

    const oldCheck = uptimeChecks[checkIndex];
    uptimeChecks[checkIndex] = { ...oldCheck, ...updates };

    // Restart monitoring if enabled
    if (uptimeChecks[checkIndex].enabled) {
      this.startCheck(uptimeChecks[checkIndex]);
    } else {
      const interval = checkIntervals.get(checkId);
      if (interval) {
        clearInterval(interval);
        checkIntervals.delete(checkId);
      }
    }

    return true;
  }

  // Remove uptime check
  removeCheck(checkId: string): boolean {
    const interval = checkIntervals.get(checkId);
    if (interval) {
      clearInterval(interval);
      checkIntervals.delete(checkId);
    }

    const initialLength = uptimeChecks.length;
    uptimeChecks = uptimeChecks.filter(c => c.id !== checkId);
    
    // Remove results for this check
    uptimeResults = uptimeResults.filter(r => r.checkId !== checkId);

    return uptimeChecks.length < initialLength;
  }

  private formatDuration(ms: number): string {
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
}

// Export singleton instance
export const uptimeMonitor = UptimeMonitor.getInstance();

// Auto-start monitoring in production
if (typeof window === 'undefined' && process.env.NODE_ENV === 'production') {
  // Start after a short delay to allow app initialization
  setTimeout(() => {
    uptimeMonitor.startMonitoring();
  }, 10000); // 10 seconds delay
}