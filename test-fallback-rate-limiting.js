const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const TEST_ENDPOINT = '/api/flashcards'; // API endpoint that should have rate limiting

async function testFallbackRateLimiting() {
  console.log('🧪 Testing Fallback Rate Limiting Functionality');
  console.log('===============================================');
  console.log(`Target: ${BASE_URL}${TEST_ENDPOINT}`);
  console.log('Testing existing in-memory rate limiting');
  console.log('');

  const results = [];
  const startTime = Date.now();

  try {
    // Send 25 requests rapidly to test rate limiting
    console.log('📡 Sending 25 rapid requests to API endpoint...');
    
    for (let i = 1; i <= 25; i++) {
      try {
        const response = await axios.get(`${BASE_URL}${TEST_ENDPOINT}`, {
          timeout: 5000,
          headers: {
            'User-Agent': 'Rate-Limit-Test-Client',
            'Content-Type': 'application/json'
          }
        });
        
        results.push({
          request: i,
          status: response.status,
          success: true,
          timestamp: Date.now() - startTime
        });
        
        console.log(`✅ Request ${i}: ${response.status} (${Date.now() - startTime}ms)`);
        
      } catch (error) {
        const status = error.response?.status || 'ERROR';
        const success = false;
        
        results.push({
          request: i,
          status,
          success,
          timestamp: Date.now() - startTime,
          error: error.message
        });
        
        if (status === 429) {
          console.log(`🚫 Request ${i}: ${status} - Rate limited (${Date.now() - startTime}ms)`);
        } else {
          console.log(`❌ Request ${i}: ${status} - ${error.message} (${Date.now() - startTime}ms)`);
        }
      }
      
      // Very small delay between requests
      await new Promise(resolve => setTimeout(resolve, 50));
    }

    // Analyze results
    console.log('\n📊 Test Results Analysis');
    console.log('========================');
    
    const successfulRequests = results.filter(r => r.success && r.status !== 429);
    const rateLimitedRequests = results.filter(r => r.status === 429);
    const errorRequests = results.filter(r => !r.success && r.status !== 429);
    
    console.log(`✅ Successful requests: ${successfulRequests.length}`);
    console.log(`🚫 Rate limited requests: ${rateLimitedRequests.length}`);
    console.log(`❌ Error requests: ${errorRequests.length}`);
    console.log(`⏱️  Total test duration: ${Date.now() - startTime}ms`);
    
    // Validate rate limiting behavior
    console.log('\n🔍 Rate Limiting Validation');
    console.log('===========================');
    
    if (rateLimitedRequests.length > 0) {
      console.log('✅ Rate limiting is ACTIVE - requests were blocked with 429 status');
      console.log(`   First rate limit occurred at request ${rateLimitedRequests[0].request}`);
    } else {
      console.log('⚠️  Rate limiting may not be working - no 429 responses received');
    }
    
    // Check if we're hitting the expected rate limit threshold
    const expectedLimit = 20; // API endpoints typically have 20 requests per minute
    if (successfulRequests.length <= expectedLimit) {
      console.log(`✅ Rate limit threshold appears correct (≤${expectedLimit} successful requests)`);
    } else {
      console.log(`⚠️  More than ${expectedLimit} requests succeeded (${successfulRequests.length}) - check rate limit configuration`);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testFallbackRateLimiting().catch(console.error);