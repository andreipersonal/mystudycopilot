#!/usr/bin/env node

/**
 * Environment Variable Validation Script
 * Validates that all required environment variables are present and properly formatted
 */

const fs = require('fs');
const path = require('path');

// Required environment variables for different environments
const REQUIRED_VARS = {
  development: [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'NEXT_PUBLIC_APP_URL',
    'OPENROUTER_API_KEY',
    'AI_MODEL',
    'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY',
    'STRIPE_SECRET_KEY'
  ],
  production: [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'NEXT_PUBLIC_APP_URL',
    // NextAuth removed - using Supabase Auth only
    // 'NEXTAUTH_URL',
    // 'NEXTAUTH_SECRET',
    'OPENROUTER_API_KEY',
    'AI_MODEL',
    'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY',
    'STRIPE_SECRET_KEY',
    'STRIPE_WEBHOOK_SECRET',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'NODE_ENV'
  ]
};

// Validation patterns
const VALIDATION_PATTERNS = {
  'NEXT_PUBLIC_SUPABASE_URL': /^https:\/\/[a-zA-Z0-9-]+\.supabase\.co$/,
  'NEXT_PUBLIC_SUPABASE_ANON_KEY': /^eyJ[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/,
  'SUPABASE_SERVICE_ROLE_KEY': /^eyJ[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/,
  'NEXT_PUBLIC_APP_URL': /^https?:\/\/.+/,
  // NextAuth patterns removed - using Supabase Auth only
  // 'NEXTAUTH_URL': /^https?:\/\/.+/,
  // 'NEXTAUTH_SECRET': /^.{32,}$/,
  'OPENROUTER_API_KEY': /^sk-or-v1-[a-f0-9]{64}$/,
  'OPENAI_API_KEY': /^sk-or-v1-[a-f0-9]{64}$/,
  'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY': /^pk_(test|live)_[a-zA-Z0-9]{99}$/,
  'STRIPE_SECRET_KEY': /^sk_(test|live)_[a-zA-Z0-9]{99}$/,
  'STRIPE_WEBHOOK_SECRET': /^whsec_[a-zA-Z0-9]+$/,
  'GOOGLE_CLIENT_ID': /^.+\.apps\.googleusercontent\.com$/,
  'GOOGLE_CLIENT_SECRET': /^.+$/,
  'NODE_ENV': /^(development|production|test)$/
}

function validateEnvironment(env = 'development') {
  console.log(`🔍 Validating ${env} environment variables...`);
  
  const requiredVars = REQUIRED_VARS[env];
  const errors = [];
  const warnings = [];
  
  // Check for missing variables
  for (const varName of requiredVars) {
    const value = process.env[varName];
    
    if (!value) {
      errors.push(`❌ Missing required variable: ${varName}`);
      continue;
    }
    
    // Validate format if pattern exists
    const pattern = VALIDATION_PATTERNS[varName];
    if (pattern && !pattern.test(value)) {
      errors.push(`❌ Invalid format for ${varName}: ${value.substring(0, 20)}...`);
    }
  }
  
  // Check for potentially insecure values
  if (env === 'production') {
    // Additional validation for specific variables
    if (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY.length < 100) {
      warnings.push(`⚠️  SUPABASE_SERVICE_ROLE_KEY seems too short`);
    }
    
    // NextAuth validation removed - using Supabase Auth only
    // if (process.env.NEXTAUTH_SECRET && process.env.NEXTAUTH_SECRET.length < 32) {
    //   warnings.push(`⚠️  NEXTAUTH_SECRET should be at least 32 characters long`);
    // }
    
    if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.includes('test')) {
      warnings.push(`⚠️  Using test Stripe keys in production environment`);
    }
  }
  
  // Display results
  if (errors.length === 0) {
    console.log(`✅ All required environment variables are present and valid`);
  } else {
    console.log(`\n❌ Environment validation failed:`);
    errors.forEach(error => console.log(error));
  }
  
  if (warnings.length > 0) {
    console.log(`\n⚠️  Warnings:`);
    warnings.forEach(warning => console.log(warning));
  }
  
  return errors.length === 0;
}

function checkEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    console.log(`❌ Environment file not found: ${filePath}`);
    return false;
  }
  
  console.log(`✅ Environment file found: ${filePath}`);
  return true;
}

// Main execution
function main() {
  const env = process.env.NODE_ENV || 'development';
  const envFile = env === 'production' ? '.env.production' : '.env.local';
  const envPath = path.join(process.cwd(), envFile);
  
  console.log(`🚀 StudyCopilot Environment Validation`);
  console.log(`Environment: ${env}`);
  console.log(`Config file: ${envFile}\n`);
  
  // Check if env file exists
  if (!checkEnvFile(envPath)) {
    console.log(`\n💡 Create ${envFile} from .env.example template`);
    process.exit(1);
  }
  
  // Load environment variables from file
  require('dotenv').config({ path: envPath });
  
  // Validate environment
  const isValid = validateEnvironment(env);
  
  if (!isValid) {
    console.log(`\n💡 Please check your ${envFile} file and ensure all required variables are set`);
    process.exit(1);
  }
  
  console.log(`\n🎉 Environment validation passed!`);
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { validateEnvironment, checkEnvFile };