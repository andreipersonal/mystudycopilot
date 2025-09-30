const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

const BASE_URL = 'http://localhost:3000';
const TEST_ENDPOINT = '/api/upload';

async function testUploadRateLimiting() {
  console.log('🧪 Testing Upload Rate Limiting Functionality');
  console.log('=============================================');
  console.log(`Target: ${BASE_URL}${TEST_ENDPOINT}`);
  console.log('Testing upload endpoint rate limiting');
  console.log('');

  const results = [];
  const startTime = Date.now();

  try {
    // Send 15 requests rapidly to test rate limiting
    console.log('📡 Sending 15 rapid requests to upload endpoint...');
    
    for (let i = 1; i <= 15; i++) {
      try {
        // Create a simple form data for testing
        const formData = new FormData();
        formData.append('test', 'test-data');
        
        const response = await axios.post(`${BASE_URL}${TEST_ENDPOINT}`, formData, {
          timeout: 5000,
          headers: {
            'User-Agent': 'Rate-Limit-Test-Client',
            ...formData.getHeaders()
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
      
      // Small delay between requests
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
    
    // Show error breakdown
    if (errorRequests.length > 0) {
      const errorsByStatus = {};
      errorRequests.forEach(req => {
        errorsByStatus[req.status] = (errorsByStatus[req.status] || 0) + 1;
      });
      console.log('Error breakdown:', errorsByStatus);
    }
    
    // Validate rate limiting behavior
    console.log('\n🔍 Rate Limiting Validation');
    console.log('===========================');
    
    if (rateLimitedRequests.length > 0) {
      console.log('✅ Rate limiting is ACTIVE - requests were blocked with 429 status');
      console.log(`   First rate limit occurred at request ${rateLimitedRequests[0].request}`);
    } else {
      console.log('⚠️  Rate limiting may not be working - no 429 responses received');
    }
    
    // Check if we're hitting the expected rate limit threshold for uploads
    const expectedLimit = 5; // Upload endpoints typically have stricter limits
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
testUploadRateLimiting().catch(console.error);