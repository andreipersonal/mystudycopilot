const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// Test configuration
const TEST_SERVER_URL = 'http://localhost:3001/api/process-document';
const TEST_IMAGES_DIR = './test-images';

// Create test images with different characteristics
async function createTestImages() {
  console.log('Creating test images...');
  
  // 1. Small, simple image (should process quickly)
  await sharp({
    create: {
      width: 800,
      height: 600,
      channels: 3,
      background: { r: 255, g: 255, b: 255 }
    }
  })
  .composite([{
    input: Buffer.from(`<svg width="800" height="600">
      <text x="50" y="100" font-family="Arial" font-size="24" fill="black">
        This is a simple test document with clear text.
        The OCR should process this quickly without timeout.
      </text>
    </svg>`),
    top: 0,
    left: 0
  }])
  .png()
  .toFile(path.join(TEST_IMAGES_DIR, 'simple-text.png'));
  
  // 2. Large, complex image (potential timeout candidate)
  await sharp({
    create: {
      width: 4000,
      height: 3000,
      channels: 3,
      background: { r: 240, g: 240, b: 240 }
    }
  })
  .composite([{
    input: Buffer.from(`<svg width="4000" height="3000">
      <text x="100" y="200" font-family="Arial" font-size="16" fill="black">
        This is a large document with lots of text content.
        It contains multiple paragraphs and should test the timeout handling.
        The image is 4000x3000 pixels which should trigger progressive timeout.
      </text>
    </svg>`),
    top: 0,
    left: 0
  }])
  .png()
  .toFile(path.join(TEST_IMAGES_DIR, 'large-document.png'));
  
  // 3. Very small image (should use lightweight processing)
  await sharp({
    create: {
      width: 400,
      height: 300,
      channels: 3,
      background: { r: 255, g: 255, b: 255 }
    }
  })
  .composite([{
    input: Buffer.from(`<svg width="400" height="300">
      <text x="20" y="50" font-family="Arial" font-size="12" fill="black">
        Small text
      </text>
    </svg>`),
    top: 0,
    left: 0
  }])
  .png()
  .toFile(path.join(TEST_IMAGES_DIR, 'small-text.png'));
  
  // 4. Medium quality image with noise (should use advanced processing)
  const noisyImage = await sharp({
    create: {
      width: 1200,
      height: 800,
      channels: 3,
      background: { r: 200, g: 200, b: 200 }
    }
  })
  .composite([{
    input: Buffer.from(`<svg width="1200" height="800">
      <text x="50" y="100" font-family="Arial" font-size="18" fill="black">
        This document has medium quality and some noise.
        It should trigger advanced preprocessing.
      </text>
    </svg>`),
    top: 0,
    left: 0
  }])
  .png()
  .toFile(path.join(TEST_IMAGES_DIR, 'noisy-document.png'));
  
  console.log('Test images created successfully!');
}

// Test OCR processing with timeout monitoring
async function testOCRWithTimeout(imagePath, expectedTimeout) {
  const startTime = Date.now();
  
  try {
    console.log(`\nTesting: ${path.basename(imagePath)}`);
    console.log(`Expected timeout: ${expectedTimeout}s`);
    
    const formData = new FormData();
    const imageBuffer = fs.readFileSync(imagePath);
    const blob = new Blob([imageBuffer], { type: 'image/png' });
    formData.append('file', blob, path.basename(imagePath));
    
    const response = await fetch(TEST_SERVER_URL, {
      method: 'POST',
      body: formData
    });
    
    const processingTime = (Date.now() - startTime) / 1000;
    
    if (response.ok) {
      const result = await response.json();
      console.log(`✅ SUCCESS - Processed in ${processingTime.toFixed(2)}s`);
      console.log(`   Extracted text length: ${result.extractedText?.length || 0} characters`);
      console.log(`   Confidence: ${result.confidence || 'N/A'}`);
      
      if (processingTime > expectedTimeout) {
        console.log(`⚠️  WARNING - Processing took longer than expected timeout`);
      }
    } else {
      const error = await response.text();
      console.log(`❌ FAILED - ${response.status}: ${error}`);
      console.log(`   Processing time: ${processingTime.toFixed(2)}s`);
    }
    
    return { success: response.ok, processingTime, expectedTimeout };
    
  } catch (error) {
    const processingTime = (Date.now() - startTime) / 1000;
    console.log(`❌ ERROR - ${error.message}`);
    console.log(`   Processing time: ${processingTime.toFixed(2)}s`);
    return { success: false, processingTime, expectedTimeout, error: error.message };
  }
}

// Main test function
async function runTimeoutTests() {
  console.log('=== OCR Timeout Testing ===\n');
  
  // Create test images
  await createTestImages();
  
  // Test cases with expected timeouts based on our progressive timeout logic
  const testCases = [
    { file: 'small-text.png', expectedTimeout: 60 }, // < 1MB, should use base timeout
    { file: 'simple-text.png', expectedTimeout: 60 }, // ~1MB, should use base timeout
    { file: 'noisy-document.png', expectedTimeout: 80 }, // ~2-5MB range
    { file: 'large-document.png', expectedTimeout: 120 } // Large image, should use max timeout
  ];
  
  const results = [];
  
  for (const testCase of testCases) {
    const imagePath = path.join(TEST_IMAGES_DIR, testCase.file);
    const result = await testOCRWithTimeout(imagePath, testCase.expectedTimeout);
    results.push({ ...testCase, ...result });
    
    // Wait between tests to avoid overwhelming the server
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  // Summary
  console.log('\n=== Test Summary ===');
  const successful = results.filter(r => r.success).length;
  const failed = results.length - successful;
  
  console.log(`Total tests: ${results.length}`);
  console.log(`Successful: ${successful}`);
  console.log(`Failed: ${failed}`);
  
  if (failed > 0) {
    console.log('\nFailed tests:');
    results.filter(r => !r.success).forEach(r => {
      console.log(`  - ${r.file}: ${r.error || 'Unknown error'}`);
    });
  }
  
  // Check timeout effectiveness
  console.log('\nTimeout Analysis:');
  results.forEach(r => {
    const timeoutEffective = r.processingTime < r.expectedTimeout;
    const status = timeoutEffective ? '✅' : '⚠️';
    console.log(`  ${status} ${r.file}: ${r.processingTime.toFixed(2)}s / ${r.expectedTimeout}s`);
  });
}

// Run tests
if (require.main === module) {
  runTimeoutTests().catch(console.error);
}

module.exports = { runTimeoutTests, createTestImages, testOCRWithTimeout };