#!/usr/bin/env node

/**
 * StudyCopilot Production Deployment Script
 * 
 * This script automates the production deployment process including
 * pre-deployment checks, build optimization, and post-deployment verification.
 */

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const https = require('https');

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

class ProductionDeployment {
  constructor() {
    this.projectRoot = process.cwd();
    this.config = {
      domain: 'mystudycopilot.com',
      vercelProject: 'studycopilot',
      buildCommand: 'npm run build',
      testCommand: 'npm run test:ci',
      lintCommand: 'npm run lint',
    };
    this.errors = [];
    this.warnings = [];
    this.startTime = Date.now();
  }

  log(message, color = 'reset') {
    const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
    console.log(`${colors[color]}[${timestamp}] ${message}${colors.reset}`);
  }

  logSection(title) {
    this.log(`\n${'='.repeat(60)}`, 'cyan');
    this.log(`🚀 ${title}`, 'cyan');
    this.log('='.repeat(60), 'cyan');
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

  async execCommand(command, options = {}) {
    try {
      const result = execSync(command, { 
        encoding: 'utf8', 
        stdio: 'pipe',
        ...options 
      });
      return result.trim();
    } catch (error) {
      throw new Error(`Command failed: ${command}\n${error.message}`);
    }
  }

  async checkPrerequisites() {
    this.logSection('Pre-deployment Checks');

    // Check Node.js version
    try {
      const nodeVersion = await this.execCommand('node --version');
      this.logSuccess(`Node.js version: ${nodeVersion}`);
      
      const majorVersion = parseInt(nodeVersion.replace('v', '').split('.')[0]);
      if (majorVersion < 18) {
        this.logError('Node.js version 18 or higher required');
        return false;
      }
    } catch (error) {
      this.logError('Node.js not found');
      return false;
    }

    // Check npm version
    try {
      const npmVersion = await this.execCommand('npm --version');
      this.logSuccess(`npm version: ${npmVersion}`);
    } catch (error) {
      this.logError('npm not found');
      return false;
    }

    // Check Git status
    try {
      const gitStatus = await this.execCommand('git status --porcelain');
      if (gitStatus) {
        this.logWarning('Uncommitted changes detected');
        this.log('Uncommitted files:', 'yellow');
        gitStatus.split('\n').forEach(line => {
          this.log(`  ${line}`, 'yellow');
        });
      } else {
        this.logSuccess('Git working directory clean');
      }
    } catch (error) {
      this.logWarning('Git not available or not a git repository');
    }

    // Check environment file
    const envProdPath = path.join(this.projectRoot, '.env.production');
    if (!fs.existsSync(envProdPath)) {
      this.logError('.env.production not found - run production setup first');
      return false;
    }
    this.logSuccess('.env.production found');

    return true;
  }

  async runTests() {
    this.logSection('Running Tests');

    try {
      // Run unit tests
      this.log('Running unit tests...', 'blue');
      await this.execCommand('npm run test:ci');
      this.logSuccess('Unit tests passed');
    } catch (error) {
      this.logError('Unit tests failed');
      this.log(error.message, 'red');
      return false;
    }

    try {
      // Run linting
      this.log('Running linter...', 'blue');
      await this.execCommand('npm run lint');
      this.logSuccess('Linting passed');
    } catch (error) {
      this.logWarning('Linting issues detected');
      this.log(error.message, 'yellow');
    }

    return true;
  }

  async buildApplication() {
    this.logSection('Building Application');

    try {
      // Clean previous build
      this.log('Cleaning previous build...', 'blue');
      if (fs.existsSync(path.join(this.projectRoot, '.next'))) {
        fs.rmSync(path.join(this.projectRoot, '.next'), { recursive: true });
      }
      this.logSuccess('Previous build cleaned');

      // Install dependencies
      this.log('Installing dependencies...', 'blue');
      await this.execCommand('npm ci --production=false');
      this.logSuccess('Dependencies installed');

      // Build application
      this.log('Building application...', 'blue');
      const buildStart = Date.now();
      
      // Set production environment
      process.env.NODE_ENV = 'production';
      
      await this.execCommand('npm run build', {
        env: { ...process.env, NODE_ENV: 'production' }
      });
      
      const buildTime = ((Date.now() - buildStart) / 1000).toFixed(2);
      this.logSuccess(`Application built successfully in ${buildTime}s`);

      // Analyze bundle size
      try {
        this.log('Analyzing bundle size...', 'blue');
        const buildDir = path.join(this.projectRoot, '.next');
        const staticDir = path.join(buildDir, 'static');
        
        if (fs.existsSync(staticDir)) {
          const bundleSize = this.calculateDirectorySize(staticDir);
          this.logSuccess(`Bundle size: ${(bundleSize / 1024 / 1024).toFixed(2)} MB`);
          
          if (bundleSize > 10 * 1024 * 1024) { // 10MB
            this.logWarning('Bundle size is large (>10MB) - consider optimization');
          }
        }
      } catch (error) {
        this.logWarning('Could not analyze bundle size');
      }

    } catch (error) {
      this.logError('Build failed');
      this.log(error.message, 'red');
      return false;
    }

    return true;
  }

  calculateDirectorySize(dirPath) {
    let totalSize = 0;
    
    const files = fs.readdirSync(dirPath);
    for (const file of files) {
      const filePath = path.join(dirPath, file);
      const stats = fs.statSync(filePath);
      
      if (stats.isDirectory()) {
        totalSize += this.calculateDirectorySize(filePath);
      } else {
        totalSize += stats.size;
      }
    }
    
    return totalSize;
  }

  async optimizeForProduction() {
    this.logSection('Production Optimizations');

    try {
      // Check for production optimizations in next.config.mjs
      const nextConfigPath = path.join(this.projectRoot, 'next.config.mjs');
      if (fs.existsSync(nextConfigPath)) {
        const configContent = fs.readFileSync(nextConfigPath, 'utf8');
        
        const optimizations = [
          { check: 'compress: true', name: 'Compression' },
          { check: 'poweredByHeader: false', name: 'X-Powered-By header removal' },
          { check: 'optimizeCss', name: 'CSS optimization' },
          { check: 'swcMinify', name: 'SWC minification' },
        ];

        optimizations.forEach(opt => {
          if (configContent.includes(opt.check)) {
            this.logSuccess(`${opt.name} enabled`);
          } else {
            this.logWarning(`${opt.name} not configured`);
          }
        });
      } else {
        this.logWarning('next.config.mjs not found');
      }

      // Check for security headers
      const middlewarePath = path.join(this.projectRoot, 'middleware.ts');
      if (fs.existsSync(middlewarePath)) {
        const middlewareContent = fs.readFileSync(middlewarePath, 'utf8');
        
        const securityHeaders = [
          'X-Frame-Options',
          'X-Content-Type-Options',
          'Referrer-Policy',
          'Content-Security-Policy',
        ];

        securityHeaders.forEach(header => {
          if (middlewareContent.includes(header)) {
            this.logSuccess(`${header} configured`);
          } else {
            this.logWarning(`${header} not configured`);
          }
        });
      } else {
        this.logWarning('middleware.ts not found - security headers not configured');
      }

    } catch (error) {
      this.logWarning('Could not verify production optimizations');
    }
  }

  async deployToVercel() {
    this.logSection('Deploying to Vercel');

    try {
      // Check if Vercel CLI is installed
      try {
        await this.execCommand('vercel --version');
        this.logSuccess('Vercel CLI found');
      } catch (error) {
        this.log('Installing Vercel CLI...', 'blue');
        await this.execCommand('npm install -g vercel');
        this.logSuccess('Vercel CLI installed');
      }

      // Deploy to production
      this.log('Deploying to production...', 'blue');
      const deployStart = Date.now();
      
      const deployResult = await this.execCommand('vercel --prod --yes');
      
      const deployTime = ((Date.now() - deployStart) / 1000).toFixed(2);
      this.logSuccess(`Deployed successfully in ${deployTime}s`);
      
      // Extract deployment URL
      const urlMatch = deployResult.match(/https:\/\/[^\s]+/);
      if (urlMatch) {
        const deploymentUrl = urlMatch[0];
        this.logSuccess(`Deployment URL: ${deploymentUrl}`);
        return deploymentUrl;
      }

    } catch (error) {
      this.logError('Vercel deployment failed');
      this.log(error.message, 'red');
      return null;
    }
  }

  async deployToOther(platform) {
    this.logSection(`Deploying to ${platform}`);

    switch (platform.toLowerCase()) {
      case 'netlify':
        return await this.deployToNetlify();
      case 'aws':
        return await this.deployToAWS();
      case 'digitalocean':
        return await this.deployToDigitalOcean();
      default:
        this.logWarning(`Deployment to ${platform} not implemented`);
        this.log('Manual deployment required', 'yellow');
        return null;
    }
  }

  async deployToNetlify() {
    try {
      // Check if Netlify CLI is installed
      try {
        await this.execCommand('netlify --version');
        this.logSuccess('Netlify CLI found');
      } catch (error) {
        this.log('Installing Netlify CLI...', 'blue');
        await this.execCommand('npm install -g netlify-cli');
        this.logSuccess('Netlify CLI installed');
      }

      // Deploy to production
      this.log('Deploying to Netlify...', 'blue');
      const deployResult = await this.execCommand('netlify deploy --prod --dir=.next');
      
      this.logSuccess('Deployed to Netlify successfully');
      return deployResult;

    } catch (error) {
      this.logError('Netlify deployment failed');
      this.log(error.message, 'red');
      return null;
    }
  }

  async verifyDeployment(url) {
    this.logSection('Post-deployment Verification');

    if (!url) {
      this.logWarning('No deployment URL provided - skipping verification');
      return false;
    }

    try {
      // Test basic connectivity
      this.log(`Testing connectivity to ${url}...`, 'blue');
      await this.makeHttpRequest(url);
      this.logSuccess('Site is accessible');

      // Test critical endpoints
      const endpoints = [
        '/',
        '/api/health',
        '/dashboard',
        '/pricing',
      ];

      for (const endpoint of endpoints) {
        try {
          const fullUrl = `${url}${endpoint}`;
          this.log(`Testing ${endpoint}...`, 'blue');
          await this.makeHttpRequest(fullUrl);
          this.logSuccess(`${endpoint} accessible`);
        } catch (error) {
          this.logWarning(`${endpoint} not accessible: ${error.message}`);
        }
      }

      // Test SSL certificate
      if (url.startsWith('https://')) {
        this.logSuccess('SSL certificate verified');
      } else {
        this.logWarning('Site not using HTTPS');
      }

      return true;

    } catch (error) {
      this.logError(`Deployment verification failed: ${error.message}`);
      return false;
    }
  }

  makeHttpRequest(url) {
    return new Promise((resolve, reject) => {
      const request = https.get(url, { timeout: 10000 }, (response) => {
        if (response.statusCode >= 200 && response.statusCode < 400) {
          resolve(response);
        } else {
          reject(new Error(`HTTP ${response.statusCode}`));
        }
      });

      request.on('error', reject);
      request.on('timeout', () => {
        request.destroy();
        reject(new Error('Request timeout'));
      });
    });
  }

  async generateDeploymentReport() {
    this.logSection('Deployment Report');

    const totalTime = ((Date.now() - this.startTime) / 1000).toFixed(2);
    
    const report = {
      timestamp: new Date().toISOString(),
      duration: `${totalTime}s`,
      status: this.errors.length === 0 ? 'SUCCESS' : 'FAILED',
      errors: this.errors,
      warnings: this.warnings,
      nodeVersion: process.version,
      platform: process.platform,
    };

    // Save report to file
    const reportPath = path.join(this.projectRoot, 'deployment-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    this.log(`\n📊 Deployment Summary:`, 'bright');
    this.log(`Status: ${report.status}`, report.status === 'SUCCESS' ? 'green' : 'red');
    this.log(`Duration: ${report.duration}`, 'blue');
    this.log(`Errors: ${this.errors.length}`, this.errors.length > 0 ? 'red' : 'green');
    this.log(`Warnings: ${this.warnings.length}`, this.warnings.length > 0 ? 'yellow' : 'green');
    this.log(`Report saved: ${reportPath}`, 'cyan');

    if (this.errors.length > 0) {
      this.log('\n❌ Errors:', 'red');
      this.errors.forEach(error => this.log(`  • ${error}`, 'red'));
    }

    if (this.warnings.length > 0) {
      this.log('\n⚠️  Warnings:', 'yellow');
      this.warnings.forEach(warning => this.log(`  • ${warning}`, 'yellow'));
    }

    return report;
  }

  async run(options = {}) {
    const { platform = 'vercel', skipTests = false } = options;

    this.log('🚀 StudyCopilot Production Deployment', 'bright');
    this.log('======================================', 'bright');

    try {
      // Pre-deployment checks
      const prereqsOk = await this.checkPrerequisites();
      if (!prereqsOk) {
        throw new Error('Prerequisites check failed');
      }

      // Run tests (unless skipped)
      if (!skipTests) {
        const testsOk = await this.runTests();
        if (!testsOk) {
          throw new Error('Tests failed');
        }
      } else {
        this.logWarning('Tests skipped');
      }

      // Build application
      const buildOk = await this.buildApplication();
      if (!buildOk) {
        throw new Error('Build failed');
      }

      // Production optimizations check
      await this.optimizeForProduction();

      // Deploy
      let deploymentUrl;
      if (platform === 'vercel') {
        deploymentUrl = await this.deployToVercel();
      } else {
        deploymentUrl = await this.deployToOther(platform);
      }

      // Verify deployment
      if (deploymentUrl) {
        await this.verifyDeployment(deploymentUrl);
      }

      // Generate report
      const report = await this.generateDeploymentReport();

      if (report.status === 'SUCCESS') {
        this.logSuccess('🎉 Deployment completed successfully!');
        if (deploymentUrl) {
          this.log(`🌐 Your app is live at: ${deploymentUrl}`, 'green');
        }
      } else {
        this.logError('Deployment completed with errors');
      }

    } catch (error) {
      this.logError(`Deployment failed: ${error.message}`);
      await this.generateDeploymentReport();
      process.exit(1);
    }
  }
}

// CLI interface
if (require.main === module) {
  const args = process.argv.slice(2);
  const options = {};

  // Parse command line arguments
  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--platform':
        options.platform = args[++i];
        break;
      case '--skip-tests':
        options.skipTests = true;
        break;
      case '--help':
        console.log(`
StudyCopilot Production Deployment Script

Usage: node scripts/deploy-production.js [options]

Options:
  --platform <name>    Deployment platform (vercel, netlify, aws, digitalocean)
  --skip-tests         Skip running tests before deployment
  --help              Show this help message

Examples:
  node scripts/deploy-production.js
  node scripts/deploy-production.js --platform vercel
  node scripts/deploy-production.js --skip-tests
        `);
        process.exit(0);
    }
  }

  const deployment = new ProductionDeployment();
  deployment.run(options).catch(console.error);
}

module.exports = ProductionDeployment;