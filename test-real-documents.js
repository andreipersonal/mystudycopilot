const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// Test configuration
const TEST_SERVER_URL = 'http://localhost:3001/api/process-document';
const TEST_IMAGES_DIR = './test-images';

// Create realistic test documents with actual text content
async function createRealisticTestDocuments() {
  console.log('Creating realistic test documents...');
  
  // 1. Simple text document (should process quickly)
  const simpleTextSvg = `
    <svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="white"/>
      <text x="50" y="80" font-family="Arial, sans-serif" font-size="24" fill="black">
        Simple Test Document
      </text>
      <text x="50" y="120" font-family="Arial, sans-serif" font-size="16" fill="black">
        This is a basic document with clear, readable text.
      </text>
      <text x="50" y="150" font-family="Arial, sans-serif" font-size="16" fill="black">
        The OCR system should process this quickly.
      </text>
      <text x="50" y="180" font-family="Arial, sans-serif" font-size="16" fill="black">
        Expected processing time: under 10 seconds.
      </text>
    </svg>
  `;
  
  await sharp(Buffer.from(simpleTextSvg))
    .png()
    .toFile(path.join(TEST_IMAGES_DIR, 'simple-document.png'));
  
  // 2. Complex document with lots of text (potential timeout candidate)
  const complexTextSvg = `
    <svg width="2400" height="3200" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="white"/>
      <text x="100" y="100" font-family="Arial, sans-serif" font-size="32" fill="black" font-weight="bold">
        Complex Document Test
      </text>
      <text x="100" y="180" font-family="Arial, sans-serif" font-size="18" fill="black">
        This document contains multiple paragraphs of text to test OCR processing
      </text>
      <text x="100" y="220" font-family="Arial, sans-serif" font-size="16" fill="black">
        Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod
      </text>
      <text x="100" y="250" font-family="Arial, sans-serif" font-size="16" fill="black">
        tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim
      </text>
      <text x="100" y="280" font-family="Arial, sans-serif" font-size="16" fill="black">
        veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea
      </text>
      <text x="100" y="310" font-family="Arial, sans-serif" font-size="16" fill="black">
        commodo consequat. Duis aute irure dolor in reprehenderit in voluptate
      </text>
      <text x="100" y="340" font-family="Arial, sans-serif" font-size="16" fill="black">
        velit esse cillum dolore eu fugiat nulla pariatur.
      </text>
      <text x="100" y="400" font-family="Arial, sans-serif" font-size="18" fill="black" font-weight="bold">
        Section 2: Technical Details
      </text>
      <text x="100" y="440" font-family="Arial, sans-serif" font-size="16" fill="black">
        This section contains technical information that requires careful OCR processing.
      </text>
      <text x="100" y="470" font-family="Arial, sans-serif" font-size="16" fill="black">
        The image is 2400x3200 pixels, which should trigger progressive timeout handling.
      </text>
      <text x="100" y="500" font-family="Arial, sans-serif" font-size="16" fill="black">
        Expected processing time: 60-120 seconds depending on optimization.
      </text>
    </svg>
  `;
  
  await sharp(Buffer.from(complexTextSvg))
    .png()
    .toFile(path.join(TEST_IMAGES_DIR, 'complex-document.png'));
  
  // 3. Very large document (maximum timeout test)
  const largeTextSvg = `
    <svg width="4000" height="6000" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="white"/>
      <text x="200" y="150" font-family="Arial, sans-serif" font-size="48" fill="black" font-weight="bold">
        Large Document Timeout Test
      </text>
      <text x="200" y="250" font-family="Arial, sans-serif" font-size="24" fill="black">
        This is a very large document (4000x6000 pixels) designed to test timeout handling.
      </text>
      <text x="200" y="320" font-family="Arial, sans-serif" font-size="20" fill="black">
        The document contains multiple sections with various text sizes and formatting.
      </text>
      <text x="200" y="380" font-family="Arial, sans-serif" font-size="18" fill="black">
        Section 1: Introduction to timeout testing and OCR optimization strategies.
      </text>
      <text x="200" y="420" font-family="Arial, sans-serif" font-size="16" fill="black">
        This section explains the importance of proper timeout handling in OCR systems.
      </text>
      <text x="200" y="500" font-family="Arial, sans-serif" font-size="18" fill="black" font-weight="bold">
        Section 2: Progressive Timeout Implementation
      </text>
      <text x="200" y="540" font-family="Arial, sans-serif" font-size="16" fill="black">
        Progressive timeouts adjust based on image size and complexity.
      </text>
      <text x="200" y="580" font-family="Arial, sans-serif" font-size="16" fill="black">
        Small images (under 1MB): 60 seconds timeout
      </text>
      <text x="200" y="620" font-family="Arial, sans-serif" font-size="16" fill="black">
        Medium images (1-5MB): 80-100 seconds timeout
      </text>
      <text x="200" y="660" font-family="Arial, sans-serif" font-size="16" fill="black">
        Large images (over 5MB): 120+ seconds timeout
      </text>
    </svg>
  `;
  
  await sharp(Buffer.from(largeTextSvg))
    .png()
    .toFile(path.join(TEST_IMAGES_DIR, 'large-timeout-test.png'));
  
  console.log('Realistic test documents created successfully!');
}

