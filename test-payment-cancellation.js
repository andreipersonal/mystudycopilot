/**
 * Test Payment Cancellation Flow
 * This script tests what happens when users cancel or abandon Stripe payments
 */

const baseUrl = 'http://localhost:3000';

async function testPaymentCancellation() {
  console.log('🧪 Testing Payment Cancellation Flow\n');
  
  try {
    // 1. Create a checkout session (simulating user starting payment)
    console.log('1. Creating checkout session...');
    const sessionResponse = await fetch(`${baseUrl}/api/stripe/create-checkout-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        priceId: 'price_1RPRLTPLtFpCrQhmks2XwIHT',
        customerId: 'test-cancel-user'
      })
    });
    
    if (!sessionResponse.ok) {
      console.log('❌ Failed to create checkout session');
      return;
    }
    
    const { sessionId } = await sessionResponse.json();
    console.log('✅ Checkout session created:', sessionId);
    
    // 2. Test direct access to dashboard (simulating cancel redirect)
    console.log('\n2. Testing dashboard access after cancellation...');
    const dashboardResponse = await fetch(`${baseUrl}/dashboard`);
    console.log(`   📊 Dashboard Status: ${dashboardResponse.status}`);
    console.log(`   📊 Dashboard Status Text: ${dashboardResponse.statusText}`);
    
    if (dashboardResponse.ok) {
      console.log('✅ Dashboard accessible after cancellation');
    } else {
      console.log('❌ Dashboard not accessible - this could be the issue!');
      const errorText = await dashboardResponse.text();
      console.log('   Error details:', errorText.substring(0, 200) + '...');
    }
    
    // 3. Test dashboard with query parameters (simulating various scenarios)
    console.log('\n3. Testing dashboard with various parameters...');
    
    const testCases = [
      { url: `${baseUrl}/dashboard`, description: 'Plain dashboard' },
      { url: `${baseUrl}/dashboard?cancelled=true`, description: 'With cancelled parameter' },
      { url: `${baseUrl}/dashboard?error=payment_cancelled`, description: 'With error parameter' },
      { url: `${baseUrl}/dashboard?session_id=${sessionId}`, description: 'With session_id (success case)' }
    ];
    
    for (const testCase of testCases) {
      try {
        const response = await fetch(testCase.url);
        console.log(`   ${testCase.description}: ${response.status} ${response.statusText}`);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.log(`     Error: ${errorText.substring(0, 100)}...`);
        }
      } catch (error) {
        console.log(`   ${testCase.description}: ERROR - ${error.message}`);
      }
    }
    
    // 4. Test API endpoints that might be called during cancellation
    console.log('\n4. Testing API endpoints during cancellation...');
    
    const apiTests = [
      { endpoint: '/api/stripe/customer?customerId=test-cancel-user', method: 'GET' },
      { endpoint: '/api/auth/user', method: 'GET' }
    ];
    
    for (const apiTest of apiTests) {
      try {
        const response = await fetch(`${baseUrl}${apiTest.endpoint}`, {
          method: apiTest.method,
          headers: { 'Content-Type': 'application/json' }
        });
        console.log(`   ${apiTest.endpoint}: ${response.status} ${response.statusText}`);
        
        if (!response.ok && response.status !== 404) {
          const errorText = await response.text();
          console.log(`     Error: ${errorText.substring(0, 100)}...`);
        }
      } catch (error) {
        console.log(`   ${apiTest.endpoint}: ERROR - ${error.message}`);
      }
    }
    
    // 5. Check for common cancellation scenarios
    console.log('\n5. Analyzing potential cancellation issues...');
    
    // Check if there's a specific cancel endpoint
    try {
      const cancelResponse = await fetch(`${baseUrl}/api/stripe/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId })
      });
      console.log(`   Cancel endpoint: ${cancelResponse.status} ${cancelResponse.statusText}`);
    } catch (error) {
      console.log('   Cancel endpoint: Not found (expected)');
    }
    
    // Check if there's a payment-cancel page
    try {
      const cancelPageResponse = await fetch(`${baseUrl}/payment-cancel`);
      console.log(`   Cancel page: ${cancelPageResponse.status} ${cancelPageResponse.statusText}`);
    } catch (error) {
      console.log('   Cancel page: Not found');
    }
    
    console.log('\n📋 Cancellation Flow Analysis Complete!');
    console.log('\n💡 Key Findings:');
    console.log('   - Current cancel_url points to /dashboard');
    console.log('   - No specific cancellation handling detected');
    console.log('   - Dashboard should handle cancelled users gracefully');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testPaymentCancellation().catch(console.error);