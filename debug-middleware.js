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

async function debugMiddleware() {
  console.log('🔍 Debugging Middleware Execution');
  console.log('=================================');
  
  const endpoints = [
    'http://localhost:3000/api/monitoring/health',
    'http://localhost:3000/api/auth/session',
    'http://localhost:3000/api/test-endpoint-that-does-not-exist'
  ];
  
  for (const endpoint of endpoints) {
    console.log(`\n📡 Testing: ${endpoint}`);
    
    try {
      const response = await makeRequest(endpoint);
      console.log(`Status: ${response.status}`);
      console.log('Headers:');
      
      // Check for rate limiting headers
      const rateLimitHeaders = {};
      Object.keys(response.headers).forEach(key => {
        if (key.toLowerCase().includes('ratelimit') || 
            key.toLowerCase().includes('rate-limit') ||
            key.toLowerCase() === 'retry-after') {
          rateLimitHeaders[key] = response.headers[key];
        }
      });
      
      if (Object.keys(rateLimitHeaders).length > 0) {
        console.log('Rate Limit Headers:', rateLimitHeaders);
      } else {
        console.log('❌ No rate limit headers found');
      }
      
      // Check for custom middleware headers
      const middlewareHeaders = {};
      Object.keys(response.headers).forEach(key => {
        if (key.toLowerCase().startsWith('x-')) {
          middlewareHeaders[key] = response.headers[key];
        }
      });
      
      if (Object.keys(middlewareHeaders).length > 0) {
        console.log('Middleware Headers:', middlewareHeaders);
      } else {
        console.log('❌ No custom middleware headers found');
      }
      
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
    }
  }
  
  console.log('\n🔍 Testing Multiple Rapid Requests to Same Endpoint');
  console.log('===================================================');
  
  const testUrl = 'http://localhost:3000/api/monitoring/health';
  console.log(`Sending 5 rapid requests to: ${testUrl}`);
  
  for (let i = 1; i <= 5; i++) {
    try {
      const start = Date.now();
      const response = await makeRequest(testUrl);
      const duration = Date.now() - start;
      
      console.log(`Request ${i}: ${response.status} (${duration}ms)`);
      
      // Check for rate limiting headers on each request
      const hasRateLimitHeaders = Object.keys(response.headers).some(key => 
        key.toLowerCase().includes('ratelimit') || 
        key.toLowerCase().includes('rate-limit')
      );
      
      if (hasRateLimitHeaders) {
        console.log(`  ✅ Rate limit headers present`);
      } else {
        console.log(`  ❌ No rate limit headers`);
      }
      
    } catch (error) {
      console.log(`Request ${i}: Error - ${error.message}`);
    }
  }
}

debugMiddleware().catch(console.error);