#!/usr/bin/env node

/**
 * Stripe Customer Portal Setup and Verification Script
 * 
 * This script helps verify that the Stripe Customer Portal is properly configured
 * and tests the integration with our application.
 * 
 * Prerequisites:
 * 1. Stripe Customer Portal must be manually configured in Dashboard first
 * 2. Development server must be running (npm run dev)
 * 3. Environment variables must be set in .env.local
 */

const https = require('https');
const http = require('http');

// Configuration
const BASE_URL = 'http://localhost:3001';
const STRIPE_DASHBOARD_URL = 'https://dashboard.stripe.com/test/settings/billing/portal';

// Test data
const TEST_CUSTOMER_DATA = {
  userId: 'test-user-123',
  email: 'test@example.com'
};

// ANSI color codes for console output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m'
};

function log(message, color = 'white') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const jsonBody = body ? JSON.parse(body) : {};
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: jsonBody
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: body
          });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function testServerConnection() {
  log('\n🔍 Testing server connection...', 'cyan');
  
  try {
    const response = await makeRequest({
      hostname: 'localhost',
      port: 3001,
      path: '/api/health',
      method: 'GET'
    });

    if (response.statusCode === 200 || response.statusCode === 404) {
      log('✅ Server is running', 'green');
      return true;
    } else {
      log(`❌ Server responded with status ${response.statusCode}`, 'red');
      return false;
    }
  } catch (error) {
    log(`❌ Server connection failed: ${error.message}`, 'red');
    log('💡 Make sure to run "npm run dev" first', 'yellow');
    return false;
  }
}

async function createTestCustomer() {
  log('\n👤 Creating test customer...', 'cyan');
  
  try {
    const response = await makeRequest({
      hostname: 'localhost',
      port: 3001,
      path: '/api/stripe/create-customer',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    }, TEST_CUSTOMER_DATA);

    if (response.statusCode === 200) {
      log(`✅ Customer created/found: ${response.body.customerId}`, 'green');
      return response.body.customerId;
    } else {
      log(`❌ Customer creation failed: ${response.body.error || 'Unknown error'}`, 'red');
      return null;
    }
  } catch (error) {
    log(`❌ Customer creation error: ${error.message}`, 'red');
    return null;
  }
}

async function testPortalSession(customerId) {
  log('\n🏪 Testing customer portal session creation...', 'cyan');
  
  try {
    const response = await makeRequest({
      hostname: 'localhost',
      port: 3001,
      path: '/api/stripe/create-portal-session',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    }, { customerId });

    if (response.statusCode === 200) {
      log('✅ Portal session created successfully!', 'green');
      log(`🔗 Portal URL: ${response.body.url}`, 'blue');
      return true;
    } else if (response.statusCode === 503) {
      log('❌ Portal not configured in Stripe Dashboard', 'red');
      log(`📋 Error: ${response.body.error}`, 'yellow');
      return false;
    } else {
      log(`❌ Portal session failed: ${response.body.error || 'Unknown error'}`, 'red');
      return false;
    }
  } catch (error) {
    log(`❌ Portal session error: ${error.message}`, 'red');
    return false;
  }
}

async function testCheckoutSessions() {
  log('\n💳 Testing checkout session creation...', 'cyan');
  
  const plans = [
    { name: 'Premium', priceId: 'price_1RPRLTPLtFpCrQhmks2XwIHT' },
    { name: 'Ultimate', priceId: 'price_1RPRJtPLtFpCrQhmJxXxVBAj' }
  ];

  let allPassed = true;

  for (const plan of plans) {
    try {
      const response = await makeRequest({
        hostname: 'localhost',
        port: 3001,
        path: '/api/stripe/create-checkout-session',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      }, {
        priceId: plan.priceId,
        customerId: 'cus_test123'
      });

      if (response.statusCode === 200) {
        log(`✅ ${plan.name} checkout session created`, 'green');
      } else {
        log(`❌ ${plan.name} checkout session failed: ${response.body.error || 'Unknown error'}`, 'red');
        allPassed = false;
      }
    } catch (error) {
      log(`❌ ${plan.name} checkout error: ${error.message}`, 'red');
      allPassed = false;
    }
  }

  return allPassed;
}

