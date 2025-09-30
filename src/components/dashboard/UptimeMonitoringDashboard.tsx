'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Activity, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Globe, 
  AlertTriangle,
  RefreshCw,
  Plus,
  Settings
} from 'lucide-react';

interface UptimeCheck {
  id: string;
  name: string;
  url: string;
  status: 'up' | 'down' | 'unknown';
  lastCheck?: number;
  lastResponseTime?: number;
  consecutiveFailures: number;
  enabled: boolean;
}

interface UptimeStats {
  uptime: number;
  totalChecks: number;
  upChecks: number;
  downChecks: number;
  avgResponseTime: number;
  timeWindow: number;
  timeWindowHuman: string;
}

interface UptimeResult {
  checkId: string;
  timestamp: number;
  status: 'up' | 'down';
  responseTime: number;
  statusCode?: number;
  error?: string;
}

export default function UptimeMonitoringDashboard() {
  const [checks, setChecks] = useState<UptimeCheck[]>([]);
  const [stats, setStats] = useState<UptimeStats | null>(null);
  const [recentResults, setRecentResults] = useState<UptimeResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeWindow, setTimeWindow] = useState(24 * 60 * 60 * 1000); // 24 hours

  // Fetch uptime data
  const fetchUptimeData = async () => {
    try {
      setError(null);
      
      // Fetch current status
      const statusResponse = await fetch('/api/monitoring/uptime?action=status');
      if (!statusResponse.ok) throw new Error('Failed to fetch uptime status');
      const statusData = await statusResponse.json();
      setChecks(statusData.data || []);

      // Fetch statistics
      const statsResponse = await fetch(`/api/monitoring/uptime?action=stats&timeWindow=${timeWindow}`);
      if (!statsResponse.ok) throw new Error('Failed to fetch uptime stats');
      const statsData = await statsResponse.json();
      setStats(statsData.data);

      // Fetch recent results
      const resultsResponse = await fetch('/api/monitoring/uptime?action=results&limit=50');
      if (!resultsResponse.ok) throw new Error('Failed to fetch uptime results');
      const resultsData = await resultsResponse.json();
      setRecentResults(resultsData.data || []);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch uptime data');
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh data
  useEffect(() => {
    fetchUptimeData();
    const interval = setInterval(fetchUptimeData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [timeWindow]);

  // Format timestamp
  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  // Format duration
  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    if (ms < 3600000) return `${(ms / 60000).toFixed(1)}m`;
    return `${(ms / 3600000).toFixed(1)}h`;
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'up': return 'text-green-600';
      case 'down': return 'text-red-600';
      default: return 'text-gray-500';
    }
  };

  // Get status badge variant
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'up': return 'default';
      case 'down': return 'destructive';
      default: return 'secondary';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading uptime data...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4">
        <Card className="border-red-200">
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              <span>Error: {error}</span>
            </div>
            <Button 
              onClick={fetchUptimeData} 
              className="mt-4"
              variant="outline"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const overallUptime = stats ? stats.uptime : 0;
  const activeChecks = checks.filter(c => c.enabled);
  const upServices = checks.filter(c => c.status === 'up').length;
  const downServices = checks.filter(c => c.status === 'down').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Uptime Monitoring</h2>
          <p className="text-gray-600">Monitor service availability and response times</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={fetchUptimeData}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Check
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overall Uptime</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overallUptime.toFixed(2)}%</div>
            <Progress value={overallUptime} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">
              Last {stats?.timeWindowHuman || '24h'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Services Up</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{upServices}</div>
            <p className="text-xs text-muted-foreground">
              of {activeChecks.length} active services
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Services Down</CardTitle>
            <XCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{downServices}</div>
            <p className="text-xs text-muted-foreground">
              requiring attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Response</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats ? formatDuration(stats.avgResponseTime) : 'N/A'}
            </div>
            <p className="text-xs text-muted-foreground">
              across all services
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Service Status */}
      <Card>
        <CardHeader>
          <CardTitle>Service Status</CardTitle>
          <CardDescription>
            Current status of all monitored services
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {checks.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Globe className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No uptime checks configured</p>
                <Button className="mt-4" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Check
                </Button>
              </div>
            ) : (
              checks.map((check) => (
                <div key={check.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className={`h-3 w-3 rounded-full ${
                      check.status === 'up' ? 'bg-green-500' : 
                      check.status === 'down' ? 'bg-red-500' : 'bg-gray-400'
                    }`} />
                    <div>
                      <h4 className="font-medium">{check.name}</h4>
                      <p className="text-sm text-gray-500">{check.url}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-4">
                    <Badge variant={getStatusBadge(check.status)}>
                      {check.status.toUpperCase()}
                    </Badge>
                    
                    {check.lastResponseTime && (
                      <span className="text-sm text-gray-500">
                        {formatDuration(check.lastResponseTime)}
                      </span>
                    )}
                    
                    {check.lastCheck && (
                      <span className="text-sm text-gray-500">
                        {formatTime(check.lastCheck)}
                      </span>
                    )}
                    
                    {check.consecutiveFailures > 0 && (
                      <Badge variant="destructive">
                        {check.consecutiveFailures} failures
                      </Badge>
                    )}
                    
                    <Button variant="ghost" size="sm">
                      <Settings className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>
            Latest uptime check results
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {recentResults.length === 0 ? (
              <div className="text-center py-4 text-gray-500">
                No recent activity
              </div>
            ) : (
              recentResults.slice(0, 10).map((result, index) => {
                const check = checks.find(c => c.id === result.checkId);
                return (
                  <div key={index} className="flex items-center justify-between py-2 border-b last:border-b-0">
                    <div className="flex items-center space-x-3">
                      <div className={`h-2 w-2 rounded-full ${
                        result.status === 'up' ? 'bg-green-500' : 'bg-red-500'
                      }`} />
                      <span className="font-medium">{check?.name || result.checkId}</span>
                      <Badge variant={getStatusBadge(result.status)} className="text-xs">
                        {result.status}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <span>{formatDuration(result.responseTime)}</span>
                      {result.statusCode && (
                        <span>HTTP {result.statusCode}</span>
                      )}
                      <span>{formatTime(result.timestamp)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Time Window Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Time Window</CardTitle>
          <CardDescription>
            Select time period for uptime statistics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex space-x-2">
            {[
              { label: '1 Hour', value: 60 * 60 * 1000 },
              { label: '6 Hours', value: 6 * 60 * 60 * 1000 },
              { label: '24 Hours', value: 24 * 60 * 60 * 1000 },
              { label: '7 Days', value: 7 * 24 * 60 * 60 * 1000 },
              { label: '30 Days', value: 30 * 24 * 60 * 60 * 1000 }
            ].map((option) => (
              <Button
                key={option.value}
                variant={timeWindow === option.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => setTimeWindow(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}