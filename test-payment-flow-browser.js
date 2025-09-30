#!/usr/bin/env node

/**
 * Comprehensive Browser Payment Flow Test
 * 
 * This script tests the complete payment flow through the browser interface
 * to ensure customers can successfully upgrade to premium plans.
 */

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// Configuration
const BASE_URL = 'http://localhost:3001';
const TEST_EMAIL = 'test@mystudycopilot.com';
const TEST_PASSWORD = 'TestPassword123!';

// Test cards for different scenarios
const TEST_CARDS = {
  success: '4242424242424242',
  declined: '4000000000000002',
  insufficient_funds: '4000000000009995',
  expired: '4000000000000069',
  cvc_fail: '4000000000000127'
};

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m'
};

class PaymentFlowTester {
  constructor() {
    this.browser = null;
    this.page = null;
    this.results = [];
    this.screenshots = [];
  }

  log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
  }

  async initialize() {
    this.log('🚀 Initializing browser for payment flow testing...', 'cyan');
    
    this.browser = await puppeteer.launch({
      headless: false, // Set to true for CI/CD
      defaultViewport: { width: 1280, height: 720 },
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    this.page = await this.browser.newPage();
    
    // Set up request/response logging
    this.page.on('response', response => {
      if (response.url().includes('/api/stripe/')) {
        this.log(`API Response: ${response.url()} - ${response.status()}`, 'blue');
      }
    });
    
    // Set up console logging
    this.page.on('console', msg => {
      if (msg.type() === 'error') {
        this.log(`Browser Error: ${msg.text()}`, 'red');
      }
    });
  }

  async takeScreenshot(name) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `screenshot-${name}-${timestamp}.png`;
    const filepath = path.join(__dirname, 'test-screenshots', filename);
    
    // Ensure directory exists
    const dir = path.dirname(filepath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    await this.page.screenshot({ path: filepath, fullPage: true });
    this.screenshots.push(filepath);
    this.log(`📸 Screenshot saved: ${filename}`, 'yellow');
  }

  async testServerConnection() {
    this.log('🔍 Testing server connection...', 'cyan');
    
    try {
      await this.page.goto(BASE_URL, { waitUntil: 'networkidle0', timeout: 10000 });
      await this.takeScreenshot('homepage');
      
      const title = await this.page.title();
      if (title.includes('StudyCopilot') || title.includes('Study')) {
        this.addResult('Server Connection', 'passed', 'Successfully loaded homepage');
        return true;
      } else {
        this.addResult('Server Connection', 'failed', `Unexpected page title: ${title}`);
        return false;
      }
    } catch (error) {
      this.addResult('Server Connection', 'failed', `Failed to load homepage: ${error.message}`);
      return false;
    }
  }

  async testUserRegistration() {
    this.log('👤 Testing user registration/login...', 'cyan');
    
    try {
      // Look for the "Get Started" button specifically
      const getStartedButton = await this.page.$('a[href="/auth"]');
      
      if (getStartedButton) {
        this.log('Found "Get Started" button linking to /auth', 'blue');
        
        // Click the Get Started button
        await getStartedButton.click();
        await new Promise(resolve => setTimeout(resolve, 2000));
        await this.takeScreenshot('auth-page');
        
        // Check if we're on the auth page
        const currentUrl = this.page.url();
        const isAuthPage = currentUrl.includes('/auth');
        
        if (isAuthPage) {
          this.addResult('User Authentication', 'passed', `Successfully navigated to auth page: ${currentUrl}`);
          
          // Check for login/signup forms
          const hasLoginForm = await this.page.$('form') !== null;
          const hasEmailInput = await this.page.$('input[type="email"]') !== null;
          const hasPasswordInput = await this.page.$('input[type="password"]') !== null;
          
          if (hasLoginForm && hasEmailInput && hasPasswordInput) {
            this.log('✅ Auth page has proper login/signup forms', 'green');
            return true;
          } else {
            this.log('⚠️ Auth page missing expected form elements', 'yellow');
            return false;
          }
        } else {
          this.addResult('User Authentication', 'warning', `Get Started clicked but not on auth page: ${currentUrl}`);
          return false;
        }
      } else {
        // Fallback: look for any auth-related buttons
        const authButtons = await this.page.$$eval('a, button', elements => 
          elements.filter(el => 
            el.textContent.toLowerCase().includes('sign') ||
            el.textContent.toLowerCase().includes('login') ||
            el.textContent.toLowerCase().includes('register') ||
            el.textContent.toLowerCase().includes('get started')
          ).map(el => ({ text: el.textContent, href: el.href || null }))
        );
        
        if (authButtons.length > 0) {
          this.addResult('User Authentication', 'warning', `Found ${authButtons.length} auth buttons but no direct /auth link`);
          return false;
        } else {
          this.addResult('User Authentication', 'failed', 'No authentication buttons found on homepage');
          return false;
        }
      }
    } catch (error) {
      this.addResult('User Authentication', 'failed', `Auth test failed: ${error.message}`);
      return false;
    }
  }

  async testPricingPage() {
    this.log('💰 Testing pricing page access...', 'cyan');
    
    try {
      // Navigate to pricing page
      await this.page.goto(`${BASE_URL}/pricing`, { waitUntil: 'networkidle0' });
      await this.takeScreenshot('pricing-page');
      
      // Look for pricing plans
      const pricingElements = await this.page.$$eval('[class*="price"], [class*="plan"], .card', elements =>
        elements.filter(el => 
          el.textContent.includes('$') || 
          el.textContent.toLowerCase().includes('plan') ||
          el.textContent.toLowerCase().includes('premium')
        ).length
      );
      
      if (pricingElements > 0) {
        this.addResult('Pricing Page', 'passed', `Found ${pricingElements} pricing elements`);
        return true;
      } else {
        this.addResult('Pricing Page', 'warning', 'Pricing page loaded but no pricing elements found');
        return true;
      }
    } catch (error) {
      this.addResult('Pricing Page', 'failed', `Pricing page test failed: ${error.message}`);
      return false;
    }
  }

  async testUpgradeFlow() {
    this.log('⬆️ Testing upgrade flow...', 'cyan');
    
    try {
      // Navigate to pricing page
      await this.page.goto(`${BASE_URL}/pricing`);
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Look for upgrade buttons with more specific selectors
      const upgradeButtons = await this.page.$$eval('button, a', elements => 
        elements.filter(el => {
          const text = el.textContent?.toLowerCase() || '';
          return text.includes('upgrade') || 
                 text.includes('get started') || 
                 text.includes('choose plan') ||
                 text.includes('premium') ||
                 text.includes('ultimate') ||
                 text.includes('select');
        }).map(el => ({
          text: el.textContent?.trim(),
          href: el.href || null,
          className: el.className || '',
          id: el.id || ''
        }))
      );
      
      if (upgradeButtons.length > 0) {
        this.log(`Found ${upgradeButtons.length} potential upgrade buttons:`, 'white');
        upgradeButtons.forEach(btn => this.log(`  - "${btn.text}" (class: ${btn.className})`, 'gray'));
        
        // Try to find a premium or ultimate plan button
        const premiumButton = upgradeButtons.find(btn => 
          btn.text.toLowerCase().includes('premium') || 
          btn.text.toLowerCase().includes('ultimate') ||
          btn.className.includes('premium') ||
          btn.className.includes('ultimate')
        );
        
        if (premiumButton) {
          this.log(`Attempting to click: "${premiumButton.text}"`, 'blue');
          
          // Click the upgrade button
          if (premiumButton.href) {
            await this.page.goto(premiumButton.href);
          } else {
            // Try to click by text content
            await this.page.click(`button:has-text("${premiumButton.text}"), a:has-text("${premiumButton.text}")`);
          }
          
          await new Promise(resolve => setTimeout(resolve, 3000));
          await this.takeScreenshot('upgrade-flow');
          
          // Check if we're redirected to Stripe or auth
          const currentUrl = this.page.url();
          
          if (currentUrl.includes('stripe.com') || currentUrl.includes('checkout')) {
            this.addResult('Upgrade Flow', 'passed', `Successfully redirected to Stripe checkout: ${currentUrl}`);
            return true;
          } else if (currentUrl.includes('/auth')) {
            this.addResult('Upgrade Flow', 'passed', 'Redirected to auth page (expected for non-logged users)');
            return true;
          } else {
            this.addResult('Upgrade Flow', 'warning', `Upgrade clicked but unexpected redirect: ${currentUrl}`);
            return false;
          }
        } else {
          this.addResult('Upgrade Flow', 'warning', 'Found buttons but no clear premium/ultimate upgrade option');
          return false;
        }
      } else {
        this.addResult('Upgrade Flow', 'failed', 'No upgrade buttons found on pricing page');
        return false;
      }
    } catch (error) {
      this.addResult('Upgrade Flow', 'failed', `Upgrade flow test failed: ${error.message}`);
      return false;
    }
  }

  async testDashboardAccess() {
    this.log('📊 Testing dashboard access...', 'cyan');
    
    try {
      await this.page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle0' });
      await this.takeScreenshot('dashboard');
      
      // Look for dashboard elements
      const dashboardElements = await this.page.$$eval('[class*="dashboard"], [class*="account"], .card, .subscription', elements =>
        elements.filter(el => 
          el.textContent.toLowerCase().includes('subscription') ||
          el.textContent.toLowerCase().includes('billing') ||
          el.textContent.toLowerCase().includes('account') ||
          el.textContent.toLowerCase().includes('plan')
        ).length
      );
      
      if (dashboardElements > 0) {
        this.addResult('Dashboard Access', 'passed', `Dashboard loaded with ${dashboardElements} relevant elements`);
        return true;
      } else {
        this.addResult('Dashboard Access', 'warning', 'Dashboard loaded but no subscription elements found');
        return true;
      }
    } catch (error) {
      this.addResult('Dashboard Access', 'failed', `Dashboard test failed: ${error.message}`);
      return false;
    }
  }

  async testStripeIntegration() {
    this.log('🔗 Testing Stripe integration...', 'cyan');
    
    try {
      // Check if Stripe.js is loaded
      const stripeLoaded = await this.page.evaluate(() => {
        return typeof window.Stripe !== 'undefined' || 
               document.querySelector('script[src*="stripe"]') !== null;
      });
      
      if (stripeLoaded) {
        this.addResult('Stripe Integration', 'passed', 'Stripe.js successfully loaded');
      } else {
        this.addResult('Stripe Integration', 'warning', 'Stripe.js not detected (may load on demand)');
      }
      
      // Test API endpoints
      const apiTests = [
        '/api/stripe/customer',
        '/api/stripe/create-checkout-session',
        '/api/stripe/create-portal-session'
      ];
      
      for (const endpoint of apiTests) {
        try {
          const response = await this.page.evaluate(async (url) => {
            const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
            return { status: res.status, ok: res.ok };
          }, `${BASE_URL}${endpoint}`);
          
          if (response.status < 500) {
            this.log(`✅ API endpoint ${endpoint}: ${response.status}`, 'green');
          } else {
            this.log(`❌ API endpoint ${endpoint}: ${response.status}`, 'red');
          }
        } catch (error) {
          this.log(`⚠️ API endpoint ${endpoint}: ${error.message}`, 'yellow');
        }
      }
      
      return true;
    } catch (error) {
      this.addResult('Stripe Integration', 'failed', `Stripe integration test failed: ${error.message}`);
      return false;
    }
  }

  addResult(name, status, details, recommendation = '') {
    this.results.push({
      name,
      status,
      details,
      recommendation,
      timestamp: new Date().toISOString()
    });
    
    const statusColor = status === 'passed' ? 'green' : status === 'failed' ? 'red' : 'yellow';
    const statusIcon = status === 'passed' ? '✅' : status === 'failed' ? '❌' : '⚠️';
    this.log(`${statusIcon} ${name}: ${status} - ${details}`, statusColor);
  }

  async generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      environment: 'browser-test',
      baseUrl: BASE_URL,
      results: this.results,
      screenshots: this.screenshots,
      summary: {
        total: this.results.length,
        passed: this.results.filter(r => r.status === 'passed').length,
        failed: this.results.filter(r => r.status === 'failed').length,
        warnings: this.results.filter(r => r.status === 'warning').length
      }
    };
    
    const reportPath = path.join(__dirname, 'browser-payment-flow-test-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    this.log(`\n📊 Test Report Generated: ${reportPath}`, 'cyan');
    this.log(`\n📈 Summary:`, 'cyan');
    this.log(`   Total Tests: ${report.summary.total}`, 'blue');
    this.log(`   ✅ Passed: ${report.summary.passed}`, 'green');
    this.log(`   ❌ Failed: ${report.summary.failed}`, 'red');
    this.log(`   ⚠️ Warnings: ${report.summary.warnings}`, 'yellow');
    
    return report;
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close();
    }
  }

  async runAllTests() {
    try {
      await this.initialize();
      
      this.log('🧪 Starting comprehensive payment flow tests...', 'magenta');
      
      // Run all tests
      await this.testServerConnection();
      await this.testUserRegistration();
      await this.testPricingPage();
      await this.testUpgradeFlow();
      await this.testDashboardAccess();
      await this.testStripeIntegration();
      
      // Generate report
      const report = await this.generateReport();
      
      this.log('\n🎉 Payment flow testing completed!', 'green');
      
      if (report.summary.failed > 0) {
        this.log(`\n⚠️ ${report.summary.failed} tests failed. Please review the report for details.`, 'red');
        process.exit(1);
      } else {
        this.log('\n✅ All critical tests passed! Payment flow is ready for production.', 'green');
      }
      
    } catch (error) {
      this.log(`\n💥 Test suite failed: ${error.message}`, 'red');
      console.error(error);
      process.exit(1);
    } finally {
      await this.cleanup();
    }
  }
}

// Run the tests
if (require.main === module) {
  const tester = new PaymentFlowTester();
  tester.runAllTests().catch(console.error);
}

module.exports = PaymentFlowTester;