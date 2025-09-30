#!/usr/bin/env node

/**
 * Automatic Stripe Customer Portal Configuration Script
 * 
 * This script automatically configures the Stripe Customer Portal
 * with minimal settings for development/testing purposes.
 */

require('dotenv').config({ path: '.env.local' });
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// ANSI color codes for console output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function configureCustomerPortal() {
  log('\n🚀 Configuring Stripe Customer Portal...', 'cyan');
  
  try {
    // Check if portal configuration already exists
    let portalConfig;
    try {
      const configs = await stripe.billingPortal.configurations.list({ limit: 1 });
      portalConfig = configs.data[0];
      
      if (portalConfig) {
        log('✅ Customer Portal already configured!', 'green');
        log(`   Configuration ID: ${portalConfig.id}`, 'blue');
        return portalConfig;
      }
    } catch (error) {
      // No existing configuration, we'll create one
    }

    // Create minimal portal configuration
    log('📝 Creating portal configuration...', 'yellow');
    
    portalConfig = await stripe.billingPortal.configurations.create({
      business_profile: {
        headline: 'StudyCopilot - Manage Your Subscription',
        privacy_policy_url: 'http://localhost:3001/privacy', // Placeholder
        terms_of_service_url: 'http://localhost:3001/terms', // Placeholder
      },
      features: {
        payment_method_update: {
          enabled: true,
        },
        invoice_history: {
          enabled: true,
        },
        subscription_cancel: {
          enabled: true,
          mode: 'at_period_end',
        },
      },
      default_return_url: 'http://localhost:3001/dashboard',
    });

    log('✅ Customer Portal configured successfully!', 'green');
    log(`   Configuration ID: ${portalConfig.id}`, 'blue');
    log(`   Default return URL: ${portalConfig.default_return_url}`, 'blue');
    
    return portalConfig;
    
  } catch (error) {
    log(`❌ Error configuring portal: ${error.message}`, 'red');
    
    if (error.code === 'api_key_invalid') {
      log('💡 Check your STRIPE_SECRET_KEY in .env.local', 'yellow');
    }
    
    throw error;
  }
}

async function testPortalSession() {
  log('\n🧪 Testing portal session creation...', 'cyan');
  
  try {
    // Create a test customer first
    const customer = await stripe.customers.create({
      email: 'test@example.com',
      name: 'Test Customer',
    });
    
    log(`✅ Test customer created: ${customer.id}`, 'green');
    
    // Try to create a portal session
    const session = await stripe.billingPortal.sessions.create({
      customer: customer.id,
      return_url: 'http://localhost:3001/dashboard',
    });
    
    log('✅ Portal session created successfully!', 'green');
    log(`   Session URL: ${session.url}`, 'blue');
    
    // Clean up test customer
    await stripe.customers.del(customer.id);
    log('🧹 Test customer cleaned up', 'yellow');
    
    return true;
    
  } catch (error) {
    log(`❌ Portal session test failed: ${error.message}`, 'red');
    return false;
  }
}

async function main() {
  log('🎯 Stripe Customer Portal Auto-Configuration', 'cyan');
  log('===========================================', 'cyan');
  
  try {
    // Configure the portal
    await configureCustomerPortal();
    
    // Test the configuration
    const testPassed = await testPortalSession();
    
    log('\n📊 CONFIGURATION SUMMARY', 'cyan');
    log('========================', 'cyan');
    log(`Portal Configuration: ✅ COMPLETE`, 'green');
    log(`Portal Session Test: ${testPassed ? '✅ PASS' : '❌ FAIL'}`, testPassed ? 'green' : 'red');
    
    if (testPassed) {
      log('\n🎉 Success! Your billing portal is now ready to use.', 'green');
      log('💡 You can now test the "Manage Billing" button in your dashboard.', 'yellow');
    } else {
      log('\n⚠️  Portal configured but testing failed. Check the error above.', 'yellow');
    }
    
  } catch (error) {
    log('\n❌ Configuration failed. Please check your Stripe setup.', 'red');
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  main();
}

module.exports = { configureCustomerPortal, testPortalSession };