// Test OCR processing with detailed monitoring
async function testDocumentProcessing(imagePath, testName) {
  const startTime = Date.now();
  
  try {
    console.log(`\n=== Testing: ${testName} ===`);
    console.log(`File: ${path.basename(imagePath)}`);
    
    // Get file size
    const stats = fs.statSync(imagePath);
    const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`File size: ${fileSizeMB}MB`);
    
    // Get image dimensions
    const metadata = await sharp(imagePath).metadata();
    console.log(`Dimensions: ${metadata.width}x${metadata.height}`);
    
    // Calculate expected timeout based on our logic
    const imageSizeMB = parseFloat(fileSizeMB);
    let expectedTimeout;
    if (imageSizeMB >= 20) expectedTimeout = 180;
    else if (imageSizeMB >= 10) expectedTimeout = 150;
    else if (imageSizeMB >= 5) expectedTimeout = 120;
    else if (imageSizeMB >= 2) expectedTimeout = 90;
    else expectedTimeout = 60;
    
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
      
      if (result.extractedText && result.extractedText.length > 0) {
        console.log(`   Sample text: "${result.extractedText.substring(0, 100)}..."`);
      }
      
      if (processingTime > expectedTimeout) {
        console.log(`⚠️  WARNING - Processing exceeded expected timeout by ${(processingTime - expectedTimeout).toFixed(2)}s`);
      } else {
        console.log(`✅ Timeout handling effective - ${(expectedTimeout - processingTime).toFixed(2)}s remaining`);
      }
    } else {
      const errorText = await response.text();
      console.log(`❌ FAILED - ${response.status}`);
      console.log(`   Error: ${errorText}`);
      console.log(`   Processing time: ${processingTime.toFixed(2)}s`);
    }
    
    return { 
      success: response.ok, 
      processingTime, 
      expectedTimeout, 
      fileSizeMB: parseFloat(fileSizeMB),
      dimensions: `${metadata.width}x${metadata.height}`
    };
    
  } catch (error) {
    const processingTime = (Date.now() - startTime) / 1000;
    console.log(`❌ ERROR - ${error.message}`);
    console.log(`   Processing time: ${processingTime.toFixed(2)}s`);
    return { 
      success: false, 
      processingTime, 
      error: error.message,
      fileSizeMB: 0,
      dimensions: 'unknown'
    };
  }
}

// Main test function
async function runRealisticTests() {
  console.log('=== Realistic OCR Timeout Testing ===\n');
  
  // Create test documents
  await createRealisticTestDocuments();
  
  // Test cases
  const testCases = [
    { file: 'simple-document.png', name: 'Simple Document (Fast Processing)' },
    { file: 'complex-document.png', name: 'Complex Document (Medium Processing)' },
    { file: 'large-timeout-test.png', name: 'Large Document (Timeout Stress Test)' }
  ];
  
  const results = [];
  
  for (const testCase of testCases) {
    const imagePath = path.join(TEST_IMAGES_DIR, testCase.file);
    const result = await testDocumentProcessing(imagePath, testCase.name);
    results.push({ ...testCase, ...result });
    
    // Wait between tests
    console.log('\nWaiting 3 seconds before next test...');
    await new Promise(resolve => setTimeout(resolve, 3000));
  }
  
  // Final summary
  console.log('\n' + '='.repeat(50));
  console.log('FINAL TEST SUMMARY');
  console.log('='.repeat(50));
  
  const successful = results.filter(r => r.success).length;
  const failed = results.length - successful;
  
  console.log(`\nOverall Results:`);
  console.log(`  Total tests: ${results.length}`);
  console.log(`  Successful: ${successful}`);
  console.log(`  Failed: ${failed}`);
  console.log(`  Success rate: ${((successful / results.length) * 100).toFixed(1)}%`);
  
  console.log('\nDetailed Results:');
  results.forEach((r, i) => {
    const status = r.success ? '✅' : '❌';
    console.log(`  ${i + 1}. ${status} ${r.name}`);
    console.log(`     File: ${r.file} (${r.fileSizeMB}MB, ${r.dimensions})`);
    console.log(`     Time: ${r.processingTime?.toFixed(2) || 'N/A'}s / ${r.expectedTimeout || 'N/A'}s`);
    if (r.error) {
      console.log(`     Error: ${r.error}`);
    }
  });
  
  // Performance analysis
  const avgProcessingTime = results
    .filter(r => r.success && r.processingTime)
    .reduce((sum, r) => sum + r.processingTime, 0) / successful;
    
  if (successful > 0) {
    console.log(`\nPerformance Analysis:`);
    console.log(`  Average processing time: ${avgProcessingTime.toFixed(2)}s`);
    console.log(`  All tests completed within timeout limits: ${results.every(r => !r.success || r.processingTime < (r.expectedTimeout || 999)) ? 'YES' : 'NO'}`);
  }
  
  return results;
}

// Run tests
if (require.main === module) {
  runRealisticTests().catch(console.error);
}

module.exports = { runRealisticTests, createRealisticTestDocuments, testDocumentProcessing };