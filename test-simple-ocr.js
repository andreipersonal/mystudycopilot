const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { FormData, File } = require('formdata-node');

// Simple test to verify OCR works
async function testSimpleOCR() {
  // Dynamic import for node-fetch (ES module)
  const fetch = (await import('node-fetch')).default;
  console.log('=== Simple OCR Test ===\n');
  
  try {
    // Use an existing test image instead of creating one
    const testImagePath = 'test-images/simple-document.png';
    console.log('Using existing test image:', testImagePath);
    
    if (!fs.existsSync(testImagePath)) {
      console.log('❌ Test image not found, creating a simple one...');
      const testImage = await sharp({
        create: {
          width: 800,
          height: 200,
          channels: 3,
          background: { r: 255, g: 255, b: 255 }
        }
      })
      .png()
      .toBuffer();
      
      fs.writeFileSync('simple-test.png', testImage);
      console.log('✅ Simple test image created: simple-test.png');
    } else {
      console.log('✅ Using existing test image');
    }
    
    // Test OCR
    console.log('\n=== Testing OCR ===');
    const imageToTest = fs.existsSync(testImagePath) ? testImagePath : 'simple-test.png';
    
    // Read file as buffer and create a File object
    const imageBuffer = fs.readFileSync(imageToTest);
    const formData = new FormData();
    
    // Create a proper File object with metadata
    const file = new File([imageBuffer], path.basename(imageToTest), { type: 'image/png' });
    formData.append('file', file);
    
    console.log('📤 Uploading:', imageToTest);

    const response = await fetch('http://localhost:3001/api/process-document', {
        method: 'POST',
        body: formData
      });
    
    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ OCR Success!');
      console.log('📄 Full response:', JSON.stringify(result, null, 2));
      
      // Check for documentContext (actual API response format)
      const extractedText = result.documentContext || result.text || '';
      console.log('📄 Extracted text:', extractedText || 'No text extracted');
      console.log('🎯 Metadata:', result.metadata || 'N/A');
      
      if (extractedText && extractedText.length > 0) {
        console.log('\n✅ Test PASSED: OCR successfully extracted text');
        console.log('📊 Text length:', extractedText.length, 'characters');
      } else {
        console.log('\n⚠️  Test WARNING: OCR completed but no text extracted');
      }
    } else {
      const errorText = await response.text();
      console.log('❌ OCR failed:', response.status, response.statusText);
      console.log('Error details:', errorText);
    }
    
  } catch (error) {
    console.log('❌ Test failed:', error.message);
  } finally {
    // Cleanup
    if (fs.existsSync('simple-test.png')) {
      fs.unlinkSync('simple-test.png');
      console.log('\n🧹 Cleanup completed');
    }
  }
}

// Run the test
testSimpleOCR();