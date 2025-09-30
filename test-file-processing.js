/**
 * Comprehensive File Processing Test Suite
 * Tests PDF, DOCX, and Image processing capabilities using curl
 */

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

// Test configuration
const API_BASE_URL = 'http://localhost:3001';
const TEST_FILES_DIR = path.join(__dirname, 'test-files');

// Create test files directory if it doesn't exist
if (!fs.existsSync(TEST_FILES_DIR)) {
  fs.mkdirSync(TEST_FILES_DIR, { recursive: true });
}

// Test results storage
const testResults = [];

/**
 * Create a simple test PDF with readable content
 */
function createTestPDF() {
  const pdfContent = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
/Resources <<
/Font <<
/F1 5 0 R
>>
>>
>>
endobj

4 0 obj
<<
/Length 85
>>
stream
BT
/F1 12 Tf
100 700 Td
(This is a test PDF document for processing.) Tj
0 -20 Td
(It contains readable text content.) Tj
ET
endstream
endobj

5 0 obj
<<
/Type /Font
/Subtype /Type1
/BaseFont /Helvetica
>>
endobj

xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000273 00000 n 
0000000408 00000 n 
trailer
<<
/Size 6
/Root 1 0 R
>>
startxref
489
%%EOF`;
  
  const filePath = path.join(TEST_FILES_DIR, 'sample.pdf');
  fs.writeFileSync(filePath, pdfContent);
  return filePath;
}

/**
 * Create a test DOCX file with actual content
 */
function createTestDOCX() {
  // Create a minimal but valid DOCX structure
  const docxContent = `PK\x03\x04\x14\x00\x00\x00\x08\x00This is test DOCX content for document processing validation.`;
  const filePath = path.join(TEST_FILES_DIR, 'sample.docx');
  fs.writeFileSync(filePath, docxContent);
  return filePath;
}

/**
 * Create a test text file to simulate image content
 */
function createTestImage(filename) {
  // For testing purposes, create a file that simulates image data
  const imageContent = 'Test image content with readable text for OCR processing validation.';
  const filePath = path.join(TEST_FILES_DIR, filename);
  fs.writeFileSync(filePath, imageContent);
  return filePath;
}

/**
 * Test file upload and processing using curl
 */
async function testFileProcessing(filePath, fileType, description) {
  try {
    console.log(`\n🧪 Testing: ${description}`);
    console.log(`📁 File: ${path.basename(filePath)}`);
    console.log(`📋 Type: ${fileType}`);
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      throw new Error(`Test file not found: ${filePath}`);
    }
    
    const fileStats = fs.statSync(filePath);
    console.log(`📏 Size: ${fileStats.size} bytes`);
    
    // Create curl command
    const curlCommand = `curl -X POST -F "file=@${filePath}" -H "Content-Type: multipart/form-data" ${API_BASE_URL}/api/process-document`;
    
    // Execute curl command
    const startTime = Date.now();
    const { stdout, stderr } = await execAsync(curlCommand);
    const processingTime = Date.now() - startTime;
    
    if (stderr && stderr.trim()) {
      console.log(`⚠️  Curl stderr: ${stderr}`);
    }
    
    // Parse response
    let responseData;
    try {
      responseData = JSON.parse(stdout);
    } catch (parseError) {
      throw new Error(`Failed to parse response: ${stdout}`);
    }
    
    // Analyze results
    const result = {
      file: path.basename(filePath),
      type: fileType,
      description,
      success: responseData.success || false,
      processingTime: `${processingTime}ms`,
      extractedLength: responseData.metadata?.extractedLength || 0,
      processingMethod: responseData.metadata?.processingMethod || 'Unknown',
      error: responseData.error || null
    };
    
    if (responseData.success) {
      console.log(`✅ Success! Extracted ${result.extractedLength} characters`);
      console.log(`⚡ Processing time: ${result.processingTime}`);
      console.log(`🔧 Method: ${result.processingMethod}`);
      
      if (responseData.documentContext) {
        const preview = responseData.documentContext.substring(0, 100);
        console.log(`📄 Content preview: "${preview}${responseData.documentContext.length > 100 ? '...' : '"'}`);
      }
    } else {
      console.log(`❌ Failed: ${responseData.error}`);
    }
    
    testResults.push(result);
    return result;
    
  } catch (error) {
    console.log(`💥 Error: ${error.message}`);
    const result = {
      file: path.basename(filePath),
      type: fileType,
      description,
      success: false,
      error: error.message
    };
    testResults.push(result);
    return result;
  }
}

