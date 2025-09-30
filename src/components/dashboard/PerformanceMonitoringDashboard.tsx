'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Database, 
  Globe, 
  MemoryStick, 
  Server, 
  TrendingUp,
  Users,
  Zap,
  RefreshCw
} from 'lucide-react';

interface PerformanceMetrics {
  totalRequests: number;
  averageResponseTime: number;
  errorRate: number;
  topEndpoints: Array<{ endpoint: string; count: number }>;
  statusCodes: Record<number, number>;
  // Additional fields for UI display
  throughput?: number;
  uptime?: number;
  memoryUsage?: number;
  cpuUsage?: number;
  activeUsers?: number;
  databaseConnections?: number;
}

interface SystemHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: number;
  checks: Record<string, { status: 'pass' | 'fail'; message?: string; responseTime?: number }>;
  performance?: any;
  version?: string;
  environment?: string;
  uptime?: number;
  memory?: any;
  responseTime?: number;
}

interface EndpointMetrics {
  endpoint: string;
  path: string;
  method: string;
  totalRequests: number;
  errorRate: number;
  averageResponseTime: number;
  minResponseTime: number;
  maxResponseTime: number;
  p95ResponseTime: number;
  p99ResponseTime: number;
  requestsPerMinute: string;
}

export default function PerformanceMonitoringDashboard() {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    totalRequests: 0,
    averageResponseTime: 0,
    errorRate: 0,
    topEndpoints: [],
    statusCodes: {},
    throughput: 0,
    uptime: 0,
    memoryUsage: 0,
    cpuUsage: 0,
    activeUsers: 0,
    databaseConnections: 0
  });

  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    status: 'healthy',
    timestamp: Date.now(),
    checks: {}
  });

  const [endpointMetrics, setEndpointMetrics] = useState<EndpointMetrics[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  // Fetch performance metrics
  const fetchMetrics = async () => {
    try {
      setIsLoading(true);
      
      // Fetch system metrics
      const metricsResponse = await fetch('/api/monitoring/metrics');
      if (metricsResponse.ok) {
        const metricsData = await metricsResponse.json();
        setMetrics(metricsData);
      }

      // Fetch system health
      const healthResponse = await fetch('/api/monitoring/health');
      if (healthResponse.ok) {
        const healthData = await healthResponse.json();
        setSystemHealth(healthData);
      }

      // Fetch endpoint metrics
      const endpointsResponse = await fetch('/api/monitoring/endpoints');
      if (endpointsResponse.ok) {
        const endpointsData = await endpointsResponse.json();
        setEndpointMetrics(endpointsData.endpoints || []);
      }

      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to fetch monitoring data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-refresh every 30 seconds
  useEffect(() => {
    fetchMetrics();
    const interval = setInterval(fetchMetrics, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-600';
      case 'degraded': return 'text-yellow-600';
      case 'unhealthy': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'degraded': return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
      case 'unhealthy': return <AlertTriangle className="h-5 w-5 text-red-600" />;
      default: return <Activity className="h-5 w-5 text-gray-600" />;
    }
  };

  const formatUptime = (uptime: number) => {
    const days = Math.floor(uptime / (24 * 60 * 60));
    const hours = Math.floor((uptime % (24 * 60 * 60)) / (60 * 60));
    const minutes = Math.floor((uptime % (60 * 60)) / 60);
    return `${days}d ${hours}h ${minutes}m`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Performance Monitoring</h1>
          <p className="text-muted-foreground">
            Real-time system performance and health monitoring
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-muted-foreground">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </div>
          <Button 
            onClick={fetchMetrics} 
            disabled={isLoading}
            size="sm"
            variant="outline"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* System Health Alert */}
      {systemHealth.status !== 'healthy' && (
        <Alert variant={systemHealth.status === 'unhealthy' ? 'destructive' : 'default'}>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>System Health Alert</AlertTitle>
          <AlertDescription>
            System status: <span className={getStatusColor(systemHealth.status)}>
              {systemHealth.status.toUpperCase()}
            </span>
            {systemHealth.checks && Object.keys(systemHealth.checks).length > 0 && (
              <div className="mt-2">
                {Object.entries(systemHealth.checks)
                  .filter(([_, check]) => check.status === 'fail')
                  .slice(0, 3)
                  .map(([key, check], index) => (
                    <div key={index} className="text-sm">
                      • {key}: {check.message || 'Check failed'}
                    </div>
                  ))}
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Key Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Status</CardTitle>
            {getStatusIcon(systemHealth.status)}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold capitalize">{systemHealth.status}</div>
            <p className="text-xs text-muted-foreground">
              Uptime: {formatUptime(metrics.uptime || 0)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Response Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.averageResponseTime || 0}ms</div>
            <p className="text-xs text-muted-foreground">
              Average response time
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Error Rate</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(metrics.errorRate || 0).toFixed(2)}%</div>
            <p className="text-xs text-muted-foreground">
              Last 24 hours
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.activeUsers || 0}</div>
            <p className="text-xs text-muted-foreground">
              Currently online
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Metrics */}
      <Tabs defaultValue="performance" className="space-y-4">
        <TabsList>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="resources">Resources</TabsTrigger>
          <TabsTrigger value="endpoints">Endpoints</TabsTrigger>
          <TabsTrigger value="issues">Issues</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2" />
                  Throughput
                </CardTitle>
                <CardDescription>Requests per minute</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{metrics.totalRequests || 0}</div>
                <div className="text-sm text-muted-foreground mt-2">
                  Average over last hour
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Database className="h-5 w-5 mr-2" />
                  Database Connections
                </CardTitle>
                <CardDescription>Active database connections</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{metrics.databaseConnections || 0}</div>
                <div className="text-sm text-muted-foreground mt-2">
                  Connection pool status: {(metrics.databaseConnections || 0) > 50 ? 'High' : 'Normal'}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="resources" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MemoryStick className="h-5 w-5 mr-2" />
                  Memory Usage
                </CardTitle>
                <CardDescription>Current memory consumption</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{(metrics.memoryUsage || 0).toFixed(1)}%</div>
                <Progress value={metrics.memoryUsage || 0} className="mt-2" />
                <div className="text-sm text-muted-foreground mt-2">
                  {(metrics.memoryUsage || 0) > 80 ? 'High usage detected' : 'Normal usage'}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Zap className="h-5 w-5 mr-2" />
                  CPU Usage
                </CardTitle>
                <CardDescription>Current CPU consumption</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{(metrics.cpuUsage || 0).toFixed(1)}%</div>
                <Progress value={metrics.cpuUsage || 0} className="mt-2" />
                <div className="text-sm text-muted-foreground mt-2">
                  {(metrics.cpuUsage || 0) > 80 ? 'High usage detected' : 'Normal usage'}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Server className="h-5 w-5 mr-2" />
                Request Volume
              </CardTitle>
              <CardDescription>Total requests processed</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{metrics.totalRequests || 0}</div>
                <div className="text-sm text-muted-foreground mt-2">
                  Throughput: {(metrics.throughput || 0).toFixed(1)} req/min
                </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="endpoints" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>API Endpoint Performance</CardTitle>
              <CardDescription>Performance metrics for each API endpoint</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {endpointMetrics.map((endpoint, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline">{endpoint.method}</Badge>
                        <span className="font-medium">{endpoint.path}</span>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {endpoint.totalRequests} requests
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{endpoint.averageResponseTime || 0}ms</div>
                      <div className={`text-sm ${(endpoint.errorRate || 0) > 5 ? 'text-red-600' : 'text-green-600'}`}>
                          {(endpoint.errorRate || 0).toFixed(1)}% errors
                        </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="issues" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Issues</CardTitle>
              <CardDescription>System issues and alerts</CardDescription>
            </CardHeader>
            <CardContent>
              {!systemHealth.checks || Object.keys(systemHealth.checks).length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-600" />
                  No issues detected
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(systemHealth.checks)
                    .filter(([_, check]) => check.status === 'fail')
                    .map(([key, check], index) => (
                      <div key={index} className="flex items-start space-x-3 p-4 border rounded-lg">
                        <AlertTriangle className="h-5 w-5 mt-0.5 text-red-600" />
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <Badge variant="destructive">
                              FAILED
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {new Date(systemHealth.timestamp).toLocaleString()}
                            </span>
                          </div>
                          <p className="mt-1">{key}: {check.message || 'Check failed'}</p>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}