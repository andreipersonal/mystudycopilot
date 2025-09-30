#!/usr/bin/env node

/**
 * StudyCopilot Domain Setup Script
 * 
 * This script helps configure domain settings, DNS records, and SSL certificates
 * for production deployment of StudyCopilot.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const https = require('https');
const dns = require('dns').promises;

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

class DomainSetup {
  constructor() {
    this.projectRoot = process.cwd();
    this.errors = [];
    this.warnings = [];
  }

  log(message, color = 'reset') {
    const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
    console.log(`${colors[color]}[${timestamp}] ${message}${colors.reset}`);
  }

  logSection(title) {
    this.log(`\n${'='.repeat(60)}`, 'cyan');
    this.log(`🌐 ${title}`, 'cyan');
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

  async validateDomain(domain) {
    this.logSection(`Validating Domain: ${domain}`);

    try {
      // Check domain format
      const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9](?:\.[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9])*$/;
      if (!domainRegex.test(domain)) {
        this.logError('Invalid domain format');
        return false;
      }
      this.logSuccess('Domain format is valid');

      // Check DNS resolution
      try {
        const addresses = await dns.resolve4(domain);
        this.logSuccess(`Domain resolves to: ${addresses.join(', ')}`);
      } catch (error) {
        this.logWarning('Domain does not resolve yet (this is normal for new domains)');
      }

      // Check if domain is available for registration
      try {
        await this.checkDomainAvailability(domain);
      } catch (error) {
        this.logWarning('Could not check domain availability');
      }

      return true;

    } catch (error) {
      this.logError(`Domain validation failed: ${error.message}`);
      return false;
    }
  }

  async checkDomainAvailability(domain) {
    // This is a simplified check - in production, you'd use a proper WHOIS API
    try {
      const response = await this.makeHttpRequest(`https://${domain}`, { timeout: 5000 });
      this.logSuccess('Domain is already registered and active');
    } catch (error) {
      this.logWarning('Domain may not be registered or not responding');
    }
  }

  async generateDNSRecords(domain, platform = 'vercel') {
    this.logSection('DNS Configuration');

    const records = [];

    switch (platform.toLowerCase()) {
      case 'vercel':
        records.push(
          { type: 'A', name: '@', value: '76.76.19.19', ttl: 300 },
          { type: 'CNAME', name: 'www', value: 'cname.vercel-dns.com', ttl: 300 }
        );
        break;

      case 'netlify':
        records.push(
          { type: 'A', name: '@', value: '75.2.60.5', ttl: 300 },
          { type: 'CNAME', name: 'www', value: `${domain}.netlify.app`, ttl: 300 }
        );
        break;

      case 'aws':
        records.push(
          { type: 'A', name: '@', value: 'YOUR_CLOUDFRONT_IP', ttl: 300 },
          { type: 'CNAME', name: 'www', value: 'YOUR_CLOUDFRONT_DOMAIN', ttl: 300 }
        );
        break;

      case 'digitalocean':
        records.push(
          { type: 'A', name: '@', value: 'YOUR_DROPLET_IP', ttl: 300 },
          { type: 'CNAME', name: 'www', value: domain, ttl: 300 }
        );
        break;

      default:
        this.logWarning(`DNS records for ${platform} not predefined`);
        return [];
    }

    // Add common records
    records.push(
      { type: 'TXT', name: '@', value: 'v=spf1 include:_spf.google.com ~all', ttl: 300, description: 'SPF record for email' },
      { type: 'TXT', name: '_dmarc', value: 'v=DMARC1; p=quarantine; rua=mailto:dmarc@' + domain, ttl: 300, description: 'DMARC policy' }
    );

    this.log('Required DNS Records:', 'blue');
    this.log('==================', 'blue');
    
    records.forEach((record, index) => {
      this.log(`${index + 1}. ${record.type} Record:`, 'cyan');
      this.log(`   Name: ${record.name}`, 'white');
      this.log(`   Value: ${record.value}`, 'white');
      this.log(`   TTL: ${record.ttl}`, 'white');
      if (record.description) {
        this.log(`   Purpose: ${record.description}`, 'yellow');
      }
      this.log('');
    });

    // Save DNS records to file
    const dnsConfigPath = path.join(this.projectRoot, 'dns-config.json');
    fs.writeFileSync(dnsConfigPath, JSON.stringify({
      domain,
      platform,
      records,
      generatedAt: new Date().toISOString()
    }, null, 2));

    this.logSuccess(`DNS configuration saved to: ${dnsConfigPath}`);
    return records;
  }

  async checkDNSPropagation(domain, records) {
    this.logSection('DNS Propagation Check');

    const results = [];

    for (const record of records) {
      try {
        const recordName = record.name === '@' ? domain : `${record.name}.${domain}`;
        
        this.log(`Checking ${record.type} record for ${recordName}...`, 'blue');

        let resolved = false;
        
        switch (record.type) {
          case 'A':
            try {
              const addresses = await dns.resolve4(recordName);
              if (addresses.includes(record.value)) {
                this.logSuccess(`A record propagated: ${record.value}`);
                resolved = true;
              } else {
                this.logWarning(`A record not matching: expected ${record.value}, got ${addresses.join(', ')}`);
              }
            } catch (error) {
              this.logWarning(`A record not found for ${recordName}`);
            }
            break;

          case 'CNAME':
            try {
              const cnames = await dns.resolveCname(recordName);
              if (cnames.includes(record.value)) {
                this.logSuccess(`CNAME record propagated: ${record.value}`);
                resolved = true;
              } else {
                this.logWarning(`CNAME record not matching: expected ${record.value}, got ${cnames.join(', ')}`);
              }
            } catch (error) {
              this.logWarning(`CNAME record not found for ${recordName}`);
            }
            break;

          case 'TXT':
            try {
              const txtRecords = await dns.resolveTxt(recordName);
              const flatTxt = txtRecords.flat();
              if (flatTxt.some(txt => txt.includes(record.value.split(' ')[0]))) {
                this.logSuccess(`TXT record propagated`);
                resolved = true;
              } else {
                this.logWarning(`TXT record not found or not matching`);
              }
            } catch (error) {
              this.logWarning(`TXT record not found for ${recordName}`);
            }
            break;
        }

        results.push({
          type: record.type,
          name: recordName,
          expected: record.value,
          resolved
        });

      } catch (error) {
        this.logError(`Error checking ${record.type} record: ${error.message}`);
        results.push({
          type: record.type,
          name: record.name,
          expected: record.value,
          resolved: false,
          error: error.message
        });
      }
    }

    const propagatedCount = results.filter(r => r.resolved).length;
    const totalCount = results.length;

    this.log(`\nDNS Propagation Summary: ${propagatedCount}/${totalCount} records propagated`, 
      propagatedCount === totalCount ? 'green' : 'yellow');

    return results;
  }

  async checkSSLCertificate(domain) {
    this.logSection('SSL Certificate Check');

    try {
      const url = `https://${domain}`;
      this.log(`Checking SSL certificate for ${url}...`, 'blue');

      const response = await this.makeHttpRequest(url, { timeout: 10000 });
      
      // Get certificate info
      const cert = response.connection.getPeerCertificate();
      
      if (cert && cert.subject) {
        this.logSuccess('SSL certificate is valid');
        this.log(`Issued to: ${cert.subject.CN}`, 'green');
        this.log(`Issued by: ${cert.issuer.CN}`, 'green');
        this.log(`Valid from: ${cert.valid_from}`, 'green');
        this.log(`Valid to: ${cert.valid_to}`, 'green');

        // Check if certificate is expiring soon (within 30 days)
        const expiryDate = new Date(cert.valid_to);
        const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        
        if (expiryDate < thirtyDaysFromNow) {
          this.logWarning('SSL certificate expires within 30 days');
        }

        return true;
      } else {
        this.logWarning('Could not retrieve certificate information');
        return false;
      }

    } catch (error) {
      if (error.code === 'CERT_HAS_EXPIRED') {
        this.logError('SSL certificate has expired');
      } else if (error.code === 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY') {
        this.logError('SSL certificate chain is incomplete');
      } else if (error.code === 'ENOTFOUND') {
        this.logWarning('Domain not found - SSL certificate not yet available');
      } else {
        this.logError(`SSL certificate check failed: ${error.message}`);
      }
      return false;
    }
  }

  async setupCustomDomain(domain, platform) {
    this.logSection(`Setting up Custom Domain on ${platform}`);

    try {
      switch (platform.toLowerCase()) {
        case 'vercel':
          await this.setupVercelDomain(domain);
          break;
        case 'netlify':
          await this.setupNetlifyDomain(domain);
          break;
        case 'aws':
          await this.setupAWSDomain(domain);
          break;
        default:
          this.logWarning(`Automated domain setup for ${platform} not implemented`);
          this.generateManualInstructions(domain, platform);
      }
    } catch (error) {
      this.logError(`Domain setup failed: ${error.message}`);
      this.generateManualInstructions(domain, platform);
    }
  }

  async setupVercelDomain(domain) {
    try {
      // Check if Vercel CLI is available
      execSync('vercel --version', { stdio: 'pipe' });
      
      this.log('Adding domain to Vercel project...', 'blue');
      const result = execSync(`vercel domains add ${domain}`, { encoding: 'utf8' });
      
      this.logSuccess('Domain added to Vercel project');
      this.log(result, 'green');
      
    } catch (error) {
      if (error.message.includes('not found')) {
        this.logError('Vercel CLI not found - install with: npm install -g vercel');
      } else {
        throw error;
      }
    }
  }

  async setupNetlifyDomain(domain) {
    try {
      // Check if Netlify CLI is available
      execSync('netlify --version', { stdio: 'pipe' });
      
      this.log('Adding domain to Netlify site...', 'blue');
      const result = execSync(`netlify sites:update --domain ${domain}`, { encoding: 'utf8' });
      
      this.logSuccess('Domain added to Netlify site');
      this.log(result, 'green');
      
    } catch (error) {
      if (error.message.includes('not found')) {
        this.logError('Netlify CLI not found - install with: npm install -g netlify-cli');
      } else {
        throw error;
      }
    }
  }

  generateManualInstructions(domain, platform) {
    this.log('\n📋 Manual Setup Instructions:', 'yellow');
    this.log('============================', 'yellow');

    switch (platform.toLowerCase()) {
      case 'vercel':
        this.log('1. Go to https://vercel.com/dashboard', 'white');
        this.log('2. Select your project', 'white');
        this.log('3. Go to Settings > Domains', 'white');
        this.log(`4. Add domain: ${domain}`, 'white');
        this.log('5. Configure DNS records as shown above', 'white');
        break;

      case 'netlify':
        this.log('1. Go to https://app.netlify.com/', 'white');
        this.log('2. Select your site', 'white');
        this.log('3. Go to Site settings > Domain management', 'white');
        this.log(`4. Add custom domain: ${domain}`, 'white');
        this.log('5. Configure DNS records as shown above', 'white');
        break;

      case 'aws':
        this.log('1. Set up CloudFront distribution', 'white');
        this.log('2. Request SSL certificate in ACM', 'white');
        this.log('3. Configure Route 53 hosted zone', 'white');
        this.log('4. Update DNS records at your registrar', 'white');
        break;

      default:
        this.log(`1. Configure your ${platform} hosting service`, 'white');
        this.log('2. Add the custom domain in your hosting dashboard', 'white');
        this.log('3. Configure DNS records as shown above', 'white');
        this.log('4. Wait for DNS propagation (up to 48 hours)', 'white');
    }
  }

  makeHttpRequest(url, options = {}) {
    return new Promise((resolve, reject) => {
      const request = https.get(url, { timeout: options.timeout || 5000 }, (response) => {
        resolve(response);
      });

      request.on('error', reject);
      request.on('timeout', () => {
        request.destroy();
        reject(new Error('Request timeout'));
      });
    });
  }

  async generateDomainReport(domain, platform, dnsResults, sslValid) {
    const report = {
      domain,
      platform,
      timestamp: new Date().toISOString(),
      dns: {
        totalRecords: dnsResults.length,
        propagatedRecords: dnsResults.filter(r => r.resolved).length,
        records: dnsResults
      },
      ssl: {
        valid: sslValid,
        checked: true
      },
      errors: this.errors,
      warnings: this.warnings,
      status: this.errors.length === 0 ? 'SUCCESS' : 'NEEDS_ATTENTION'
    };

    const reportPath = path.join(this.projectRoot, `domain-setup-${domain}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    this.log(`\n📊 Domain Setup Report:`, 'bright');
    this.log(`Domain: ${domain}`, 'blue');
    this.log(`Platform: ${platform}`, 'blue');
    this.log(`DNS Records: ${report.dns.propagatedRecords}/${report.dns.totalRecords} propagated`, 
      report.dns.propagatedRecords === report.dns.totalRecords ? 'green' : 'yellow');
    this.log(`SSL Certificate: ${sslValid ? 'Valid' : 'Not Available'}`, sslValid ? 'green' : 'yellow');
    this.log(`Status: ${report.status}`, report.status === 'SUCCESS' ? 'green' : 'yellow');
    this.log(`Report saved: ${reportPath}`, 'cyan');

    return report;
  }

  async run(domain, platform = 'vercel') {
    this.log('🌐 StudyCopilot Domain Setup', 'bright');
    this.log('============================', 'bright');

    try {
      // Validate domain
      const domainValid = await this.validateDomain(domain);
      if (!domainValid) {
        throw new Error('Domain validation failed');
      }

      // Generate DNS records
      const dnsRecords = await this.generateDNSRecords(domain, platform);

      // Check DNS propagation
      const dnsResults = await this.checkDNSPropagation(domain, dnsRecords);

      // Check SSL certificate
      const sslValid = await this.checkSSLCertificate(domain);

      // Setup custom domain (if CLI tools available)
      await this.setupCustomDomain(domain, platform);

      // Generate report
      const report = await this.generateDomainReport(domain, platform, dnsResults, sslValid);

      if (report.status === 'SUCCESS') {
        this.logSuccess('🎉 Domain setup completed successfully!');
        this.log(`🌐 Your domain ${domain} is ready for production`, 'green');
      } else {
        this.logWarning('Domain setup completed with warnings - check the report for details');
      }

    } catch (error) {
      this.logError(`Domain setup failed: ${error.message}`);
      process.exit(1);
    }
  }
}

// CLI interface
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args.includes('--help')) {
    console.log(`
StudyCopilot Domain Setup Script

Usage: node scripts/domain-setup.js <domain> [platform]

Arguments:
  domain      Your custom domain (e.g., studycopilot.com)
  platform    Hosting platform (vercel, netlify, aws, digitalocean) [default: vercel]

Examples:
  node scripts/domain-setup.js studycopilot.com
  node scripts/domain-setup.js studycopilot.com vercel
  node scripts/domain-setup.js myapp.com netlify
    `);
    process.exit(0);
  }

  const domain = args[0];
  const platform = args[1] || 'vercel';

  const domainSetup = new DomainSetup();
  domainSetup.run(domain, platform).catch(console.error);
}

module.exports = DomainSetup;