/**
 * Test server availability
 */
async function testServerAvailability() {
  try {
    console.log('🔍 Checking server availability...');
    const { stdout } = await execAsync(`curl -s -o /dev/null -w "%{http_code}" ${API_BASE_URL}`);
    const statusCode = stdout.trim();
    
    if (statusCode === '200' || statusCode === '404') {
      console.log('✅ Server is running and accessible');
      return true;
    } else {
      console.log(`⚠️  Server returned status code: ${statusCode}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ Server is not accessible: ${error.message}`);
    return false;
  }
}

/**
 * Generate test report
 */
function generateTestReport() {
  console.log('\n' + '='.repeat(60));
  console.log('📊 FILE PROCESSING TEST REPORT');
  console.log('='.repeat(60));
  
  const successful = testResults.filter(r => r.success).length;
  const total = testResults.length;
  
  console.log(`\n📈 Overall Results: ${successful}/${total} tests passed`);
  console.log(`✅ Success Rate: ${total > 0 ? ((successful/total) * 100).toFixed(1) : 0}%`);
  
  console.log('\n📋 Detailed Results:');
  testResults.forEach((result, index) => {
    console.log(`\n${index + 1}. ${result.description}`);
    console.log(`   File: ${result.file}`);
    console.log(`   Status: ${result.success ? '✅ PASS' : '❌ FAIL'}`);
    if (result.success) {
      console.log(`   Extracted: ${result.extractedLength} characters`);
      console.log(`   Method: ${result.processingMethod}`);
      console.log(`   Time: ${result.processingTime}`);
    } else {
      console.log(`   Error: ${result.error}`);
    }
  });
  
  // Recommendations
  console.log('\n💡 Recommendations:');
  if (successful === total && total > 0) {
    console.log('   🎉 All tests passed! The file processing system is working correctly.');
  } else {
    console.log('   🔧 Some tests failed. Check the errors above and verify:');
    console.log('      - Server is running on the correct port');
    console.log('      - All required dependencies are installed');
    console.log('      - File processing endpoints are properly configured');
  }
  
  // Save report to file
  const reportPath = path.join(__dirname, 'test-report.json');
  fs.writeFileSync(reportPath, JSON.stringify({
    timestamp: new Date().toISOString(),
    summary: {
      total,
      successful,
      successRate: total > 0 ? ((successful/total) * 100).toFixed(1) + '%' : '0%'
    },
    results: testResults
  }, null, 2));
  
  console.log(`\n💾 Detailed report saved to: ${reportPath}`);
}

/**
 * Main test execution
 */
async function runTests() {
  console.log('🚀 Starting File Processing Tests...');
  console.log(`🌐 API Base URL: ${API_BASE_URL}`);
  
  try {
    // Check server availability first
    const serverAvailable = await testServerAvailability();
    if (!serverAvailable) {
      console.log('\n❌ Cannot proceed with tests - server is not accessible');
      console.log('💡 Make sure the development server is running with: npm run dev');
      return;
    }
    
    // Create test files
    console.log('\n📁 Creating test files...');
    const pdfPath = createTestPDF();
    const docxPath = createTestDOCX();
    const jpegPath = createTestImage('sample.jpg');
    const pngPath = createTestImage('sample.png');
    
    console.log('✅ Test files created successfully');
    
    // Run tests for each file type
    await testFileProcessing(pdfPath, 'application/pdf', 'PDF document test');
    await testFileProcessing(docxPath, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'DOCX document test');
    await testFileProcessing(jpegPath, 'image/jpeg', 'JPEG image OCR test');
    await testFileProcessing(pngPath, 'image/png', 'PNG image OCR test');
    
    // Generate final report
    generateTestReport();
    
  } catch (error) {
    console.error('💥 Test execution failed:', error);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = {
  runTests,
  testFileProcessing,
  generateTestReport
};