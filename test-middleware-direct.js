const http = require('http');

async function testMiddleware() {
  console.log('🧪 Testing middleware execution directly...\n');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/monitoring/health',
    method: 'GET',
    headers: {
      'User-Agent': 'middleware-direct-test',
      'X-Test-Header': 'middleware-test'
    }
  };

  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      console.log(`Status: ${res.statusCode}`);
      console.log('Headers:', JSON.stringify(res.headers, null, 2));
      
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        console.log('\nResponse body:', data);
        resolve({ status: res.statusCode, headers: res.headers, body: data });
      });
    });

    req.on('error', (err) => {
      console.error('Request error:', err);
      reject(err);
    });

    req.end();
  });
}

async function main() {
  try {
    await testMiddleware();
    console.log('\n✅ Test completed');
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

main();