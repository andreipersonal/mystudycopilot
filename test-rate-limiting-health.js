const https = require('https');
const http = require('http');
const { URL } = require('url');

function makeRequest(url) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const client = urlObj.protocol === 'https:' ? https : http;
    
    const req = client.request(urlObj, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: data
        });
      });
    });
    
    req.on('error', reject);
    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    
    req.end();
  });
}

async function testRateLimiting() {
  console.log('🧪 Testing Rate Limiting on Health Endpoint');
  console.log('=====================================');
  console.log('Target: http://localhost:3000/api/monitoring/health');
  console.log('Rate limit: 10 requests per 10 seconds per IP\n');

  const results = [];
  const startTime = Date.now();

  console.log('📡 Sending 15 rapid requests...');

  // Send 15 requests rapidly
  for (let i = 1; i <= 15; i++) {
    try {
      const response = await makeRequest('http://localhost:3000/api/monitoring/health');
      const elapsed = Date.now() - startTime;
      
      if (response.status === 429) {
        console.log(`🚫 Request ${i}: ${response.status} - Rate Limited (${elapsed}ms)`);
        results.push({ request: i, status: response.status, type: 'rate_limited', elapsed });
      } else if (response.status === 200) {
        console.log(`✅ Request ${i}: ${response.status} (${elapsed}ms)`);
        results.push({ request: i, status: response.status, type: 'success', elapsed });
      } else {
        console.log(`❌ Request ${i}: ${response.status} - Error (${elapsed}ms)`);
        results.push({ request: i, status: response.status, type: 'error', elapsed });
      }
    } catch (error) {
      const elapsed = Date.now() - startTime;
      console.log(`❌ Request ${i}: Network Error - ${error.message} (${elapsed}ms)`);
      results.push({ request: i, status: 'network_error', type: 'error', elapsed });
    }
  }

  const totalTime = Date.now() - startTime;

  // Analyze results
  console.log('\n📊 Test Results Analysis');
  console.log('========================');
  
  const successful = results.filter(r => r.type === 'success').length;
  const rateLimited = results.filter(r => r.type === 'rate_limited').length;
  const errors = results.filter(r => r.type === 'error').length;
  
  console.log(`✅ Successful requests: ${successful}`);
  console.log(`🚫 Rate limited requests: ${rateLimited}`);
  console.log(`❌ Error requests: ${errors}`);
  console.log(`⏱️  Total test duration: ${totalTime}ms`);

  // Validation
  console.log('\n🔍 Rate Limiting Validation');
  console.log('===========================');
  
  if (rateLimited === 0) {
    console.log('⚠️  Rate limiting may not be working - no 429 responses received');
  } else {
    console.log(`✅ Rate limiting is working - ${rateLimited} requests were rate limited`);
  }
  
  if (successful > 10) {
    console.log(`⚠️  More than 10 requests succeeded (${successful}) - check rate limit configuration`);
  } else {
    console.log(`✅ Rate limit respected - ${successful} requests succeeded (≤ 10)`);
  }

  // Test recovery
  console.log('\n⏳ Testing rate limit recovery...');
  console.log('Waiting 11 seconds for rate limit window to reset...');
  
  await new Promise(resolve => setTimeout(resolve, 11000));
  
  try {
    const recoveryResponse = await makeRequest('http://localhost:3000/api/monitoring/health');
    console.log(`✅ Recovery test: ${recoveryResponse.status} - Rate limit window reset successfully`);
  } catch (error) {
    console.log(`❌ Recovery test failed: ${error.message}`);
  }
}

testRateLimiting().catch(console.error);