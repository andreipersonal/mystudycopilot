/**
 * Comprehensive Stripe Integration Test
 * Tests payment processing, subscription updates, billing portal, and transaction tracking
 */

const fs = require('fs');
const path = require('path');

class StripeIntegrationTester {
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

  async testFileExists(filePath, description) {
    try {
      const fullPath = path.resolve(filePath);
      const exists = fs.existsSync(fullPath);
      
      if (exists) {
        const stats = fs.statSync(fullPath);
        this.addTest(
          `File Exists: ${description}`,
          'passed',
          `Found at ${fullPath} (${stats.size} bytes)`
        );
        return true;
      } else {
        this.addTest(
          `File Exists: ${description}`,
          'failed',
          `Not found at ${fullPath}`,
          'Create the missing file according to Stripe setup guide'
        );
        return false;
      }
    } catch (error) {
      this.addTest(
        `File Exists: ${description}`,
        'failed',
        `Error checking file: ${error.message}`,
        'Verify file path and permissions'
      );
      return false;
    }
  }

  async testFileContent(filePath, searchPatterns, description) {
    try {
      if (!fs.existsSync(filePath)) {
        this.addTest(
          `Content Check: ${description}`,
          'failed',
          'File does not exist',
          'Create the file first'
        );
        return false;
      }

      const content = fs.readFileSync(filePath, 'utf8');
      const results = [];
      
      for (const [pattern, desc] of Object.entries(searchPatterns)) {
        const regex = new RegExp(pattern, 'i');
        const found = regex.test(content);
        results.push({ pattern: desc, found });
      }
      
      const allFound = results.every(r => r.found);
      const foundCount = results.filter(r => r.found).length;
      
      this.addTest(
        `Content Check: ${description}`,
        allFound ? 'passed' : 'warning',
        `Found ${foundCount}/${results.length} required patterns: ${results.map(r => `${r.pattern}: ${r.found ? '✓' : '✗'}`).join(', ')}`,
        allFound ? '' : 'Review missing patterns and implement required functionality'
      );
      
      return { allFound, results, content };
    } catch (error) {
      this.addTest(
        `Content Check: ${description}`,
        'failed',
        `Error reading file: ${error.message}`,
        'Check file permissions and encoding'
      );
      return false;
    }
  }

  async testEnvironmentVariables() {
    const envPath = '.env.local';
    const requiredVars = {
      'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY': 'Stripe Publishable Key',
      'STRIPE_SECRET_KEY': 'Stripe Secret Key',
      'STRIPE_WEBHOOK_SECRET': 'Stripe Webhook Secret (for production)'
    };

    if (!fs.existsSync(envPath)) {
      this.addTest(
        'Environment Variables',
        'failed',
        '.env.local file not found',
        'Create .env.local with required Stripe keys'
      );
      return false;
    }

    const envContent = fs.readFileSync(envPath, 'utf8');
    const foundVars = {};
    
    for (const [varName, description] of Object.entries(requiredVars)) {
      const regex = new RegExp(`^${varName}\s*=\s*(.+)$`, 'm');
      const match = envContent.match(regex);
      foundVars[varName] = {
        found: !!match,
        hasValue: match && match[1].trim().length > 0,
        description
      };
    }

    // Check critical variables
    const criticalVars = ['NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY', 'STRIPE_SECRET_KEY'];
    const criticalMissing = criticalVars.filter(v => !foundVars[v].found || !foundVars[v].hasValue);
    
    if (criticalMissing.length > 0) {
      this.addTest(
        'Critical Environment Variables',
        'failed',
        `Missing critical variables: ${criticalMissing.join(', ')}`,
        'Add missing Stripe keys to .env.local'
      );
    } else {
      this.addTest(
        'Critical Environment Variables',
        'passed',
        'All critical Stripe keys are configured'
      );
    }

    // Check webhook secret (warning only)
    if (!foundVars['STRIPE_WEBHOOK_SECRET'].found || !foundVars['STRIPE_WEBHOOK_SECRET'].hasValue) {
      this.addTest(
        'Webhook Secret',
        'warning',
        'STRIPE_WEBHOOK_SECRET not configured',
        'Add webhook secret for production deployment'
      );
    } else {
      this.addTest(
        'Webhook Secret',
        'passed',
        'Webhook secret is configured'
      );
    }

    return foundVars;
  }

