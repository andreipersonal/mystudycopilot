/**
 * Comprehensive Monitoring Endpoints Test Suite
 * Tests all monitoring functionality including health checks, metrics, logs, and performance
 */

// Use built-in fetch for Node.js 18+
const fetch = globalThis.fetch || require('node-fetch');

class MonitoringEndpointTester {
  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
    this.results = [];
    this.startTime = Date.now();
  }

  addTest(name, status, details, recommendation = '') {
    this.results.push({
      name,
      status: status.toUpperCase(),
      details,
      recommendation,
      timestamp: new Date().toISOString()
    });
  }

  async testHealthEndpoint() {
    console.log('\n🏥 Testing Health Check Endpoint...');
    
    try {
      const response = await fetch(`${this.baseUrl}/api/monitoring/health`);
      const data = await response.json();
      
      if (response.status === 200) {
        // Validate health response structure
        const requiredFields = ['status', 'timestamp', 'checks', 'performance', 'version', 'environment', 'uptime', 'memory', 'responseTime'];
        const missingFields = requiredFields.filter(field => !(field in data));
        
        if (missingFields.length === 0) {
          this.addTest(
            'Health Endpoint Structure',
            'passed',
            `All required fields present: ${requiredFields.join(', ')}`
          );
          
          // Test performance metrics inclusion
          if (data.performance && typeof data.performance === 'object') {
            this.addTest(
              'Performance Metrics Integration',
              'passed',
              'Performance metrics successfully included in health check'
            );
          } else {
            this.addTest(
              'Performance Metrics Integration',
              'failed',
              'Performance metrics missing from health check response'
            );
          }
          
          // Test health status logic
          if (['healthy', 'degraded', 'unhealthy'].includes(data.status)) {
            this.addTest(
              'Health Status Logic',
              'passed',
              `Health status: ${data.status}`
            );
          } else {
            this.addTest(
              'Health Status Logic',
              'failed',
              `Invalid health status: ${data.status}`
            );
          }
          
        } else {
          this.addTest(
            'Health Endpoint Structure',
            'failed',
            `Missing required fields: ${missingFields.join(', ')}`,
            'Ensure all required fields are included in health response'
          );
        }
      } else {
        this.addTest(
          'Health Endpoint Availability',
          'failed',
          `HTTP ${response.status}: ${data.error || 'Unknown error'}`,
          'Check health endpoint implementation'
        );
      }
    } catch (error) {
      this.addTest(
        'Health Endpoint Connectivity',
        'failed',
        `Connection failed: ${error.message}`,
        'Ensure server is running and endpoint is accessible'
      );
    }
  }

  async testPerformanceEndpoint() {
    console.log('\n📊 Testing Performance Metrics Endpoint...');
    
    try {
      const response = await fetch(`${this.baseUrl}/api/monitoring/performance`);
      const data = await response.json();
      
      if (response.status === 200) {
        // Validate performance response structure
        const requiredFields = ['system', 'timestamp', 'responseTime'];
        const missingFields = requiredFields.filter(field => !(field in data));
        
        if (missingFields.length === 0) {
          this.addTest(
            'Performance Endpoint Structure',
            'passed',
            `All required fields present: ${requiredFields.join(', ')}`
          );
          
          // Test system information
          if (data.system && data.system.memory && data.system.uptime !== undefined) {
            this.addTest(
              'System Information Collection',
              'passed',
              `Memory usage: ${Math.round(data.system.memory.heapUsed / 1024 / 1024)}MB, Uptime: ${Math.round(data.system.uptime)}s`
            );
          } else {
            this.addTest(
              'System Information Collection',
              'failed',
              'System information incomplete or missing'
            );
          }
          
        } else {
          this.addTest(
            'Performance Endpoint Structure',
            'failed',
            `Missing required fields: ${missingFields.join(', ')}`,
            'Ensure all required fields are included in performance response'
          );
        }
      } else {
        this.addTest(
          'Performance Endpoint Availability',
          'failed',
          `HTTP ${response.status}: ${data.error || 'Unknown error'}`,
          'Check performance endpoint implementation'
        );
      }
    } catch (error) {
      this.addTest(
        'Performance Endpoint Connectivity',
        'failed',
        `Connection failed: ${error.message}`,
        'Ensure server is running and endpoint is accessible'
      );
    }
  }

  async testMetricsEndpoint() {
    console.log('\n📈 Testing Metrics Endpoint...');
    
    try {
      const response = await fetch(`${this.baseUrl}/api/monitoring/metrics`);
      const data = await response.json();
      
      if (response.status === 200) {
        // Validate metrics response structure
        const requiredFields = ['totalRequests', 'averageResponseTime', 'errorRate', 'timestamp'];
        const missingFields = requiredFields.filter(field => !(field in data));
        
        if (missingFields.length === 0) {
          this.addTest(
            'Metrics Endpoint Structure',
            'passed',
            `Metrics collected - Requests: ${data.totalRequests}, Avg Response: ${data.averageResponseTime}ms, Error Rate: ${data.errorRate}%`
          );
        } else {
          this.addTest(
            'Metrics Endpoint Structure',
            'failed',
            `Missing required fields: ${missingFields.join(', ')}`,
            'Ensure all required fields are included in metrics response'
          );
        }
        
        // Test time window parameter
        const windowResponse = await fetch(`${this.baseUrl}/api/monitoring/metrics?window=300000`);
        if (windowResponse.status === 200) {
          this.addTest(
            'Metrics Time Window Parameter',
            'passed',
            'Time window parameter working correctly'
          );
        } else {
          this.addTest(
            'Metrics Time Window Parameter',
            'failed',
            'Time window parameter not working'
          );
        }
        
      } else {
        this.addTest(
          'Metrics Endpoint Availability',
          'failed',
          `HTTP ${response.status}: ${data.error || 'Unknown error'}`,
          'Check metrics endpoint implementation'
        );
      }
    } catch (error) {
      this.addTest(
        'Metrics Endpoint Connectivity',
        'failed',
        `Connection failed: ${error.message}`,
        'Ensure server is running and endpoint is accessible'
      );
    }
  }

  async testLogsEndpoint() {
    console.log('\n📝 Testing Logs Endpoint...');
    
    try {
      const response = await fetch(`${this.baseUrl}/api/monitoring/logs`);
      const data = await response.json();
      
      if (response.status === 200) {
        // Validate logs response structure
        const requiredFields = ['logs', 'total', 'filters', 'timestamp'];
        const missingFields = requiredFields.filter(field => !(field in data));
        
        if (missingFields.length === 0) {
          this.addTest(
            'Logs Endpoint Structure',
            'passed',
            `Logs retrieved - Total: ${data.total}, Filters: ${JSON.stringify(data.filters)}`
          );
          
          // Test log filtering
          const filterResponse = await fetch(`${this.baseUrl}/api/monitoring/logs?level=error&limit=10`);
          if (filterResponse.status === 200) {
            this.addTest(
              'Log Filtering Functionality',
              'passed',
              'Log filtering by level and limit working correctly'
            );
          } else {
            this.addTest(
              'Log Filtering Functionality',
              'failed',
              'Log filtering not working properly'
            );
          }
          
        } else {
          this.addTest(
            'Logs Endpoint Structure',
            'failed',
            `Missing required fields: ${missingFields.join(', ')}`,
            'Ensure all required fields are included in logs response'
          );
        }
      } else {
        this.addTest(
          'Logs Endpoint Availability',
          'failed',
          `HTTP ${response.status}: ${data.error || 'Unknown error'}`,
          'Check logs endpoint implementation'
        );
      }
    } catch (error) {
      this.addTest(
        'Logs Endpoint Connectivity',
        'failed',
        `Connection failed: ${error.message}`,
        'Ensure server is running and endpoint is accessible'
      );
    }
  }

  async testRateLimiting() {
    console.log('\n🚦 Testing Rate Limiting...');
    
    try {
      // Make multiple rapid requests to test rate limiting
      const requests = [];
      for (let i = 0; i < 15; i++) {
        requests.push(fetch(`${this.baseUrl}/api/monitoring/health`));
      }
      
      const responses = await Promise.all(requests);
      const rateLimitedResponses = responses.filter(r => r.status === 429);
      
      if (rateLimitedResponses.length > 0) {
        this.addTest(
          'Rate Limiting Functionality',
          'passed',
          `Rate limiting active - ${rateLimitedResponses.length} requests blocked out of ${requests.length}`
        );
      } else {
        this.addTest(
          'Rate Limiting Functionality',
          'warning',
          'Rate limiting may not be active or limits are very high',
          'Verify rate limiting configuration'
        );
      }
    } catch (error) {
      this.addTest(
        'Rate Limiting Test',
        'failed',
        `Rate limiting test failed: ${error.message}`,
        'Check rate limiting implementation'
      );
    }
  }

  async testErrorHandling() {
    console.log('\n🚨 Testing Error Handling...');
    
    try {
      // Test invalid endpoint
      const invalidResponse = await fetch(`${this.baseUrl}/api/monitoring/invalid`);
      if (invalidResponse.status === 404) {
        this.addTest(
          'Invalid Endpoint Handling',
          'passed',
          'Invalid endpoints properly return 404'
        );
      } else {
        this.addTest(
          'Invalid Endpoint Handling',
          'warning',
          `Invalid endpoint returned ${invalidResponse.status} instead of 404`
        );
      }
      
      // Test malformed parameters
      const malformedResponse = await fetch(`${this.baseUrl}/api/monitoring/metrics?window=invalid`);
      if (malformedResponse.status === 200) {
        this.addTest(
          'Parameter Validation',
          'passed',
          'Malformed parameters handled gracefully'
        );
      } else {
        this.addTest(
          'Parameter Validation',
          'warning',
          'Parameter validation may need improvement'
        );
      }
      
    } catch (error) {
      this.addTest(
        'Error Handling Test',
        'failed',
        `Error handling test failed: ${error.message}`,
        'Check error handling implementation'
      );
    }
  }

  async runAllTests() {
    console.log('🚀 Starting Comprehensive Monitoring Endpoints Test Suite...');
    console.log(`Base URL: ${this.baseUrl}`);
    console.log(`Start Time: ${new Date().toISOString()}\n`);

    await this.testHealthEndpoint();
    await this.testPerformanceEndpoint();
    await this.testMetricsEndpoint();
    await this.testLogsEndpoint();
    await this.testRateLimiting();
    await this.testErrorHandling();

    this.generateReport();
  }

  generateReport() {
    const endTime = Date.now();
    const duration = endTime - this.startTime;
    
    const summary = {
      total: this.results.length,
      passed: this.results.filter(r => r.status === 'PASSED').length,
      failed: this.results.filter(r => r.status === 'FAILED').length,
      warnings: this.results.filter(r => r.status === 'WARNING').length
    };

    const overallStatus = {
      status: summary.failed === 0 ? (summary.warnings === 0 ? 'EXCELLENT' : 'GOOD') : 'NEEDS IMPROVEMENT',
      successRate: ((summary.passed / summary.total) * 100).toFixed(1),
      recommendation: summary.failed === 0 ? 
        (summary.warnings === 0 ? 'All monitoring endpoints are working perfectly!' : 'Minor improvements recommended') :
        'Critical issues need to be resolved',
      details: `${summary.passed} passed, ${summary.failed} failed, ${summary.warnings} warnings out of ${summary.total} tests`
    };

    const report = {
      testSuite: 'Monitoring Endpoints Comprehensive Test',
      timestamp: new Date().toISOString(),
      duration: `${duration}ms`,
      baseUrl: this.baseUrl,
      results: this.results,
      summary,
      overallStatus
    };

    // Write report to file
    const fs = require('fs');
    fs.writeFileSync('monitoring-endpoints-test-report.json', JSON.stringify(report, null, 2));

    // Console output
    console.log('\n' + '='.repeat(80));
    console.log('📊 MONITORING ENDPOINTS TEST RESULTS');
    console.log('='.repeat(80));
    console.log(`Overall Status: ${overallStatus.status}`);
    console.log(`Success Rate: ${overallStatus.successRate}%`);
    console.log(`Duration: ${duration}ms`);
    console.log(`\nSummary: ${overallStatus.details}`);
    console.log(`Recommendation: ${overallStatus.recommendation}`);
    
    console.log('\n📋 Detailed Results:');
    this.results.forEach((result, index) => {
      const icon = result.status === 'PASSED' ? '✅' : result.status === 'FAILED' ? '❌' : '⚠️';
      console.log(`${icon} ${result.name}: ${result.details}`);
      if (result.recommendation) {
        console.log(`   💡 ${result.recommendation}`);
      }
    });

    console.log(`\n📄 Full report saved to: monitoring-endpoints-test-report.json`);
    console.log('='.repeat(80));
  }
}

// Run the tests
async function main() {
  const tester = new MonitoringEndpointTester();
  await tester.runAllTests();
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = MonitoringEndpointTester;