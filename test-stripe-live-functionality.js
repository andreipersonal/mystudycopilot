/**
 * Live Stripe Functionality Test
 * Tests actual Stripe endpoints and real-time functionality
 */

const fs = require('fs');
const path = require('path');

class StripeLiveTester {
  constructor() {
    this.results = {
      timestamp: new Date().toISOString(),
      tests: [],
      summary: {
        total: 0,
        passed: 0,
        failed: 0,
        warnings: 0
      }
    };
    this.baseUrl = 'http://localhost:3000';
  }

  log(message, type = 'info') {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [${type.toUpperCase()}] ${message}`);
  }

  addTest(name, status, details = '', recommendation = '') {
    const test = {
      name,
      status,
      details,
      recommendation,
      timestamp: new Date().toISOString()
    };
    
    this.results.tests.push(test);
    this.results.summary.total++;
    this.results.summary[status]++;
    
    const statusIcon = {
      passed: '✅',
      failed: '❌',
      warning: '⚠️'
    }[status] || '❓';
    
    this.log(`${statusIcon} ${name}: ${details}`, status === 'failed' ? 'error' : 'info');
    if (recommendation) {
      this.log(`   💡 Recommendation: ${recommendation}`, 'info');
    }
  }

  async testServerRunning() {
    try {
      const response = await fetch(`${this.baseUrl}/api/health`, {
        method: 'GET',
        timeout: 5000
      });
      
      if (response.ok) {
        this.addTest(
          'Development Server',
          'passed',
          `Server running at ${this.baseUrl}`
        );
        return true;
      } else {
        this.addTest(
          'Development Server',
          'failed',
          `Server responded with status ${response.status}`,
          'Check if the development server is running properly'
        );
        return false;
      }
    } catch (error) {
      this.addTest(
        'Development Server',
        'failed',
        `Cannot connect to server: ${error.message}`,
        'Start the development server with "npm run dev"'
      );
      return false;
    }
  }

  async testStripeEndpoints() {
    const endpoints = [
      {
        path: '/api/stripe/create-checkout-session',
        method: 'POST',
        body: {
          priceId: 'price_1RPRLTPLtFpCrQhmks2XwIHT', // Premium plan
          customerId: null
        },
        expectedStatus: 200,
        description: 'Checkout Session Creation'
      },
      {
        path: '/api/stripe/create-portal-session',
        method: 'POST',
        body: {
          customerId: 'cus_test_customer' // Test customer ID
        },
        expectedStatus: [200, 400], // 400 is acceptable for test customer
        description: 'Billing Portal Session'
      },
      {
        path: '/api/stripe/webhook',
        method: 'POST',
        body: {
          type: 'customer.subscription.created',
          data: { object: { id: 'sub_test' } }
        },
        expectedStatus: [200, 400], // 400 is acceptable without proper signature
        description: 'Webhook Endpoint'
      }
    ];

    for (const endpoint of endpoints) {
      try {
        const response = await fetch(`${this.baseUrl}${endpoint.path}`, {
          method: endpoint.method,
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(endpoint.body)
        });

        const expectedStatuses = Array.isArray(endpoint.expectedStatus) 
          ? endpoint.expectedStatus 
          : [endpoint.expectedStatus];

        if (expectedStatuses.includes(response.status)) {
          const responseText = await response.text();
          let responseData;
          try {
            responseData = JSON.parse(responseText);
          } catch {
            responseData = responseText;
          }

          this.addTest(
            `API Endpoint: ${endpoint.description}`,
            'passed',
            `Status ${response.status} - ${endpoint.path} responding correctly`
          );
        } else {
          this.addTest(
            `API Endpoint: ${endpoint.description}`,
            'failed',
            `Unexpected status ${response.status} (expected ${endpoint.expectedStatus})`,
            'Check endpoint implementation and error handling'
          );
        }
      } catch (error) {
        this.addTest(
          `API Endpoint: ${endpoint.description}`,
          'failed',
          `Request failed: ${error.message}`,
          'Verify endpoint exists and server is running'
        );
      }
    }
  }

  async testStripeConfiguration() {
    try {
      // Read stripe configuration
      const stripeConfigPath = 'src/lib/stripe.ts';
      if (!fs.existsSync(stripeConfigPath)) {
        this.addTest(
          'Stripe Configuration',
          'failed',
          'Stripe configuration file not found',
          'Create src/lib/stripe.ts with proper configuration'
        );
        return false;
      }

      const stripeConfig = fs.readFileSync(stripeConfigPath, 'utf8');
      
      // Check for price IDs
      const priceIdMatches = stripeConfig.match(/price_[a-zA-Z0-9]+/g);
      if (priceIdMatches && priceIdMatches.length >= 2) {
        this.addTest(
          'Stripe Price IDs',
          'passed',
          `Found ${priceIdMatches.length} price IDs: ${priceIdMatches.join(', ')}`
        );
      } else {
        this.addTest(
          'Stripe Price IDs',
          'warning',
          'Limited price IDs found',
          'Ensure all subscription plans have valid Stripe price IDs'
        );
      }

      // Check environment variables
      const envPath = '.env.local';
      if (fs.existsSync(envPath)) {
        const envContent = fs.readFileSync(envPath, 'utf8');
        const hasPublishableKey = /NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY\s*=\s*pk_/.test(envContent);
        const hasSecretKey = /STRIPE_SECRET_KEY\s*=\s*sk_/.test(envContent);
        
        if (hasPublishableKey && hasSecretKey) {
          this.addTest(
            'Stripe API Keys',
            'passed',
            'Both publishable and secret keys are configured'
          );
        } else {
          this.addTest(
            'Stripe API Keys',
            'failed',
            `Missing keys - Publishable: ${hasPublishableKey}, Secret: ${hasSecretKey}`,
            'Configure both NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY and STRIPE_SECRET_KEY'
          );
        }
      }

      return true;
    } catch (error) {
      this.addTest(
        'Stripe Configuration',
        'failed',
        `Error reading configuration: ${error.message}`,
        'Check file permissions and syntax'
      );
      return false;
    }
  }

  async testSubscriptionComponents() {
    const components = [
      {
        path: 'src/contexts/AuthContext.tsx',
        patterns: ['updateSubscription', 'subscription_tier'],
        description: 'Auth Context Subscription Management'
      },
      {
        path: 'src/components/auth/SubscriptionManager.tsx',
        patterns: ['handleUpgrade', 'subscription'],
        description: 'Subscription Manager Component'
      },
      {
        path: 'src/app/profile/page.tsx',
        patterns: ['handleManageBilling', 'stripeData'],
        description: 'Profile Page Billing Integration'
      }
    ];

    for (const component of components) {
      try {
        if (!fs.existsSync(component.path)) {
          this.addTest(
            `Component: ${component.description}`,
            'failed',
            'Component file not found',
            `Create ${component.path}`
          );
          continue;
        }

        const content = fs.readFileSync(component.path, 'utf8');
        const foundPatterns = component.patterns.filter(pattern => 
          new RegExp(pattern, 'i').test(content)
        );

        if (foundPatterns.length === component.patterns.length) {
          this.addTest(
            `Component: ${component.description}`,
            'passed',
            `All required patterns found: ${foundPatterns.join(', ')}`
          );
        } else {
          const missingPatterns = component.patterns.filter(p => !foundPatterns.includes(p));
          this.addTest(
            `Component: ${component.description}`,
            'warning',
            `Missing patterns: ${missingPatterns.join(', ')}`,
            'Implement missing subscription functionality'
          );
        }
      } catch (error) {
        this.addTest(
          `Component: ${component.description}`,
          'failed',
          `Error reading component: ${error.message}`,
          'Check file permissions and syntax'
        );
      }
    }
  }

  async testDatabaseIntegration() {
    // Check for Supabase integration in AuthContext
    try {
      const authContextPath = 'src/contexts/AuthContext.tsx';
      if (!fs.existsSync(authContextPath)) {
        this.addTest(
          'Database Integration',
          'failed',
          'AuthContext not found',
          'Create AuthContext with Supabase integration'
        );
        return;
      }

      const authContent = fs.readFileSync(authContextPath, 'utf8');
      const hasSupabaseUpdate = /supabase.*update.*subscription_tier/.test(authContent);
      const hasProfilesTable = /profiles.*subscription_tier/.test(authContent);
      
      if (hasSupabaseUpdate && hasProfilesTable) {
        this.addTest(
          'Database Integration',
          'passed',
          'Supabase subscription updates are properly configured'
        );
      } else {
        this.addTest(
          'Database Integration',
          'warning',
          'Database update logic may be incomplete',
          'Ensure subscription updates are properly saved to database'
        );
      }
    } catch (error) {
      this.addTest(
        'Database Integration',
        'failed',
        `Error checking database integration: ${error.message}`,
        'Review database integration implementation'
      );
    }
  }

  generateOverallStatus() {
    const { total, passed, failed, warnings } = this.results.summary;
    const successRate = total > 0 ? (passed / total) * 100 : 0;
    
    let status, recommendation;
    
    if (failed === 0 && warnings <= 2) {
      status = 'EXCELLENT';
      recommendation = 'Stripe integration is fully functional and production-ready';
    } else if (failed <= 2 && successRate >= 75) {
      status = 'GOOD';
      recommendation = 'Stripe integration is mostly functional with minor issues';
    } else if (failed <= 4 && successRate >= 50) {
      status = 'NEEDS IMPROVEMENT';
      recommendation = 'Several functionality issues need to be resolved';
    } else {
      status = 'CRITICAL ISSUES';
      recommendation = 'Major functionality problems require immediate attention';
    }
    
    return {
      status,
      successRate: successRate.toFixed(1),
      recommendation,
      details: `${passed} passed, ${failed} failed, ${warnings} warnings out of ${total} tests`
    };
  }

  async runAllTests() {
    this.log('Starting live Stripe functionality test...', 'info');
    
    // Test server availability
    const serverRunning = await this.testServerRunning();
    
    // Test Stripe configuration
    await this.testStripeConfiguration();
    
    // Test subscription components
    await this.testSubscriptionComponents();
    
    // Test database integration
    await this.testDatabaseIntegration();
    
    // Test Stripe endpoints (only if server is running)
    if (serverRunning) {
      await this.testStripeEndpoints();
    } else {
      this.addTest(
        'Stripe Endpoints',
        'failed',
        'Skipped due to server not running',
        'Start the development server to test endpoints'
      );
    }
    
    // Generate final report
    const overallStatus = this.generateOverallStatus();
    this.results.overallStatus = overallStatus;
    
    this.log('\n' + '='.repeat(80), 'info');
    this.log('STRIPE LIVE FUNCTIONALITY TEST COMPLETE', 'info');
    this.log('='.repeat(80), 'info');
    this.log(`Overall Status: ${overallStatus.status}`, 'info');
    this.log(`Success Rate: ${overallStatus.successRate}%`, 'info');
    this.log(`Results: ${overallStatus.details}`, 'info');
    this.log(`Recommendation: ${overallStatus.recommendation}`, 'info');
    this.log('='.repeat(80) + '\n', 'info');
    
    // Save detailed report
    const reportPath = 'stripe-live-functionality-report.json';
    fs.writeFileSync(reportPath, JSON.stringify(this.results, null, 2));
    this.log(`Detailed report saved to: ${reportPath}`, 'info');
    
    return this.results;
  }
}

// Run the tests
if (require.main === module) {
  const tester = new StripeLiveTester();
  tester.runAllTests().catch(console.error);
}

module.exports = StripeLiveTester;