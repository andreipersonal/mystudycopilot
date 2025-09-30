const https = require('https');
const http = require('http');

async function testMiddlewareExecution() {
  console.log('🧪 Testing middleware execution...');
  
  try {
    // Test a simple API endpoint using native http module
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/monitoring/health',
      method: 'GET',
      headers: {
        'User-Agent': 'middleware-execution-test',
        'X-Test-Header': 'middleware-test'
      }
    };
    
    const response = await new Promise((resolve, reject) => {
      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: data
          });
        });
      });
      
      req.on('error', reject);
      req.end();
    });
    
    console.log('📊 Response Status:', response.status);
    console.log('📋 Response Headers:');
    
    // Check for middleware-specific headers
    const headers = response.headers;
    Object.keys(headers).forEach(key => {
      console.log(`  ${key}: ${headers[key]}`);
    });
    
    let data;
    try {
      data = JSON.parse(response.body);
    } catch (e) {
      data = response.body;
    }
    console.log('📄 Response Body:', JSON.stringify(data, null, 2));
    
    // Check if we have rate limit headers (which would indicate middleware is working)
    const hasRateLimitHeaders = Object.keys(headers).some(key => 
      key.toLowerCase().includes('ratelimit') || key.toLowerCase().includes('rate-limit')
    );
    
    console.log('🔍 Has Rate Limit Headers:', hasRateLimitHeaders);
    
    return {
      success: response.status === 200,
      hasRateLimitHeaders,
      headers
    };
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    return { success: false, error: error.message };
  }
}

// Run the test
testMiddlewareExecution().then(result => {
  console.log('\n📋 Test Summary:');
  console.log('Success:', result.success);
  console.log('Has Rate Limit Headers:', result.hasRateLimitHeaders);
  
  if (!result.hasRateLimitHeaders) {
    console.log('\n⚠️  Middleware may not be executing - no rate limit headers found');
  }
});