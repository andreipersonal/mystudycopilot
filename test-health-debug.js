/**
 * Debug script to test the health endpoint and capture detailed error information
 */

// Use globalThis.fetch for Node.js 18+ or fallback to node-fetch
const fetch = globalThis.fetch || require('node-fetch');

async function debugHealthEndpoint() {
  console.log('🔍 Debug Health Endpoint Test');
  console.log('================================');
  
  const baseUrl = 'http://localhost:3000';
  const endpoint = '/api/monitoring/health';
  
  try {
    console.log(`Making request to: ${baseUrl}${endpoint}`);
    
    const response = await fetch(`${baseUrl}${endpoint}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Health-Debug-Test'
      }
    });
    
    console.log(`Response status: ${response.status} ${response.statusText}`);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));
    
    let responseText;
    try {
      responseText = await response.text();
      console.log('Raw response text:', responseText);
    } catch (textError) {
      console.log('Error reading response text:', textError.message);
      return;
    }
    
    // Try to parse as JSON
    let responseData;
    try {
      responseData = JSON.parse(responseText);
      console.log('Parsed JSON response:', JSON.stringify(responseData, null, 2));
    } catch (jsonError) {
      console.log('Response is not valid JSON:', jsonError.message);
      console.log('Response text length:', responseText.length);
      if (responseText.length < 1000) {
        console.log('Full response text:', responseText);
      } else {
        console.log('Response text (first 500 chars):', responseText.substring(0, 500));
      }
    }
    
    // Check if this is a Next.js error page
    if (responseText.includes('Application error') || responseText.includes('Internal Server Error')) {
      console.log('❌ This appears to be a Next.js application error page');
    }
    
  } catch (error) {
    console.log('❌ Request failed with error:', error.message);
    console.log('Error details:', {
      name: error.name,
      message: error.message,
      code: error.code,
      stack: error.stack?.split('\n').slice(0, 5).join('\n')
    });
  }
}

// Run the debug test
debugHealthEndpoint().catch(console.error);