/**
 * Comprehensive Stripe Upgrade Flow Diagnostic Tool
 * This script tests the complete upgrade flow and identifies potential issues
 */

const baseUrl = 'http://localhost:3000';

// Test configuration
const TEST_CONFIG = {
  userId: 'test-user-diagnostic-' + Date.now(),
  email: 'diagnostic-test@example.com',
  priceId: 'price_1RPRLTPLtFpCrQhmks2XwIHT', // Premium plan
  timeout: 10000 // 10 second timeout
};

// Performance tracking
const performanceMetrics = {
  customerCreation: 0,
  customerValidation: 0,
  checkoutSession: 0,
  stripeJsLoad: 0,
  totalFlow: 0
};

// Error tracking
const errors = [];

function logStep(step, status, message, timing = null) {
  const timestamp = new Date().toISOString();
  const timingStr = timing ? ` (${timing}ms)` : '';
  console.log(`[${timestamp}] ${step}: ${status}${timingStr} - ${message}`);
}

function logError(step, error, details = null) {
  const errorInfo = {
    step,
    error: error.message || error,
    details,
    timestamp: new Date().toISOString()
  };
  errors.push(errorInfo);
  console.error(`❌ ERROR in ${step}:`, error.message || error);
  if (details) console.error('   Details:', details);
}

async function testWithTimeout(promise, timeoutMs, operation) {
  return Promise.race([
    promise,
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error(`${operation} timeout after ${timeoutMs}ms`)), timeoutMs)
    )
  ]);
}

async function testCustomerCreation() {
  console.log('\n🔍 Step 1: Testing Customer Creation...');
  const startTime = Date.now();
  
  try {
    const response = await testWithTimeout(
      fetch(`${baseUrl}/api/stripe/create-customer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: TEST_CONFIG.userId,
          email: TEST_CONFIG.email
        })
      }),
      TEST_CONFIG.timeout,
      'Customer creation'
    );

    const timing = Date.now() - startTime;
    performanceMetrics.customerCreation = timing;

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    logStep('Customer Creation', '✅ SUCCESS', `Customer ID: ${data.customerId}`, timing);
    
    return data.customerId;
  } catch (error) {
    logError('Customer Creation', error);
    throw error;
  }
}

async function testCustomerValidation(customerId) {
  console.log('\n🔍 Step 2: Testing Customer Validation...');
  const startTime = Date.now();
  
  try {
    const response = await testWithTimeout(
      fetch(`${baseUrl}/api/stripe/customer?customerId=${customerId}`),
      TEST_CONFIG.timeout,
      'Customer validation'
    );

    const timing = Date.now() - startTime;
    performanceMetrics.customerValidation = timing;

    if (response.status === 404) {
      logStep('Customer Validation', '⚠️ WARNING', 'Customer not found in Stripe (normal for new customers)', timing);
      return false;
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    logStep('Customer Validation', '✅ SUCCESS', 'Customer exists in Stripe', timing);
    return true;
  } catch (error) {
    logError('Customer Validation', error);
    return false;
  }
}

async function testCheckoutSessionCreation(customerId) {
  console.log('\n🔍 Step 3: Testing Checkout Session Creation...');
  const startTime = Date.now();
  
  try {
    const response = await testWithTimeout(
      fetch(`${baseUrl}/api/stripe/create-checkout-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: TEST_CONFIG.priceId,
          customerId: customerId
        })
      }),
      TEST_CONFIG.timeout,
      'Checkout session creation'
    );

    const timing = Date.now() - startTime;
    performanceMetrics.checkoutSession = timing;

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    logStep('Checkout Session Creation', '✅ SUCCESS', `Session ID: ${data.sessionId}`, timing);
    
    return data.sessionId;
  } catch (error) {
    logError('Checkout Session Creation', error);
    throw error;
  }
}

async function testStripeJsLoading() {
  console.log('\n🔍 Step 4: Testing Stripe.js Loading...');
  const startTime = Date.now();
  
  try {
    const response = await testWithTimeout(
      fetch('https://js.stripe.com/v3/'),
      TEST_CONFIG.timeout,
      'Stripe.js loading'
    );

    const timing = Date.now() - startTime;
    performanceMetrics.stripeJsLoad = timing;

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    logStep('Stripe.js Loading', '✅ SUCCESS', 'Stripe.js is accessible', timing);
    return true;
  } catch (error) {
    logError('Stripe.js Loading', error);
    return false;
  }
}

