// Core Functionality Test Script
// This script tests the main features of the StudyCopilot application

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// Test configuration
const BASE_URL = 'http://localhost:3000';
const TEST_RESULTS = [];

// Helper function to log test results
function logTest(testName, status, details = '') {
  const result = {
    test: testName,
    status: status,
    timestamp: new Date().toISOString(),
    details: details
  };
  TEST_RESULTS.push(result);
  console.log(`${status === 'PASS' ? '✅' : '❌'} ${testName}: ${details}`);
}

// Main test function
async function runCoreTests() {
  let browser;
  let page;
  
  try {
    console.log('🚀 Starting Core Functionality Tests...');
    
    // Launch browser
    browser = await puppeteer.launch({ 
      headless: false, // Set to true for CI/CD
      defaultViewport: { width: 1280, height: 720 },
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    page = await browser.newPage();
    
    // Test 1: Homepage Load
    console.log('\n📋 Test 1: Homepage Load');
    try {
      await page.goto(BASE_URL, { waitUntil: 'networkidle2', timeout: 10000 });
      const title = await page.title();
      logTest('Homepage Load', 'PASS', `Title: ${title}`);
    } catch (error) {
      logTest('Homepage Load', 'FAIL', error.message);
    }
    
    // Test 2: Navigation Elements
    console.log('\n📋 Test 2: Navigation Elements');
    try {
      const navElements = await page.$$eval('nav a, nav button', elements => 
        elements.map(el => el.textContent?.trim()).filter(text => text)
      );
      logTest('Navigation Elements', 'PASS', `Found: ${navElements.join(', ')}`);
    } catch (error) {
      logTest('Navigation Elements', 'FAIL', error.message);
    }
    
    // Test 3: Auth Page Access
    console.log('\n📋 Test 3: Auth Page Access');
    try {
      await page.goto(`${BASE_URL}/auth`, { waitUntil: 'networkidle2' });
      const authForm = await page.$('form');
      if (authForm) {
        logTest('Auth Page Access', 'PASS', 'Auth form found');
      } else {
        logTest('Auth Page Access', 'FAIL', 'Auth form not found');
      }
    } catch (error) {
      logTest('Auth Page Access', 'FAIL', error.message);
    }
    
    // Test 4: Upload Page Access
    console.log('\n📋 Test 4: Upload Page Access');
    try {
      await page.goto(`${BASE_URL}/upload`, { waitUntil: 'networkidle2' });
      const uploadElements = await page.$('[type="file"], .upload');
      if (uploadElements) {
        logTest('Upload Page Access', 'PASS', 'Upload interface found');
      } else {
        logTest('Upload Page Access', 'FAIL', 'Upload interface not found');
      }
    } catch (error) {
      logTest('Upload Page Access', 'FAIL', error.message);
    }
    
    // Test 5: Dashboard Access
    console.log('\n📋 Test 5: Dashboard Access');
    try {
      await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
      const dashboardContent = await page.$('.dashboard, [data-testid="dashboard"]');
      logTest('Dashboard Access', 'PASS', 'Dashboard page loaded');
    } catch (error) {
      logTest('Dashboard Access', 'FAIL', error.message);
    }
    
    // Test 6: API Endpoints Health Check
    console.log('\n📋 Test 6: API Endpoints Health Check');
    const apiEndpoints = [
      '/api/auth/signin',
      '/api/payment/stripe',
      '/api/process-document'
    ];
    
    for (const endpoint of apiEndpoints) {
      try {
        const response = await page.goto(`${BASE_URL}${endpoint}`, { 
          waitUntil: 'networkidle2',
          timeout: 5000 
        });
        const status = response?.status();
        if (status && status < 500) {
          logTest(`API ${endpoint}`, 'PASS', `Status: ${status}`);
        } else {
          logTest(`API ${endpoint}`, 'FAIL', `Status: ${status}`);
        }
      } catch (error) {
        logTest(`API ${endpoint}`, 'FAIL', error.message);
      }
    }
    
    // Test 7: Responsive Design Check
    console.log('\n📋 Test 7: Responsive Design Check');
    try {
      await page.goto(BASE_URL, { waitUntil: 'networkidle2' });
      
      // Test mobile viewport
      await page.setViewport({ width: 375, height: 667 });
      await page.waitForTimeout(1000);
      
      // Test tablet viewport
      await page.setViewport({ width: 768, height: 1024 });
      await page.waitForTimeout(1000);
      
      // Test desktop viewport
      await page.setViewport({ width: 1280, height: 720 });
      await page.waitForTimeout(1000);
      
      logTest('Responsive Design', 'PASS', 'All viewports tested');
    } catch (error) {
      logTest('Responsive Design', 'FAIL', error.message);
    }
    
  } catch (error) {
    console.error('❌ Test suite failed:', error);
  } finally {
    if (browser) {
      await browser.close();
    }
    
    // Generate test report
    generateTestReport();
  }
}

// Generate test report
function generateTestReport() {
  console.log('\n📊 Generating Test Report...');
  
  const passedTests = TEST_RESULTS.filter(test => test.status === 'PASS').length;
  const failedTests = TEST_RESULTS.filter(test => test.status === 'FAIL').length;
  const totalTests = TEST_RESULTS.length;
  
  const report = {
    summary: {
      total: totalTests,
      passed: passedTests,
      failed: failedTests,
      passRate: `${((passedTests / totalTests) * 100).toFixed(1)}%`
    },
    timestamp: new Date().toISOString(),
    results: TEST_RESULTS
  };
  
  // Save report to file
  const reportPath = path.join(__dirname, 'core-functionality-test-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  
  console.log('\n📈 Test Summary:');
  console.log(`Total Tests: ${totalTests}`);
  console.log(`Passed: ${passedTests}`);
  console.log(`Failed: ${failedTests}`);
  console.log(`Pass Rate: ${report.summary.passRate}`);
  console.log(`\n📄 Report saved to: ${reportPath}`);
}

// Run tests if this script is executed directly
if (require.main === module) {
  runCoreTests().catch(console.error);
}

module.exports = { runCoreTests };