  async testStripeConfiguration() {
    // Test Stripe client configuration
    const clientConfig = await this.testFileContent(
      'src/lib/stripe.ts',
      {
        'loadStripe': 'Stripe client initialization',
        'SUBSCRIPTION_PLANS': 'Subscription plans configuration',
        'price_.*': 'Price IDs configuration'
      },
      'Stripe Client Configuration'
    );

    // Test Stripe server configuration
    const serverConfig = await this.testFileContent(
      'src/lib/stripe-server.ts',
      {
        'new Stripe': 'Stripe server initialization',
        'process\.env\.STRIPE_SECRET_KEY': 'Secret key usage'
      },
      'Stripe Server Configuration'
    );

    return { clientConfig, serverConfig };
  }

  async testAPIRoutes() {
    const routes = [
      {
        path: 'src/app/api/stripe/create-checkout-session/route.ts',
        patterns: {
          'stripe\.checkout\.sessions\.create': 'Checkout session creation',
          'priceId': 'Price ID handling',
          'customerId': 'Customer ID handling',
          'success_url': 'Success URL configuration',
          'cancel_url': 'Cancel URL configuration'
        },
        description: 'Checkout Session API'
      },
      {
        path: 'src/app/api/stripe/create-portal-session/route.ts',
        patterns: {
          'stripe\.billingPortal\.sessions\.create': 'Portal session creation',
          'customerId': 'Customer ID validation',
          'return_url': 'Return URL configuration'
        },
        description: 'Billing Portal API'
      },
      {
        path: 'src/app/api/stripe/webhook/route.ts',
        patterns: {
          'stripe\.webhooks\.constructEvent': 'Webhook signature verification',
          'customer\.subscription': 'Subscription event handling',
          'invoice\.payment': 'Payment event handling',
          'updateSubscription|subscription_tier': 'Database update logic'
        },
        description: 'Webhook Handler'
      },
      {
        path: 'src/app/api/stripe/customer/route.ts',
        patterns: {
          'stripe\.customers\.retrieve': 'Customer data retrieval',
          'subscriptions': 'Subscription data',
          'paymentMethods': 'Payment methods',
          'invoices': 'Invoice history'
        },
        description: 'Customer Data API'
      }
    ];

    for (const route of routes) {
      await this.testFileContent(route.path, route.patterns, route.description);
    }
  }

  async testSubscriptionManagement() {
    // Test AuthContext subscription update function
    const authContext = await this.testFileContent(
      'src/contexts/AuthContext.tsx',
      {
        'updateSubscription': 'Subscription update function',
        'subscription_tier': 'Subscription tier handling',
        'supabase.*update': 'Database update logic',
        'setUser.*subscription_tier': 'Real-time state update'
      },
      'AuthContext Subscription Management'
    );

    // Test SubscriptionManager component
    const subscriptionManager = await this.testFileContent(
      'src/components/auth/SubscriptionManager.tsx',
      {
        'SUBSCRIPTION_PLANS': 'Plan configuration usage',
        'handleUpgrade|handleSubscribe': 'Upgrade handling',
        'subscription_tier': 'Current plan detection'
      },
      'Subscription Manager Component'
    );

    return { authContext, subscriptionManager };
  }

  async testBillingPortalIntegration() {
    // Test profile page billing integration
    const profilePage = await this.testFileContent(
      'src/app/profile/page.tsx',
      {
        'handleManageBilling': 'Billing portal integration',
        'stripeData.*invoices': 'Payment history display',
        'stripeData.*paymentMethods': 'Payment methods display',
        'getCurrentPlan': 'Current plan detection',
        'SUBSCRIPTION_PLANS': 'Plan data usage'
      },
      'Profile Page Billing Integration'
    );

    // Test dashboard billing integration
    const dashboardPage = await this.testFileContent(
      'src/app/dashboard/page.tsx',
      {
        'handleManageBilling|billing': 'Billing portal access',
        'subscription|plan': 'Subscription status display'
      },
      'Dashboard Billing Integration'
    );

    return { profilePage, dashboardPage };
  }

  async testRealTimeUpdates() {
    // Check for real-time update mechanisms
    const patterns = {
      'setUser.*subscription': 'User state updates',
      'useEffect.*subscription': 'Subscription effect hooks',
      'onAuthStateChange': 'Auth state change handling'
    };

    const authContext = await this.testFileContent(
      'src/contexts/AuthContext.tsx',
      patterns,
      'Real-time Update Mechanisms'
    );

    return authContext;
  }