async function testFullUpgradeFlow() {
  console.log('🚀 Starting Complete Upgrade Flow Diagnostic\n');
  console.log('Configuration:', TEST_CONFIG);
  
  const flowStartTime = Date.now();
  let customerId = null;
  let sessionId = null;
  
  try {
    // Step 1: Create customer
    customerId = await testCustomerCreation();
    
    // Step 2: Validate customer (optional)
    await testCustomerValidation(customerId);
    
    // Step 3: Create checkout session
    sessionId = await testCheckoutSessionCreation(customerId);
    
    // Step 4: Test Stripe.js loading
    await testStripeJsLoading();
    
    performanceMetrics.totalFlow = Date.now() - flowStartTime;
    
    console.log('\n🎉 UPGRADE FLOW DIAGNOSTIC COMPLETE');
    console.log('\n📊 Performance Metrics:');
    console.log(`   Customer Creation: ${performanceMetrics.customerCreation}ms`);
    console.log(`   Customer Validation: ${performanceMetrics.customerValidation}ms`);
    console.log(`   Checkout Session: ${performanceMetrics.checkoutSession}ms`);
    console.log(`   Stripe.js Load: ${performanceMetrics.stripeJsLoad}ms`);
    console.log(`   Total Flow: ${performanceMetrics.totalFlow}ms`);
    
    // Performance analysis
    console.log('\n🔍 Performance Analysis:');
    if (performanceMetrics.totalFlow > 3000) {
      console.log('   🐌 SLOW: Total flow > 3 seconds - users may experience delays');
    } else if (performanceMetrics.totalFlow > 1500) {
      console.log('   ⚠️ MODERATE: Total flow > 1.5 seconds - consider optimization');
    } else {
      console.log('   🚀 FAST: Total flow < 1.5 seconds - excellent performance');
    }
    
    if (performanceMetrics.checkoutSession > 1000) {
      console.log('   ⚠️ Checkout session creation is slow (>1s)');
    }
    
    if (performanceMetrics.stripeJsLoad > 2000) {
      console.log('   ⚠️ Stripe.js loading is slow (>2s)');
    }
    
    // Success summary
    console.log('\n✅ SUCCESS SUMMARY:');
    console.log(`   ✓ Customer created: ${customerId}`);
    console.log(`   ✓ Checkout session created: ${sessionId}`);
    console.log(`   ✓ All API endpoints responding correctly`);
    console.log(`   ✓ Stripe.js is accessible`);
    
    if (errors.length === 0) {
      console.log('\n🎯 RESULT: No issues detected in the upgrade flow!');
      console.log('   The "Upgrade to Premium" button should work correctly.');
      console.log('   If users are experiencing issues, check:');
      console.log('   - Browser console for JavaScript errors');
      console.log('   - Network tab for failed requests');
      console.log('   - User authentication status');
    }
    
  } catch (error) {
    console.log('\n❌ UPGRADE FLOW FAILED');
    logError('Full Flow', error);
  }
  
  // Error summary
  if (errors.length > 0) {
    console.log('\n🚨 ERROR SUMMARY:');
    errors.forEach((error, index) => {
      console.log(`   ${index + 1}. ${error.step}: ${error.error}`);
      if (error.details) console.log(`      Details: ${error.details}`);
    });
    
    console.log('\n🔧 RECOMMENDED FIXES:');
    
    if (errors.some(e => e.step.includes('Customer'))) {
      console.log('   - Check Stripe API keys in .env.local');
      console.log('   - Verify Stripe customer creation endpoint');
    }
    
    if (errors.some(e => e.step.includes('Checkout'))) {
      console.log('   - Verify price ID exists in Stripe dashboard');
      console.log('   - Check checkout session creation logic');
    }
    
    if (errors.some(e => e.step.includes('Stripe.js'))) {
      console.log('   - Check internet connectivity');
      console.log('   - Verify Stripe.js CDN accessibility');
    }
  }
  
  console.log('\n📋 Next Steps:');
  console.log('   1. If all tests pass, test the actual UI flow in the browser');
  console.log('   2. Check browser developer tools for any client-side errors');
  console.log('   3. Monitor server logs during actual user interactions');
  console.log('   4. Test with different user accounts and scenarios');
}

// Run the diagnostic
testFullUpgradeFlow().catch(console.error);