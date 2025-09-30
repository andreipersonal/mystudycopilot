const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// Test the actual API endpoint with real document processing
async function testAPIIntegration() {
  console.log('=== API Integration Testing ===\n');
  
  try {
    // Create a simple test document with actual text
    const testImagePath = path.join('test-images', 'api-test-document.png');
    
    // Create a simple document image with text
    const svg = `
      <svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="white"/>
        <text x="50" y="100" font-family="Arial" font-size="24" fill="black">SAMPLE DOCUMENT</text>
        <text x="50" y="150" font-family="Arial" font-size="16" fill="black">This is a test document for OCR processing.</text>
        <text x="50" y="200" font-family="Arial" font-size="16" fill="black">It contains multiple lines of text.</text>
        <text x="50" y="250" font-family="Arial" font-size="16" fill="black">The OCR system should extract this content.</text>
        <text x="50" y="300" font-family="Arial" font-size="16" fill="black">Testing timeout optimization and reliability.</text>
        <text x="50" y="400" font-family="Arial" font-size="14" fill="black">Date: 2024-01-15</text>
        <text x="50" y="430" font-family="Arial" font-size="14" fill="black">Status: Active</text>
        <text x="50" y="460" font-family="Arial" font-size="14" fill="black">Reference: DOC-001</text>
      </svg>
    `;
    
    await sharp(Buffer.from(svg))
      .png()
      .toFile(testImagePath);
    
    console.log('✅ Test document created:', testImagePath);
    
    // Read the image file
    const imageBuffer = fs.readFileSync(testImagePath);
    const base64Image = imageBuffer.toString('base64');
    
    console.log('📄 Image size:', (imageBuffer.length / 1024).toFixed(2), 'KB');
    console.log('🔄 Starting API request...');
    
    const startTime = Date.now();
    
    // Create a Blob from the buffer
    const blob = new Blob([imageBuffer], { type: 'image/png' });
    
    // Create FormData with the blob
    const formData = new FormData();
    formData.append('file', blob, 'api-test-document.png');
    
    // Make request to the API endpoint
    const response = await fetch('http://localhost:3001/api/process-document', {
      method: 'POST',
      body: formData
    });
    
    const endTime = Date.now();
    const processingTime = (endTime - startTime) / 1000;
    
    console.log('⏱️  Processing time:', processingTime.toFixed(2), 'seconds');
    
    if (!response.ok) {
      const errorText = await response.text();
      console.log('❌ API Error:', response.status, errorText);
      return false;
    }
    
    const result = await response.json();
    
    console.log('\n=== API Response ===');
    console.log('Status:', response.status);
    console.log('Success:', result.success);
    
    if (result.success) {
      console.log('✅ OCR SUCCESS');
      console.log('Extracted text length:', result.text?.length || 0, 'characters');
      console.log('Confidence:', result.confidence || 'N/A');
      
      if (result.text && result.text.length > 0) {
        console.log('\n📝 Extracted Text Preview:');
        console.log('---');
        console.log(result.text.substring(0, 200) + (result.text.length > 200 ? '...' : ''));
        console.log('---');
        
        // Check if key phrases are detected
        const keyPhrases = ['SAMPLE DOCUMENT', 'test document', 'OCR processing', 'timeout optimization'];
        const detectedPhrases = keyPhrases.filter(phrase => 
          result.text.toLowerCase().includes(phrase.toLowerCase())
        );
        
        console.log('\n🎯 Key phrases detected:', detectedPhrases.length, '/', keyPhrases.length);
        detectedPhrases.forEach(phrase => console.log('  ✓', phrase));
        
        return detectedPhrases.length > 0;
      } else {
        console.log('⚠️  No text extracted');
        return false;
      }
    } else {
      console.log('❌ OCR FAILED:', result.error || 'Unknown error');
      return false;
    }
    
  } catch (error) {
    console.log('❌ Test failed with error:', error.message);
    return false;
  }
}

