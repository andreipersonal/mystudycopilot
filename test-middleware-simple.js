const http = require('http');

// Simple test to check if middleware is running
async function testMiddleware() {
  console.log('Testing middleware execution...');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/monitoring/health',
    method: 'GET',
    headers: {
      'User-Agent': 'middleware-test'
    }
  };

  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      
      console.log(`Status: ${res.statusCode}`);
      console.log('Headers:', res.headers);
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        console.log('Response:', data);
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: data
        });
      });
    });

    req.on('error', (err) => {
      console.error('Request error:', err);
      reject(err);
    });

    req.end();
  });
}

// Run the test
testMiddleware()
  .then(result => {
    console.log('\nTest completed successfully');
    console.log('Looking for middleware headers...');
    
    // Check for any custom headers that might indicate middleware execution
    const headers = result.headers;
    const middlewareHeaders = Object.keys(headers).filter(key => 
      key.toLowerCase().includes('rate') || 
      key.toLowerCase().includes('limit') ||
      key.toLowerCase().includes('security') ||
      key.toLowerCase().includes('x-')
    );
    
    if (middlewareHeaders.length > 0) {
      console.log('Found potential middleware headers:', middlewareHeaders);
    } else {
      console.log('No middleware-specific headers found');
    }
  })
  .catch(err => {
    console.error('Test failed:', err);
    process.exit(1);
  });