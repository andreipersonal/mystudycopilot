const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

async function testImageUpload() {
  console.log('🖼️ Testing Image Upload Functionality...');
  
  const browser = await puppeteer.launch({ headless: false });
  const page = await browser.newPage();
  
  try {
    // Navigate to upload page
    await page.goto('http://localhost:3000/upload', { waitUntil: 'networkidle2' });
    console.log('✅ Navigated to upload page');
    
    // Create a simple test image (1x1 pixel JPEG)
    const testImagePath = path.join(__dirname, 'test-image.jpg');
    const testImageBuffer = Buffer.from('/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/8A', 'base64');
    fs.writeFileSync(testImagePath, testImageBuffer);
    console.log('✅ Created test JPEG image');
    
    // Wait for file input to be available
    await page.waitForSelector('input[type="file"]', { timeout: 10000 });
    
    // Upload the test image
    const fileInput = await page.$('input[type="file"]');
    await fileInput.uploadFile(testImagePath);
    console.log('✅ Uploaded test image');
    
    // Look for processing type buttons/options
    const processingOptions = await page.$$eval('button, [role="button"]', buttons => 
      buttons.map(btn => btn.textContent?.trim()).filter(text => 
        text && (text.includes('Mind Map') || text.includes('Quiz') || text.includes('Flashcard') || text.includes('Brainrot'))
      )
    );
    
    console.log('📋 Available processing options:', processingOptions);
    
    // Test each processing type if available
    for (const option of processingOptions.slice(0, 2)) { // Test first 2 to avoid timeout
      try {
        console.log(`🔄 Testing ${option} processing...`);
        
        // Click the processing option
        const button = await page.$x(`//button[contains(text(), "${option}")]`);
        if (button.length > 0) {
          await button[0].click();
          
          // Wait for processing to start (look for loading indicators)
          await page.waitForTimeout(2000);
          
          // Check for error messages
          const errorMessages = await page.$$eval('[class*="error"], .error, [role="alert"]', 
            elements => elements.map(el => el.textContent?.trim()).filter(text => 
              text && text.toLowerCase().includes('unsupported')
            )
          );
          
          if (errorMessages.length === 0) {
            console.log(`✅ ${option}: No "unsupported file type" errors found`);
          } else {
            console.log(`❌ ${option}: Found errors:`, errorMessages);
          }
        }
      } catch (error) {
        console.log(`⚠️ ${option}: Test error:`, error.message);
      }
    }
    
    // Clean up test image
    fs.unlinkSync(testImagePath);
    console.log('✅ Cleaned up test image');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    await browser.close();
  }
}

// Run the test
testImageUpload().then(() => {
  console.log('🎉 Image upload test completed');
}).catch(error => {
  console.error('💥 Test suite failed:', error);
  process.exit(1);
});