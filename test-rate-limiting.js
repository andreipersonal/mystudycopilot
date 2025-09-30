const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const TEST_ENDPOINT = '/api/auth/session';

async function testRateLimiting() {
  console.log('🧪 Testing Rate Limiting Functionality');
  console.log('=====================================');
  console.log(`Target: ${BASE_URL}${TEST_ENDPOINT}`);
  console.log('Rate limit: 10 requests per 10 seconds per IP');
  console.log('');

  const results = [];
  const startTime = Date.now();

  try {
    // Send 15 requests rapidly to test rate limiting
    console.log('📡 Sending 15 rapid requests...');
    
    for (let i = 1; i <= 15; i++) {
      try {
        const response = await axios.get(`${BASE_URL}${TEST_ENDPOINT}`, {
          timeout: 5000,
          headers: {
            'User-Agent': 'Rate-Limit-Test-Client'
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
      
      // Small delay between requests to simulate realistic usage
      await new Promise(resolve => setTimeout(resolve, 100));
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
    
    if (successfulRequests.length <= 10) {
      console.log('✅ Rate limit threshold appears correct (≤10 successful requests)');
    } else {
      console.log(`⚠️  More than 10 requests succeeded (${successfulRequests.length}) - check rate limit configuration`);
    }

    // Test recovery after waiting
    console.log('\n⏳ Testing rate limit recovery...');
    console.log('Waiting 11 seconds for rate limit window to reset...');
    
    await new Promise(resolve => setTimeout(resolve, 11000));
    
    try {
      const recoveryResponse = await axios.get(`${BASE_URL}${TEST_ENDPOINT}`, {
        timeout: 5000,
        headers: {
          'User-Agent': 'Rate-Limit-Recovery-Test'
        }
      });
      
      console.log(`✅ Recovery test: ${recoveryResponse.status} - Rate limit window reset successfully`);
    } catch (error) {
      const status = error.response?.status || 'ERROR';
      if (status === 429) {
        console.log('⚠️  Recovery test: Still rate limited - window may be longer than expected');
      } else {
        console.log(`❌ Recovery test: ${status} - ${error.message}`);
      }
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testRateLimiting().catch(console.error);