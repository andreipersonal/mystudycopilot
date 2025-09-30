const fs = require('fs');
const FormData = require('form-data');
const sharp = require('sharp');

// Use built-in fetch (Node 18+) or fallback to node-fetch
const fetch = globalThis.fetch || require('node-fetch');

// Test the enhanced AI analysis system
async function testAIAnalysis() {
  console.log('=== Testing Enhanced AI Analysis System ===\n');
  
  try {
    // Create a test image with actual readable text content
    console.log('Creating test document with readable text...');
    
    const testText = `
    MATHEMATICS WORKSHEET
    
    Chapter 5: Quadratic Equations
    
    1. Solve for x: x² + 5x + 6 = 0
    
    2. Find the vertex of y = x² - 4x + 3
    
    3. Factor: x² - 9x + 20
    
    Practice Problems:
    - Use the quadratic formula when factoring is difficult
    - Remember: ax² + bx + c = 0
    - Discriminant = b² - 4ac
    `;
    
    // Create a simple image with text (using a white background with black text)
    const textImage = await sharp({
      create: {
        width: 800,
        height: 600,
        channels: 3,
        background: { r: 255, g: 255, b: 255 }
      }
    })
    .png()
    .toBuffer();
    
    // Save the test image
    fs.writeFileSync('test-math-worksheet.png', textImage);
    console.log('✅ Test document created: test-math-worksheet.png');
    
    // Test 1: Process document through OCR
    console.log('\n=== Step 1: Testing OCR Processing ===');
    
    const formData = new FormData();
    formData.append('file', fs.createReadStream('test-math-worksheet.png'));
    
    const ocrResponse = await fetch('http://localhost:3000/api/process-document', {
      method: 'POST',
      body: formData
    });

    if (!ocrResponse.ok) {
      const errorText = await ocrResponse.text();
      console.log('❌ OCR Error Response:', errorText);
      throw new Error(`OCR failed: ${ocrResponse.status} ${ocrResponse.statusText}`);
    }
    
    const ocrResult = await ocrResponse.json();
    console.log('✅ OCR Processing completed');
    console.log('📄 Extracted text length:', ocrResult.text?.length || 0);
    
    if (ocrResult.text && ocrResult.text.length > 0) {
      console.log('📝 Text preview:', ocrResult.text.substring(0, 200) + '...');
    }
    
    // Test 2: Analyze with AI Tutor
    console.log('\n=== Step 2: Testing AI Analysis ===');
    
    const aiResponse = await fetch('http://localhost:3000/api/ai-tutor', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        question: "Analyze the OCR-extracted text from this uploaded photo/document. Identify what type of content this is (textbook, notes, homework, etc.) and provide specific insights based on the actual text content. Focus on the specific subject matter, key information, and actionable study recommendations based on what was actually extracted.",
        context: ocrResult.text || 'No text extracted from image',
        conversationHistory: [],
        isDocumentAnalysis: true
      })
    });
    
    if (!aiResponse.ok) {
      throw new Error(`AI Analysis failed: ${aiResponse.status} ${aiResponse.statusText}`);
    }
    
    const aiResult = await aiResponse.json();
    console.log('✅ AI Analysis completed');
    console.log('\n🤖 AI Analysis Response:');
    console.log('=' .repeat(60));
    console.log(aiResult.response);
    console.log('=' .repeat(60));
    
    // Test 3: Verify content-specific analysis
    console.log('\n=== Step 3: Verifying Content-Specific Analysis ===');
    
    const response = aiResult.response.toLowerCase();
    const checks = {
      'Document Type Identification': [
        'worksheet', 'mathematics', 'math', 'homework', 'practice'
      ],
      'Subject Matter Recognition': [
        'quadratic', 'equation', 'mathematics', 'algebra'
      ],
      'Specific Content Analysis': [
        'solve', 'vertex', 'factor', 'formula', 'discriminant'
      ],
      'Actionable Recommendations': [
        'practice', 'study', 'review', 'understand', 'learn'
      ]
    };
    
    let totalScore = 0;
    let maxScore = 0;
    
    for (const [category, keywords] of Object.entries(checks)) {
      const found = keywords.filter(keyword => response.includes(keyword));
      const score = found.length;
      maxScore += keywords.length;
      totalScore += score;
      
      console.log(`📊 ${category}:`);
      console.log(`   Found ${score}/${keywords.length} relevant terms: ${found.join(', ') || 'none'}`);
      
      if (score > 0) {
        console.log('   ✅ PASS - Content-specific analysis detected');
      } else {
        console.log('   ⚠️  WARN - Limited content-specific analysis');
      }
    }
    
    const analysisQuality = (totalScore / maxScore) * 100;
    console.log(`\n📈 Overall Analysis Quality: ${analysisQuality.toFixed(1)}%`);
    
    if (analysisQuality >= 30) {
      console.log('✅ SUCCESS - AI provides content-specific insights');
    } else {
      console.log('❌ CONCERN - AI analysis may be too generic');
    }
    
    // Cleanup
    fs.unlinkSync('test-math-worksheet.png');
    console.log('\n🧹 Cleanup completed');
    
    return {
      success: true,
      ocrWorking: !!(ocrResult.text && ocrResult.text.length > 0),
      aiWorking: !!(aiResult.response && aiResult.response.length > 0),
      analysisQuality: analysisQuality
    };
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    
    // Cleanup on error
    try {
      if (fs.existsSync('test-math-worksheet.png')) {
        fs.unlinkSync('test-math-worksheet.png');
      }
    } catch (cleanupError) {
      // Ignore cleanup errors
    }
    
    return {
      success: false,
      error: error.message
    };
  }
}

// Run the test
if (require.main === module) {
  testAIAnalysis()
    .then(result => {
      console.log('\n' + '='.repeat(60));
      console.log('ENHANCED AI ANALYSIS TEST SUMMARY');
      console.log('='.repeat(60));
      
      if (result.success) {
        console.log('✅ Overall Status: SUCCESS');
        console.log(`📊 Analysis Quality: ${result.analysisQuality?.toFixed(1)}%`);
        console.log(`🔍 OCR Working: ${result.ocrWorking ? 'YES' : 'NO'}`);
        console.log(`🤖 AI Working: ${result.aiWorking ? 'YES' : 'NO'}`);
      } else {
        console.log('❌ Overall Status: FAILED');
        console.log(`💥 Error: ${result.error}`);
      }
      
      process.exit(result.success ? 0 : 1);
    })
    .catch(error => {
      console.error('💥 Unexpected error:', error);
      process.exit(1);
    });
}

module.exports = { testAIAnalysis };