function printSetupInstructions() {
  log('\n📋 STRIPE CUSTOMER PORTAL SETUP INSTRUCTIONS', 'magenta');
  log('=' .repeat(50), 'magenta');
  
  log('\n1. Open Stripe Dashboard (Test Mode):', 'cyan');
  log(`   ${STRIPE_DASHBOARD_URL}`, 'blue');
  
  log('\n2. Click "Activate link" in the "Ways to get started" section', 'cyan');
  
  log('\n3. Configure the following settings:', 'cyan');
  log('   ✓ Business information (name, support details)', 'white');
  log('   ✓ Features to enable:', 'white');
  log('     - Update payment methods', 'white');
  log('     - Update billing information', 'white');
  log('     - View invoices', 'white');
  log('     - Cancel subscriptions', 'white');
  log('     - Update subscriptions', 'white');
  
  log('\n4. Set up Product Catalog:', 'cyan');
  log('   Add these products/prices for subscription management:', 'white');
  log('   ✓ Premium Plan: price_1RPRLTPLtFpCrQhmks2XwIHT', 'white');
  log('   ✓ Ultimate Plan: price_1RPRJtPLtFpCrQhmJxXxVBAj', 'white');
  
  log('\n5. Save the configuration', 'cyan');
  
  log('\n6. Run this script again to verify the setup', 'cyan');
  log('   node setup-stripe-portal.js', 'blue');
}

function printSummary(results) {
  log('\n📊 SETUP VERIFICATION SUMMARY', 'magenta');
  log('=' .repeat(30), 'magenta');
  
  const { serverRunning, customerCreated, portalWorking, checkoutWorking } = results;
  
  log(`Server Connection: ${serverRunning ? '✅ PASS' : '❌ FAIL'}`, serverRunning ? 'green' : 'red');
  log(`Customer Creation: ${customerCreated ? '✅ PASS' : '❌ FAIL'}`, customerCreated ? 'green' : 'red');
  log(`Portal Sessions: ${portalWorking ? '✅ PASS' : '❌ FAIL'}`, portalWorking ? 'green' : 'red');
  log(`Checkout Sessions: ${checkoutWorking ? '✅ PASS' : '❌ FAIL'}`, checkoutWorking ? 'green' : 'red');
  
  const allPassed = serverRunning && customerCreated && portalWorking && checkoutWorking;
  
  log(`\nOverall Status: ${allPassed ? '✅ ALL SYSTEMS GO!' : '❌ SETUP INCOMPLETE'}`, allPassed ? 'green' : 'red');
  
  if (!allPassed) {
    log('\n💡 Next Steps:', 'yellow');
    if (!serverRunning) {
      log('   - Start the development server: npm run dev', 'white');
    }
    if (!portalWorking) {
      log('   - Configure Stripe Customer Portal in Dashboard', 'white');
      log(`   - Visit: ${STRIPE_DASHBOARD_URL}`, 'blue');
    }
  }
}

async function main() {
  log('🚀 Stripe Customer Portal Setup Verification', 'magenta');
  log('=' .repeat(45), 'magenta');
  
  const results = {
    serverRunning: false,
    customerCreated: false,
    portalWorking: false,
    checkoutWorking: false
  };
  
  // Test server connection
  results.serverRunning = await testServerConnection();
  if (!results.serverRunning) {
    printSummary(results);
    return;
  }
  
  // Create test customer
  const customerId = await createTestCustomer();
  results.customerCreated = !!customerId;
  
  if (!customerId) {
    printSummary(results);
    return;
  }
  
  // Test portal session
  results.portalWorking = await testPortalSession(customerId);
  
  // Test checkout sessions
  results.checkoutWorking = await testCheckoutSessions();
  
  // Print results
  printSummary(results);
  
  // If portal is not working, show setup instructions
  if (!results.portalWorking) {
    printSetupInstructions();
  }
  
  if (results.portalWorking) {
    log('\n🎉 Stripe integration is fully functional!', 'green');
    log('You can now test the complete payment flow in your application.', 'white');
  }
}

// Run the script
main().catch(error => {
  log(`\n💥 Script error: ${error.message}`, 'red');
  process.exit(1);
});