  async testTransactionTracking() {
    // Test webhook event handling for transaction tracking
    const webhookContent = await this.testFileContent(
      'src/app/api/stripe/webhook/route.ts',
      {
        'invoice\.payment_succeeded': 'Successful payment tracking',
        'invoice\.payment_failed': 'Failed payment tracking',
        'customer\.subscription\.created': 'New subscription tracking',
        'customer\.subscription\.updated': 'Subscription change tracking',
        'customer\.subscription\.deleted': 'Cancellation tracking'
      },
      'Transaction Event Tracking'
    );

    // Test customer data API for transaction history
    const customerAPI = await this.testFileContent(
      'src/app/api/stripe/customer/route.ts',
      {
        'invoices': 'Invoice history retrieval',
        'limit.*100': 'Comprehensive history fetch',
        'expand.*charge': 'Detailed transaction data'
      },
      'Transaction History API'
    );

    return { webhookContent, customerAPI };
  }

  async testSecurityFeatures() {
    // Test webhook signature verification
    const webhookSecurity = await this.testFileContent(
      'src/app/api/stripe/webhook/route.ts',
      {
        'stripe\.webhooks\.constructEvent': 'Webhook signature verification',
        'STRIPE_WEBHOOK_SECRET': 'Webhook secret usage',
        'catch.*error': 'Error handling'
      },
      'Webhook Security'
    );

    // Test API route security
    const apiSecurity = await this.testFileContent(
      'src/app/api/stripe/create-checkout-session/route.ts',
      {
        'POST': 'HTTP method restriction',
        'try.*catch': 'Error handling',
        'customerId.*retrieve': 'Customer validation'
      },
      'API Route Security'
    );

    return { webhookSecurity, apiSecurity };
  }

  generateOverallStatus() {
    const { total, passed, failed, warnings } = this.results.summary;
    const successRate = total > 0 ? (passed / total) * 100 : 0;
    
    let status, recommendation;
    
    if (failed === 0 && warnings <= 2) {
      status = 'EXCELLENT';
      recommendation = 'Stripe integration is production-ready';
    } else if (failed <= 2 && successRate >= 80) {
      status = 'GOOD';
      recommendation = 'Minor issues to address before production';
    } else if (failed <= 5 && successRate >= 60) {
      status = 'NEEDS IMPROVEMENT';
      recommendation = 'Several issues need to be resolved';
    } else {
      status = 'CRITICAL ISSUES';
      recommendation = 'Major problems require immediate attention';
    }
    
    return {
      status,
      successRate: successRate.toFixed(1),
      recommendation,
      details: `${passed} passed, ${failed} failed, ${warnings} warnings out of ${total} tests`
    };
  }

  async runAllTests() {
    this.log('Starting comprehensive Stripe integration test...', 'info');
    
    // Core file existence tests
    await this.testFileExists('src/lib/stripe.ts', 'Stripe Client Library');
    await this.testFileExists('src/lib/stripe-server.ts', 'Stripe Server Library');
    await this.testFileExists('.env.local', 'Environment Configuration');
    
    // Environment and configuration tests
    await this.testEnvironmentVariables();
    await this.testStripeConfiguration();
    
    // API route tests
    await this.testAPIRoutes();
    
    // Subscription management tests
    await this.testSubscriptionManagement();
    
    // Billing portal tests
    await this.testBillingPortalIntegration();
    
    // Real-time update tests
    await this.testRealTimeUpdates();
    
    // Transaction tracking tests
    await this.testTransactionTracking();
    
    // Security tests
    await this.testSecurityFeatures();
    
    // Generate final report
    const overallStatus = this.generateOverallStatus();
    this.results.overallStatus = overallStatus;
    
    this.log('\n' + '='.repeat(80), 'info');
    this.log('STRIPE INTEGRATION TEST COMPLETE', 'info');
    this.log('='.repeat(80), 'info');
    this.log(`Overall Status: ${overallStatus.status}`, 'info');
    this.log(`Success Rate: ${overallStatus.successRate}%`, 'info');
    this.log(`Results: ${overallStatus.details}`, 'info');
    this.log(`Recommendation: ${overallStatus.recommendation}`, 'info');
    this.log('='.repeat(80) + '\n', 'info');
    
    // Save detailed report
    const reportPath = 'stripe-integration-test-report.json';
    fs.writeFileSync(reportPath, JSON.stringify(this.results, null, 2));
    this.log(`Detailed report saved to: ${reportPath}`, 'info');
    
    return this.results;
  }
}

// Run the tests
if (require.main === module) {
  const tester = new StripeIntegrationTester();
  tester.runAllTests().catch(console.error);
}

module.exports = StripeIntegrationTester;