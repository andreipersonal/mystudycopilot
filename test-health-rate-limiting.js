// Use built-in fetch in Node.js 18+ or import it
const fetch = globalThis.fetch || require('node-fetch');

async function testRateLimiting() {
  const baseUrl = 'http://localhost:3000';
  const endpoint = '/api/monitoring/health';
  const url = `${baseUrl}${endpoint}`;
  
  console.log(`Testing rate limiting on ${endpoint}`);
  console.log(`Expected: 10 requests per 10 seconds per IP should be allowed`);
  console.log(`Sending 15 rapid requests...\n`);
  
  const results = {
    successful: 0,
    rateLimited: 0,
    errors: 0,
    responses: []
  };
  
  const startTime = Date.now();
  
  // Send 15 rapid requests
  const promises = [];
  for (let i = 1; i <= 15; i++) {
    promises.push(
      fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'Rate-Limit-Test-Client',
          'X-Test-Request': `${i}`
        }
      })
      .then(async response => {
        const responseTime = Date.now() - startTime;
        const result = {
          requestNumber: i,
          status: response.status,
          statusText: response.statusText,
          responseTime,
          headers: {
            'x-ratelimit-limit': response.headers.get('x-ratelimit-limit'),
            'x-ratelimit-remaining': response.headers.get('x-ratelimit-remaining'),
            'x-ratelimit-reset': response.headers.get('x-ratelimit-reset'),
            'retry-after': response.headers.get('retry-after')
          }
        };
        
        // Try to get response body for additional info
        try {
          const body = await response.text();
          if (body && body.length < 500) {
            result.body = body;
          }
        } catch (e) {
          // Ignore body parsing errors
        }
        
        return result;
      })
      .catch(error => ({
        requestNumber: i,
        status: 'ERROR',
        error: error.message,
        responseTime: Date.now() - startTime
      }))
    );
  }
  
  // Wait for all requests to complete
  const responses = await Promise.all(promises);
  
  // Analyze results
  responses.forEach(response => {
    results.responses.push(response);
    
    if (response.status === 'ERROR') {
      results.errors++;
      console.log(`Request ${response.requestNumber}: ERROR - ${response.error}`);
    } else if (response.status === 429) {
      results.rateLimited++;
      console.log(`Request ${response.requestNumber}: RATE LIMITED (429) - ${response.statusText}`);
      if (response.headers['retry-after']) {
        console.log(`  Retry-After: ${response.headers['retry-after']} seconds`);
      }
    } else if (response.status >= 200 && response.status < 300) {
      results.successful++;
      console.log(`Request ${response.requestNumber}: SUCCESS (${response.status}) - ${response.responseTime}ms`);
    } else {
      results.errors++;
      console.log(`Request ${response.requestNumber}: ERROR (${response.status}) - ${response.statusText}`);
    }
    
    // Log rate limit headers if present
    if (response.headers && (response.headers['x-ratelimit-limit'] || response.headers['x-ratelimit-remaining'])) {
      console.log(`  Rate Limit Info: ${response.headers['x-ratelimit-remaining']}/${response.headers['x-ratelimit-limit']} remaining`);
    }
  });
  
  const totalTime = Date.now() - startTime;
  
  console.log('\n=== RATE LIMITING TEST RESULTS ===');
  console.log(`Total requests: 15`);
  console.log(`Successful requests: ${results.successful}`);
  console.log(`Rate limited requests (429): ${results.rateLimited}`);
  console.log(`Error requests: ${results.errors}`);
  console.log(`Total time: ${totalTime}ms`);
  console.log(`Average response time: ${Math.round(totalTime / 15)}ms`);
  
  // Analysis
  console.log('\n=== ANALYSIS ===');
  if (results.rateLimited > 0) {
    console.log('✅ Rate limiting is WORKING - Some requests were blocked with 429 status');
  } else if (results.successful > 10) {
    console.log('❌ Rate limiting is NOT WORKING - More than 10 requests succeeded');
    console.log('   Expected: Maximum 10 successful requests per 10 seconds');
    console.log('   Actual: All requests succeeded without rate limiting');
  } else {
    console.log('⚠️  Inconclusive - Need to check if rate limiting is working correctly');
  }
  
  // Test recovery after rate limit window
  if (results.rateLimited > 0) {
    console.log('\n=== TESTING RECOVERY AFTER RATE LIMIT WINDOW ===');
    console.log('Waiting 12 seconds for rate limit window to reset...');
    
    await new Promise(resolve => setTimeout(resolve, 12000));
    
    console.log('Testing recovery with a single request...');
    try {
      const recoveryResponse = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'Rate-Limit-Recovery-Test',
          'X-Test-Request': 'recovery'
        }
      });
      
      if (recoveryResponse.status === 200) {
        console.log('✅ Recovery successful - Rate limit window has reset');
      } else {
        console.log(`❌ Recovery failed - Status: ${recoveryResponse.status}`);
      }
    } catch (error) {
      console.log(`❌ Recovery test error: ${error.message}`);
    }
  }
}

// Run the test
testRateLimiting().catch(console.error);