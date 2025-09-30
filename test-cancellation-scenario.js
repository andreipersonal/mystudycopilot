const http = require('http');

class CancellationFlowTester {
  constructor() {
    this.baseUrl = 'http://localhost:3001';
    this.results = [];
  }

  async makeRequest(path, options = {}) {
    const url = new URL(path, this.baseUrl);
    
    const requestOptions = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: options.method || 'GET',
      headers: {
        'User-Agent': 'cancellation-flow-test',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        ...options.headers
      }
    };

    if (options.body) {
      requestOptions.headers['Content-Type'] = 'application/json';
      requestOptions.headers['Content-Length'] = Buffer.byteLength(options.body);
    }

    return new Promise((resolve, reject) => {
      const req = http.request(requestOptions, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: data,
            url: url.toString()
          });
        });
      });

      req.on('error', (err) => {
        reject(err);
      });

      if (options.body) {
        req.write(options.body);
      }

      req.end();
    });
  }

  logTest(name, status, details, recommendation = '') {
    const result = {
      test: name,
      status,
      details,
      recommendation,
      timestamp: new Date().toISOString()
    };
    this.results.push(result);
    
    const statusIcon = status === 'passed' ? '✅' : status === 'failed' ? '❌' : '⚠️';
    console.log(`${statusIcon} ${name}: ${details}`);
    if (recommendation) {
      console.log(`   💡 ${recommendation}`);
    }
  }

  async testDashboardAccess() {
    console.log('\n🏠 Testing Dashboard Access');
    console.log('============================');
    
    try {
      const response = await this.makeRequest('/dashboard');
      
      if (response.status === 200) {
        this.logTest(
          'Dashboard Base Access',
          'passed',
          `Dashboard accessible (${response.status})`
        );
      } else if (response.status === 503) {
        this.logTest(
          'Dashboard Base Access',
          'failed',
          `Service Unavailable error detected (${response.status})`,
          'This is the source of the reported issue'
        );
        return false;
      } else {
        this.logTest(
          'Dashboard Base Access',
          'warning',
          `Unexpected status: ${response.status}`
        );
      }
      
      return true;
    } catch (error) {
      this.logTest(
        'Dashboard Base Access',
        'failed',
        `Connection error: ${error.message}`,
        'Check if server is running'
      );
      return false;
    }
  }

  async testDashboardWithCancellationParams() {
    console.log('\n🚫 Testing Dashboard with Cancellation Parameters');
    console.log('==================================================');
    
    const testParams = [
      { name: 'Cancelled Parameter', params: '?cancelled=true' },
      { name: 'Error Parameter', params: '?error=payment_cancelled' },
      { name: 'Session ID with Cancelled', params: '?session_id=cs_test_cancelled&cancelled=true' },
      { name: 'Multiple Error Params', params: '?error=cancelled&status=failed&reason=user_cancelled' },
      { name: 'Stripe Cancel Params', params: '?payment_intent=pi_cancelled&payment_intent_client_secret=pi_cancelled_secret_cancelled' }
    ];

    for (const test of testParams) {
      try {
        const response = await this.makeRequest(`/dashboard${test.params}`);
        
        if (response.status === 503) {
          this.logTest(
            test.name,
            'failed',
            `Service Unavailable with params: ${test.params}`,
            'Found the cancellation scenario causing 503 error'
          );
          return { found: true, params: test.params };
        } else if (response.status === 200) {
          this.logTest(
            test.name,
            'passed',
            `Dashboard handles cancellation params correctly (${response.status})`
          );
        } else {
          this.logTest(
            test.name,
            'warning',
            `Unexpected status ${response.status} with params: ${test.params}`
          );
        }
      } catch (error) {
        this.logTest(
          test.name,
          'failed',
          `Error testing ${test.params}: ${error.message}`
        );
      }
    }
    
    return { found: false };
  }

  async testStripeCheckoutCancellation() {
    console.log('\n💳 Testing Stripe Checkout Cancellation Flow');
    console.log('==============================================');
    
    try {
      // First, create a checkout session
      const sessionResponse = await this.makeRequest('/api/stripe/create-checkout-session', {
        method: 'POST',
        body: JSON.stringify({
          priceId: 'price_1RPRLTPLtFpCrQhmks2XwIHT',
          customerId: 'cus_test_cancellation'
        }),
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (sessionResponse.status !== 200) {
        this.logTest(
          'Checkout Session Creation',
          'failed',
          `Failed to create session: ${sessionResponse.status}`,
          'Cannot test cancellation without valid session'
        );
        return;
      }

      let sessionData;
      try {
        sessionData = JSON.parse(sessionResponse.body);
      } catch (e) {
        this.logTest(
          'Checkout Session Parsing',
          'failed',
          'Failed to parse session response',
          'Check API response format'
        );
        return;
      }

      this.logTest(
        'Checkout Session Creation',
        'passed',
        `Session created: ${sessionData.sessionId}`
      );

      // Test the cancel URL from the session
      if (sessionData.url) {
        // Extract session ID from the URL
        const urlObj = new URL(sessionData.url);
        const sessionId = urlObj.pathname.split('/').pop();
        
        // Test direct cancellation URL
        const cancelUrl = `${this.baseUrl}/dashboard?session_id=${sessionId}&cancelled=true`;
        
        this.logTest(
          'Cancel URL Construction',
          'passed',
          `Cancel URL: ${cancelUrl}`
        );

        // Test the cancel URL
        const cancelResponse = await this.makeRequest(`/dashboard?session_id=${sessionId}&cancelled=true`);
        
        if (cancelResponse.status === 503) {
          this.logTest(
            'Cancel URL Access',
            'failed',
            'Service Unavailable when accessing cancel URL',
            'This is likely the source of the reported issue'
          );
          return { error: true, url: cancelUrl };
        } else {
          this.logTest(
            'Cancel URL Access',
            'passed',
            `Cancel URL accessible (${cancelResponse.status})`
          );
        }
      }

    } catch (error) {
      this.logTest(
        'Stripe Checkout Test',
        'failed',
        `Error during checkout test: ${error.message}`
      );
    }
  }

  async testAuthenticationFlow() {
    console.log('\n🔐 Testing Authentication During Cancellation');
    console.log('===============================================');
    
    try {
      // Test session endpoint
      const sessionResponse = await this.makeRequest('/api/auth/session');
      
      this.logTest(
        'Auth Session Check',
        sessionResponse.status === 200 ? 'passed' : 'warning',
        `Session endpoint status: ${sessionResponse.status}`
      );

      // Test dashboard with no auth
      const dashboardResponse = await this.makeRequest('/dashboard', {
        headers: {
          'Cookie': '' // No auth cookies
        }
      });

      if (dashboardResponse.status === 503) {
        this.logTest(
          'Unauthenticated Dashboard Access',
          'failed',
          'Service Unavailable for unauthenticated users',
          'Authentication might be causing the 503 error'
        );
        return { authIssue: true };
      } else {
        this.logTest(
          'Unauthenticated Dashboard Access',
          'passed',
          `Dashboard handles unauthenticated access (${dashboardResponse.status})`
        );
      }

    } catch (error) {
      this.logTest(
        'Authentication Flow Test',
        'failed',
        `Error testing auth: ${error.message}`
      );
    }
  }

  async runAllTests() {
    console.log('🧪 Starting Comprehensive Cancellation Flow Test');
    console.log('==================================================');
    console.log(`Testing against: ${this.baseUrl}`);
    console.log(`Timestamp: ${new Date().toISOString()}\n`);

    // Test basic dashboard access
    const dashboardWorking = await this.testDashboardAccess();
    
    if (!dashboardWorking) {
      console.log('\n❌ Basic dashboard access failed - stopping tests');
      return this.generateReport();
    }

    // Test dashboard with various cancellation parameters
    const cancellationResult = await this.testDashboardWithCancellationParams();
    
    // Test Stripe checkout cancellation flow
    await this.testStripeCheckoutCancellation();
    
    // Test authentication-related issues
    await this.testAuthenticationFlow();

    return this.generateReport();
  }

  generateReport() {
    console.log('\n📊 Test Summary Report');
    console.log('======================');
    
    const passed = this.results.filter(r => r.status === 'passed').length;
    const failed = this.results.filter(r => r.status === 'failed').length;
    const warnings = this.results.filter(r => r.status === 'warning').length;
    
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`⚠️  Warnings: ${warnings}`);
    console.log(`📝 Total Tests: ${this.results.length}`);

    if (failed > 0) {
      console.log('\n🚨 Failed Tests:');
      this.results
        .filter(r => r.status === 'failed')
        .forEach(r => {
          console.log(`   • ${r.test}: ${r.details}`);
          if (r.recommendation) {
            console.log(`     💡 ${r.recommendation}`);
          }
        });
    }

    console.log('\n📋 Recommendations:');
    if (failed === 0) {
      console.log('   ✅ No Service Unavailable errors detected in cancellation flow');
      console.log('   ✅ The reported issue may be intermittent or environment-specific');
    } else {
      console.log('   🔧 Service Unavailable errors found - implementation needed');
      console.log('   🔧 Focus on failed test scenarios for fixes');
    }

    return {
      summary: { passed, failed, warnings, total: this.results.length },
      results: this.results
    };
  }
}

// Run the tests
async function main() {
  const tester = new CancellationFlowTester();
  
  try {
    await tester.runAllTests();
  } catch (error) {
    console.error('❌ Test execution failed:', error);
    process.exit(1);
  }
}

main();