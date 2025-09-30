#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

console.log('🔍 Environment Variables Verification');
console.log('=====================================\n');

// Environment variables to check
const requiredVars = {
  'NEXT_PUBLIC_SUPABASE_URL': {
    value: process.env.NEXT_PUBLIC_SUPABASE_URL,
    type: 'Supabase Project URL',
    validation: (val) => val && val.startsWith('https://') && val.includes('.supabase.co')
  },
  'NEXT_PUBLIC_SUPABASE_ANON_KEY': {
    value: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    type: 'Supabase Anonymous Key',
    validation: (val) => val && val.startsWith('eyJ') && val.length > 100
  },
  'SUPABASE_SERVICE_ROLE_KEY': {
    value: process.env.SUPABASE_SERVICE_ROLE_KEY,
    type: 'Supabase Service Role Key',
    validation: (val) => val && val.startsWith('eyJ') && val.length > 100
  },
  'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY': {
    value: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    type: 'Stripe Publishable Key',
    validation: (val) => val && (val.startsWith('pk_test_') || val.startsWith('pk_live_'))
  },
  'STRIPE_SECRET_KEY': {
    value: process.env.STRIPE_SECRET_KEY,
    type: 'Stripe Secret Key',
    validation: (val) => val && (val.startsWith('sk_test_') || val.startsWith('sk_live_'))
  }
};

let allValid = true;
let errors = [];
let warnings = [];

// Check each environment variable
for (const [key, config] of Object.entries(requiredVars)) {
  const { value, type, validation } = config;
  
  if (!value) {
    console.log(`❌ ${key}: Missing`);
    errors.push(`${key} is missing`);
    allValid = false;
  } else if (!validation(value)) {
    console.log(`❌ ${key}: Invalid format`);
    errors.push(`${key} has invalid format`);
    allValid = false;
  } else {
    console.log(`✅ ${key}: Valid`);
    
    // Check if using test keys in what might be production
    if (key.includes('STRIPE') && value.includes('_test_')) {
      warnings.push(`${key} is using test credentials`);
    }
  }
}

console.log('\n📊 Summary:');
console.log('===========');

if (allValid) {
  console.log('✅ All required environment variables are properly configured!');
} else {
  console.log(`❌ Found ${errors.length} configuration errors:`);
  errors.forEach(error => console.log(`   • ${error}`));
}

if (warnings.length > 0) {
  console.log(`\n⚠️  Warnings (${warnings.length}):`);
  warnings.forEach(warning => console.log(`   • ${warning}`));
}

// Test Supabase connection
async function testSupabaseConnection() {
  console.log('\n🔗 Testing Supabase Connection...');
  
  try {
    const { createClient } = require('@supabase/supabase-js');
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
    
    // Test connection with a simple query
    const { data, error } = await supabase.from('profiles').select('count').limit(1);
    
    if (error && error.code !== 'PGRST116') { // PGRST116 is "relation does not exist" which is fine
      console.log(`❌ Supabase connection failed: ${error.message}`);
      return false;
    } else {
      console.log('✅ Supabase connection successful');
      return true;
    }
  } catch (error) {
    console.log(`❌ Supabase connection error: ${error.message}`);
    return false;
  }
}

// Test Stripe connection
async function testStripeConnection() {
  console.log('\n💳 Testing Stripe Connection...');
  
  try {
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    
    // Test connection by retrieving account info
    const account = await stripe.accounts.retrieve();
    console.log(`✅ Stripe connection successful (Account: ${account.id})`);
    
    // Check if account is activated
    if (!account.charges_enabled) {
      console.log('⚠️  Stripe account is not fully activated for charges');
    }
    
    return true;
  } catch (error) {
    console.log(`❌ Stripe connection failed: ${error.message}`);
    return false;
  }
}

// Main execution
async function main() {
  if (!allValid) {
    console.log('\n❌ Cannot test connections due to configuration errors.');
    process.exit(1);
  }
  
  const supabaseOk = await testSupabaseConnection();
  const stripeOk = await testStripeConnection();
  
  console.log('\n🎯 Final Status:');
  console.log('================');
  
  if (supabaseOk && stripeOk) {
    console.log('🎉 All services are properly configured and connected!');
    console.log('\n✅ Your environment is ready for development and testing.');
    
    if (warnings.length > 0) {
      console.log('\n📝 For production deployment:');
      console.log('   • Replace test Stripe keys with live keys');
      console.log('   • Consider creating a separate production Supabase project');
    }
  } else {
    console.log('❌ Some services failed connection tests.');
    console.log('   Please check your credentials and try again.');
  }
}

// Run the verification
main().catch(console.error);