// Test different document sizes and complexities
async function testMultipleDocuments() {
  console.log('\n=== Multiple Document Size Testing ===\n');
  
  const testCases = [
    {
      name: 'Small Simple Document',
      width: 600,
      height: 400,
      fontSize: 18,
      lines: 3
    },
    {
      name: 'Medium Complex Document', 
      width: 1200,
      height: 1600,
      fontSize: 14,
      lines: 8
    },
    {
      name: 'Large Document',
      width: 2400,
      height: 3200,
      fontSize: 12,
      lines: 15
    }
  ];
  
  let successCount = 0;
  
  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];
    console.log(`\n=== Test ${i + 1}: ${testCase.name} ===`);
    
    try {
      // Create document with specified parameters
      const lines = [];
      for (let j = 0; j < testCase.lines; j++) {
        const y = 80 + (j * (testCase.fontSize + 8));
        lines.push(`<text x="50" y="${y}" font-family="Arial" font-size="${testCase.fontSize}" fill="black">Line ${j + 1}: This is sample text for OCR testing and timeout verification.</text>`);
      }
      
      const svg = `
        <svg width="${testCase.width}" height="${testCase.height}" xmlns="http://www.w3.org/2000/svg">
          <rect width="100%" height="100%" fill="white"/>
          <text x="50" y="40" font-family="Arial" font-size="${testCase.fontSize + 4}" fill="black" font-weight="bold">${testCase.name.toUpperCase()}</text>
          ${lines.join('\n          ')}
        </svg>
      `;
      
      const testImagePath = path.join('test-images', `test-${i + 1}.png`);
      await sharp(Buffer.from(svg)).png().toFile(testImagePath);
      
      const imageBuffer = fs.readFileSync(testImagePath);
      const base64Image = imageBuffer.toString('base64');
      
      console.log('📄 Size:', (imageBuffer.length / 1024).toFixed(2), 'KB');
      console.log('📐 Dimensions:', `${testCase.width}x${testCase.height}`);
      
      const startTime = Date.now();
      
      // Create a Blob from the buffer
      const blob = new Blob([imageBuffer], { type: 'image/png' });
      
      // Create FormData with the blob
      const formData = new FormData();
      formData.append('file', blob, `test-${i + 1}.png`);
      
      const response = await fetch('http://localhost:3001/api/process-document', {
        method: 'POST',
        body: formData
      });
      
      const processingTime = (Date.now() - startTime) / 1000;
      console.log('⏱️  Processing time:', processingTime.toFixed(2), 'seconds');
      
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.text && result.text.length > 10) {
          console.log('✅ SUCCESS - Text extracted:', result.text.length, 'characters');
          successCount++;
        } else {
          console.log('⚠️  PARTIAL - No meaningful text extracted');
        }
      } else {
        console.log('❌ FAILED - API error:', response.status);
      }
      
    } catch (error) {
      console.log('❌ ERROR:', error.message);
    }
    
    // Wait between tests
    if (i < testCases.length - 1) {
      console.log('Waiting 2 seconds...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  
  console.log('\n==================================================');
  console.log('MULTIPLE DOCUMENT TEST SUMMARY');
  console.log('==================================================');
  console.log('Total tests:', testCases.length);
  console.log('Successful:', successCount);
  console.log('Success rate:', ((successCount / testCases.length) * 100).toFixed(1) + '%');
  
  return successCount === testCases.length;
}

// Main test execution
async function runAllTests() {
  console.log('🚀 Starting comprehensive API integration tests...\n');
  
  // Check if server is running
  try {
    const healthCheck = await fetch('http://localhost:3001/api/process-document', {
      method: 'GET'
    });
    console.log('🌐 Server status check:', healthCheck.status === 405 ? 'Running' : 'Unknown');
  } catch (error) {
    console.log('❌ Server not accessible. Make sure the development server is running.');
    console.log('   Run: npm run dev');
    return;
  }
  
  const test1Success = await testAPIIntegration();
  const test2Success = await testMultipleDocuments();
  
  console.log('\n🏁 FINAL RESULTS:');
  console.log('API Integration Test:', test1Success ? '✅ PASSED' : '❌ FAILED');
  console.log('Multiple Document Test:', test2Success ? '✅ PASSED' : '❌ FAILED');
  console.log('\nOverall Status:', (test1Success && test2Success) ? '🎉 ALL TESTS PASSED' : '⚠️  SOME TESTS FAILED');
}

// Run the tests
runAllTests().catch(console.error);