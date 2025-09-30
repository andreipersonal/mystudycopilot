#!/usr/bin/env node

/**
 * StudyCopilot Production Setup Script
 * 
 * This script helps automate the production deployment setup process
 * including environment validation, security checks, and deployment preparation.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ANSI color codes for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

class ProductionSetup {
  constructor() {
    this.projectRoot = process.cwd();
    this.envExamplePath = path.join(this.projectRoot, '.env.example');
    this.envProductionPath = path.join(this.projectRoot, '.env.production');
    this.errors = [];
    this.warnings = [];
  }

  log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
  }

  logSection(title) {
    this.log(`\n${'='.repeat(50)}`, 'cyan');
    this.log(`🚀 ${title}`, 'cyan');
    this.log('='.repeat(50), 'cyan');
  }

  logSuccess(message) {
    this.log(`✅ ${message}`, 'green');
  }

  logWarning(message) {
    this.log(`⚠️  ${message}`, 'yellow');
    this.warnings.push(message);
  }

  logError(message) {
    this.log(`❌ ${message}`, 'red');
    this.errors.push(message);
  }

  generateSecureSecret(length = 32) {
    return crypto.randomBytes(length).toString('hex');
  }

  async validateEnvironment() {
    this.logSection('Environment Validation');

    // Check if .env.example exists
    if (!fs.existsSync(this.envExamplePath)) {
      this.logError('.env.example file not found');
      return false;
    }

    this.logSuccess('.env.example file found');

    // Read environment template
    const envExample = fs.readFileSync(this.envExamplePath, 'utf8');
    const requiredVars = this.extractRequiredVars(envExample);

    this.log(`\nFound ${requiredVars.length} required environment variables:`, 'blue');
    requiredVars.forEach(varName => {
      this.log(`  • ${varName}`, 'blue');
    });

    return true;
  }

  extractRequiredVars(envContent) {
    const lines = envContent.split('\n');
    const vars = [];

    lines.forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const varName = trimmed.split('=')[0];
        if (varName && !varName.startsWith('#')) {
          vars.push(varName);
        }
      }
    });

    return vars;
  }

  async createProductionEnv() {
    this.logSection('Production Environment Setup');

    if (fs.existsSync(this.envProductionPath)) {
      this.logWarning('.env.production already exists - backing up');
      const backupPath = `${this.envProductionPath}.backup.${Date.now()}`;
      fs.copyFileSync(this.envProductionPath, backupPath);
      this.log(`Backup created: ${backupPath}`, 'yellow');
    }

    // Read template
    const envExample = fs.readFileSync(this.envExamplePath, 'utf8');
    let productionEnv = envExample;

    // Replace development-specific values
    const replacements = {
      'NODE_ENV=development': 'NODE_ENV=production',
      'http://localhost:3000': 'https://studycopilot.com',
      'http://localhost:3001': 'https://studycopilot.com',
      'your-nextauth-secret-min-32-chars': this.generateSecureSecret(32),
    };

    Object.entries(replacements).forEach(([search, replace]) => {
      productionEnv = productionEnv.replace(new RegExp(search, 'g'), replace);
    });

    // Add production-specific variables
    const productionAdditions = `

# Production-specific configurations
NEXT_PUBLIC_APP_VERSION=1.0.0
NEXT_PUBLIC_ENVIRONMENT=production

# Security Headers
NEXT_PUBLIC_CSP_NONCE=${this.generateSecureSecret(16)}

# Monitoring
NEXT_PUBLIC_SENTRY_ENVIRONMENT=production
NEXT_PUBLIC_ANALYTICS_ENVIRONMENT=production

# Performance
NEXT_PUBLIC_CDN_URL=https://cdn.studycopilot.com
`;

    productionEnv += productionAdditions;

    // Write production environment file
    fs.writeFileSync(this.envProductionPath, productionEnv);
    this.logSuccess('.env.production created successfully');

    this.log('\n📝 Manual configuration required for:', 'yellow');
    this.log('  • NEXT_PUBLIC_SUPABASE_URL (production project URL)', 'yellow');
    this.log('  • NEXT_PUBLIC_SUPABASE_ANON_KEY (production anon key)', 'yellow');
    this.log('  • SUPABASE_SERVICE_ROLE_KEY (production service role)', 'yellow');
    this.log('  • NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY (live publishable key)', 'yellow');
    this.log('  • STRIPE_SECRET_KEY (live secret key)', 'yellow');
    this.log('  • STRIPE_WEBHOOK_SECRET (production webhook secret)', 'yellow');
    this.log('  • OPENROUTER_API_KEY (production API key)', 'yellow');
    this.log('  • OPENAI_API_KEY (production API key)', 'yellow');
    this.log('  • SENTRY_DSN (production Sentry DSN)', 'yellow');
  }

  async validateProductionConfig() {
    this.logSection('Production Configuration Validation');

    if (!fs.existsSync(this.envProductionPath)) {
      this.logError('.env.production not found - run setup first');
      return false;
    }

    const envContent = fs.readFileSync(this.envProductionPath, 'utf8');
    const lines = envContent.split('\n');
    const config = {};

    lines.forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const [key, ...valueParts] = trimmed.split('=');
        const value = valueParts.join('=');
        config[key] = value;
      }
    });

    // Validate critical configurations
    const criticalVars = [
      'NODE_ENV',
      'NEXT_PUBLIC_APP_URL',
      'NEXT_PUBLIC_SUPABASE_URL',
      'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      'SUPABASE_SERVICE_ROLE_KEY',
      'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY',
      'STRIPE_SECRET_KEY',
    ];

    let allValid = true;

    criticalVars.forEach(varName => {
      const value = config[varName];
      if (!value || value.startsWith('your-') || value.includes('localhost')) {
        this.logError(`${varName} not properly configured`);
        allValid = false;
      } else {
        this.logSuccess(`${varName} configured`);
      }
    });

    // Validate URLs
    if (config.NEXT_PUBLIC_APP_URL && !config.NEXT_PUBLIC_APP_URL.startsWith('https://')) {
      this.logError('NEXT_PUBLIC_APP_URL must use HTTPS in production');
      allValid = false;
    }

    // Validate Stripe keys
    if (config.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY && !config.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY.startsWith('pk_live_')) {
      this.logWarning('Using test Stripe publishable key in production');
    }

    if (config.STRIPE_SECRET_KEY && !config.STRIPE_SECRET_KEY.startsWith('sk_live_')) {
      this.logWarning('Using test Stripe secret key in production');
    }

    return allValid;
  }

  async generateSecurityChecklist() {
    this.logSection('Security Checklist');

    const securityItems = [
      'Enable Supabase RLS (Row Level Security) policies',
      'Configure CORS for production domain only',
      'Set up rate limiting (100 requests/minute per IP)',
      'Enable CSP (Content Security Policy) headers',
      'Configure secure session cookies (httpOnly, secure, sameSite)',
      'Set up DDoS protection (Cloudflare or similar)',
      'Enable HSTS (HTTP Strict Transport Security)',
      'Configure proper error handling (no sensitive data in errors)',
      'Set up automated security scanning',
      'Enable audit logging for sensitive operations',
      'Configure backup encryption',
      'Set up intrusion detection',
    ];

    this.log('\n📋 Security Implementation Checklist:', 'magenta');
    securityItems.forEach((item, index) => {
      this.log(`  ${index + 1}. [ ] ${item}`, 'magenta');
    });
  }

  async generateDeploymentChecklist() {
    this.logSection('Deployment Checklist');

    const deploymentItems = [
      'Domain purchased and DNS configured',
      'SSL certificate installed and verified',
      'Production database created and migrated',
      'Environment variables configured on hosting platform',
      'CI/CD pipeline set up and tested',
      'Monitoring and alerting configured',
      'Error tracking (Sentry) set up',
      'Analytics (Google Analytics) configured',
      'CDN configured for static assets',
      'Load balancing configured (if needed)',
      'Backup strategy implemented',
      'Disaster recovery plan documented',
    ];

    this.log('\n📋 Deployment Implementation Checklist:', 'blue');
    deploymentItems.forEach((item, index) => {
      this.log(`  ${index + 1}. [ ] ${item}`, 'blue');
    });
  }

  async generatePerformanceOptimizations() {
    this.logSection('Performance Optimization Guide');

    const optimizations = [
      'Enable Next.js production optimizations',
      'Configure image optimization (AVIF/WebP)',
      'Set up CDN for static assets',
      'Enable gzip/brotli compression',
      'Implement Redis caching for API responses',
      'Optimize database queries and indexes',
      'Enable browser caching headers',
      'Implement lazy loading for images and components',
      'Minimize bundle size (analyze with webpack-bundle-analyzer)',
      'Enable service worker for offline functionality',
      'Optimize Core Web Vitals (LCP, INP, CLS)',
      'Set up performance monitoring',
    ];

    this.log('\n⚡ Performance Optimization Tasks:', 'green');
    optimizations.forEach((item, index) => {
      this.log(`  ${index + 1}. [ ] ${item}`, 'green');
    });
  }

  async run() {
    this.log('🎯 StudyCopilot Production Setup', 'bright');
    this.log('=====================================', 'bright');

    try {
      // Validate environment
      const envValid = await this.validateEnvironment();
      if (!envValid) {
        throw new Error('Environment validation failed');
      }

      // Create production environment
      await this.createProductionEnv();

      // Validate production config
      await this.validateProductionConfig();

      // Generate checklists
      await this.generateSecurityChecklist();
      await this.generateDeploymentChecklist();
      await this.generatePerformanceOptimizations();

      // Summary
      this.logSection('Setup Summary');

      if (this.errors.length === 0) {
        this.logSuccess('Production setup completed successfully!');
      } else {
        this.logError(`Setup completed with ${this.errors.length} errors`);
        this.log('\nErrors to resolve:', 'red');
        this.errors.forEach(error => this.log(`  • ${error}`, 'red'));
      }

      if (this.warnings.length > 0) {
        this.log(`\nWarnings (${this.warnings.length}):`, 'yellow');
        this.warnings.forEach(warning => this.log(`  • ${warning}`, 'yellow'));
      }

      this.log('\n📚 Next Steps:', 'cyan');
      this.log('1. Review and update .env.production with your actual credentials', 'cyan');
      this.log('2. Complete the security checklist items', 'cyan');
      this.log('3. Set up your hosting platform (Vercel/AWS/DigitalOcean)', 'cyan');
      this.log('4. Configure your domain and SSL certificates', 'cyan');
      this.log('5. Run deployment tests in staging environment', 'cyan');
      this.log('6. Deploy to production and monitor', 'cyan');

    } catch (error) {
      this.logError(`Setup failed: ${error.message}`);
      process.exit(1);
    }
  }
}

// Run the setup if called directly
if (require.main === module) {
  const setup = new ProductionSetup();
  setup.run().catch(console.error);
}

module.exports = ProductionSetup;