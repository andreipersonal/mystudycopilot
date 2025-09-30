#!/usr/bin/env node

/**
 * StudyCopilot Monetization Setup Script
 * 
 * This script helps configure pricing plans, subscription tiers, payment processing,
 * and revenue tracking for StudyCopilot's monetization strategy.
 */

const fs = require('fs');
const path = require('path');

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

class MonetizationSetup {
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
    this.log(`💰 ${title}`, 'cyan');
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

  generatePricingStrategy() {
    this.logSection('Pricing Strategy Configuration');

    const pricingPlans = {
      freemium: {
        name: 'Free',
        price: 0,
        currency: 'USD',
        interval: 'month',
        features: [
          '5 AI conversations per day',
          'Basic study tools',
          'Community support',
          'Limited file uploads (10MB)',
          'Basic analytics'
        ],
        limitations: {
          aiConversationsPerDay: 5,
          fileUploadSizeMB: 10,
          storageGB: 1,
          prioritySupport: false,
          advancedFeatures: false
        },
        target: 'Students trying the platform',
        conversionGoal: 'Upgrade to paid plans'
      },
      
      student: {
        name: 'Student',
        price: 9.99,
        currency: 'USD',
        interval: 'month',
        annualDiscount: 0.2, // 20% off annual
        features: [
          'Unlimited AI conversations',
          'Advanced study tools',
          'Priority support',
          'File uploads up to 100MB',
          'Advanced analytics',
          'Study group collaboration',
          'Export capabilities'
        ],
        limitations: {
          aiConversationsPerDay: -1, // unlimited
          fileUploadSizeMB: 100,
          storageGB: 10,
          prioritySupport: true,
          advancedFeatures: true,
          collaborators: 5
        },
        target: 'Individual students',
        conversionGoal: 'Primary revenue driver'
      },

      pro: {
        name: 'Pro',
        price: 19.99,
        currency: 'USD',
        interval: 'month',
        annualDiscount: 0.25, // 25% off annual
        features: [
          'Everything in Student',
          'Advanced AI models',
          'Custom study plans',
          'API access',
          'White-label options',
          'Advanced integrations',
          'Custom branding',
          'Unlimited storage'
        ],
        limitations: {
          aiConversationsPerDay: -1,
          fileUploadSizeMB: 500,
          storageGB: -1, // unlimited
          prioritySupport: true,
          advancedFeatures: true,
          collaborators: 25,
          apiAccess: true,
          customBranding: true
        },
        target: 'Power users and tutors',
        conversionGoal: 'High-value customers'
      },

      institution: {
        name: 'Institution',
        price: 99.99,
        currency: 'USD',
        interval: 'month',
        customPricing: true,
        features: [
          'Everything in Pro',
          'Unlimited users',
          'Advanced admin controls',
          'SSO integration',
          'Custom deployment',
          'Dedicated support',
          'Training and onboarding',
          'Custom integrations'
        ],
        limitations: {
          users: -1, // unlimited
          prioritySupport: true,
          dedicatedSupport: true,
          ssoIntegration: true,
          customDeployment: true
        },
        target: 'Schools and universities',
        conversionGoal: 'Enterprise revenue'
      }
    };

    // Save pricing configuration
    const pricingPath = path.join(this.projectRoot, 'config', 'pricing.json');
    this.ensureDirectoryExists(path.dirname(pricingPath));
    fs.writeFileSync(pricingPath, JSON.stringify(pricingPlans, null, 2));

    this.logSuccess(`Pricing strategy saved to: ${pricingPath}`);

    // Display pricing summary
    this.log('\n📊 Pricing Plans Summary:', 'blue');
    Object.entries(pricingPlans).forEach(([key, plan]) => {
      const monthlyPrice = plan.price;
      const annualPrice = plan.annualDiscount ? 
        (monthlyPrice * 12 * (1 - plan.annualDiscount)).toFixed(2) : 
        (monthlyPrice * 12).toFixed(2);
      
      this.log(`\n${plan.name} Plan:`, 'cyan');
      this.log(`  Monthly: $${monthlyPrice}`, 'white');
      if (plan.annualDiscount) {
        this.log(`  Annual: $${annualPrice} (${(plan.annualDiscount * 100)}% off)`, 'green');
      }
      this.log(`  Target: ${plan.target}`, 'yellow');
    });

    return pricingPlans;
  }

  generateRevenueProjections(pricingPlans) {
    this.logSection('Revenue Projections');

    const projections = {
      assumptions: {
        launchDate: new Date().toISOString().split('T')[0],
        marketSize: 1000000, // Total addressable market
        conversionRates: {
          freeToStudent: 0.05, // 5% of free users upgrade to student
          studentToPro: 0.15, // 15% of student users upgrade to pro
          proToInstitution: 0.02 // 2% of pro users become institution
        },
        churnRates: {
          student: 0.05, // 5% monthly churn
          pro: 0.03, // 3% monthly churn
          institution: 0.01 // 1% monthly churn
        },
        growthRates: {
          month1to6: 0.20, // 20% monthly growth first 6 months
          month7to12: 0.15, // 15% monthly growth next 6 months
          month13plus: 0.10 // 10% monthly growth thereafter
        }
      },
      
      scenarios: {
        conservative: {
          description: 'Conservative growth scenario',
          multiplier: 0.5,
          userGrowth: {
            month1: 100,
            month6: 300,
            month12: 800,
            month24: 2000
          }
        },
        
        realistic: {
          description: 'Realistic growth scenario',
          multiplier: 1.0,
          userGrowth: {
            month1: 200,
            month6: 800,
            month12: 2500,
            month24: 8000
          }
        },
        
        optimistic: {
          description: 'Optimistic growth scenario',
          multiplier: 2.0,
          userGrowth: {
            month1: 500,
            month6: 2000,
            month12: 8000,
            month24: 25000
          }
        }
      }
    };

    // Calculate revenue projections for each scenario
    Object.entries(projections.scenarios).forEach(([scenarioName, scenario]) => {
      scenario.revenue = this.calculateRevenueProjection(scenario, pricingPlans, projections.assumptions);
    });

    // Save projections
    const projectionsPath = path.join(this.projectRoot, 'config', 'revenue-projections.json');
    this.ensureDirectoryExists(path.dirname(projectionsPath));
    fs.writeFileSync(projectionsPath, JSON.stringify(projections, null, 2));

    this.logSuccess(`Revenue projections saved to: ${projectionsPath}`);

    // Display revenue summary
    this.log('\n📈 Revenue Projections Summary:', 'blue');
    Object.entries(projections.scenarios).forEach(([scenarioName, scenario]) => {
      this.log(`\n${scenarioName.toUpperCase()} Scenario:`, 'cyan');
      this.log(`  Month 1: $${scenario.revenue.month1.toLocaleString()}`, 'white');
      this.log(`  Month 6: $${scenario.revenue.month6.toLocaleString()}`, 'white');
      this.log(`  Month 12: $${scenario.revenue.month12.toLocaleString()}`, 'white');
      this.log(`  Month 24: $${scenario.revenue.month24.toLocaleString()}`, 'green');
    });

    return projections;
  }

  calculateRevenueProjection(scenario, pricingPlans, assumptions) {
    const revenue = {};
    
    // Simplified calculation - in reality, this would be more complex
    Object.entries(scenario.userGrowth).forEach(([period, totalUsers]) => {
      const freeUsers = Math.floor(totalUsers * 0.6); // 60% free users
      const studentUsers = Math.floor(totalUsers * 0.25); // 25% student users
      const proUsers = Math.floor(totalUsers * 0.12); // 12% pro users
      const institutionUsers = Math.floor(totalUsers * 0.03); // 3% institution users

      const monthlyRevenue = 
        (studentUsers * pricingPlans.student.price) +
        (proUsers * pricingPlans.pro.price) +
        (institutionUsers * pricingPlans.institution.price);

      revenue[period] = Math.floor(monthlyRevenue);
    });

    return revenue;
  }

  generateMarketingStrategy() {
    this.logSection('Marketing Strategy');

    const marketingStrategy = {
      targetAudiences: {
        primary: {
          name: 'College Students',
          demographics: {
            age: '18-25',
            education: 'Undergraduate/Graduate',
            income: 'Low to moderate',
            techSavvy: 'High'
          },
          painPoints: [
            'Overwhelming study materials',
            'Time management challenges',
            'Expensive tutoring',
            'Lack of personalized learning'
          ],
          channels: [
            'Social media (TikTok, Instagram, Twitter)',
            'University partnerships',
            'Student forums and communities',
            'Campus ambassadors'
          ],
          messaging: 'AI-powered study companion that makes learning efficient and affordable'
        },

        secondary: {
          name: 'Educators and Tutors',
          demographics: {
            age: '25-45',
            education: 'Bachelor\'s or higher',
            income: 'Moderate to high',
            techSavvy: 'Moderate to high'
          },
          painPoints: [
            'Time-consuming lesson planning',
            'Difficulty tracking student progress',
            'Limited personalization tools',
            'Administrative overhead'
          ],
          channels: [
            'Educational conferences',
            'LinkedIn and professional networks',
            'Education technology publications',
            'Referral programs'
          ],
          messaging: 'Enhance your teaching with AI-powered tools and insights'
        },

        tertiary: {
          name: 'Educational Institutions',
          demographics: {
            type: 'Schools, colleges, universities',
            size: '500+ students',
            budget: 'Moderate to high',
            decisionMakers: 'IT directors, academic administrators'
          },
          painPoints: [
            'Student retention and success',
            'Scalable learning solutions',
            'Budget constraints',
            'Technology integration challenges'
          ],
          channels: [
            'Direct sales',
            'Educational trade shows',
            'Pilot programs',
            'Case studies and whitepapers'
          ],
          messaging: 'Improve student outcomes and institutional efficiency with AI'
        }
      },

      acquisitionChannels: {
        organic: {
          seo: {
            priority: 'High',
            budget: '$2,000/month',
            tactics: [
              'Content marketing (study guides, tips)',
              'Educational blog posts',
              'Keyword optimization',
              'Local SEO for universities'
            ],
            expectedROI: '300-500%'
          },
          
          contentMarketing: {
            priority: 'High',
            budget: '$3,000/month',
            tactics: [
              'Educational YouTube videos',
              'Study tips and guides',
              'Student success stories',
              'Free resources and templates'
            ],
            expectedROI: '200-400%'
          },

          socialMedia: {
            priority: 'Medium',
            budget: '$1,500/month',
            tactics: [
              'TikTok study tips',
              'Instagram study aesthetics',
              'Twitter educational threads',
              'LinkedIn thought leadership'
            ],
            expectedROI: '150-300%'
          }
        },

        paid: {
          googleAds: {
            priority: 'High',
            budget: '$5,000/month',
            tactics: [
              'Search ads for study-related keywords',
              'Display ads on educational sites',
              'YouTube ads targeting students',
              'Remarketing campaigns'
            ],
            expectedROI: '200-400%'
          },

          socialAds: {
            priority: 'Medium',
            budget: '$3,000/month',
            tactics: [
              'Facebook/Instagram ads',
              'TikTok advertising',
              'LinkedIn sponsored content',
              'Snapchat campus targeting'
            ],
            expectedROI: '150-250%'
          },

          partnerships: {
            priority: 'High',
            budget: '$2,000/month',
            tactics: [
              'University partnerships',
              'Student organization sponsorships',
              'Influencer collaborations',
              'Affiliate programs'
            ],
            expectedROI: '300-600%'
          }
        }
      },

      launchStrategy: {
        prelaunch: {
          duration: '2 months',
          activities: [
            'Build email waitlist',
            'Create social media presence',
            'Develop content library',
            'Establish university partnerships',
            'Beta testing with select users'
          ],
          goals: {
            emailSignups: 1000,
            socialFollowers: 500,
            betaUsers: 100,
            partnerships: 3
          }
        },

        launch: {
          duration: '1 month',
          activities: [
            'Product Hunt launch',
            'Press release distribution',
            'Influencer outreach',
            'Paid advertising campaigns',
            'University campus events'
          ],
          goals: {
            newUsers: 2000,
            paidConversions: 100,
            mediaPickup: 10,
            socialMentions: 500
          }
        },

        postlaunch: {
          duration: 'Ongoing',
          activities: [
            'User feedback collection',
            'Feature iteration',
            'Expansion marketing',
            'Referral program launch',
            'Case study development'
          ],
          goals: {
            monthlyGrowth: '20%',
            churnReduction: '50%',
            nps: '70+',
            referralRate: '15%'
          }
        }
      }
    };

    // Save marketing strategy
    const marketingPath = path.join(this.projectRoot, 'config', 'marketing-strategy.json');
    this.ensureDirectoryExists(path.dirname(marketingPath));
    fs.writeFileSync(marketingPath, JSON.stringify(marketingStrategy, null, 2));

    this.logSuccess(`Marketing strategy saved to: ${marketingPath}`);

    // Display marketing summary
    this.log('\n🎯 Marketing Strategy Summary:', 'blue');
    this.log(`Primary Target: ${marketingStrategy.targetAudiences.primary.name}`, 'cyan');
    this.log(`Key Channels: ${marketingStrategy.targetAudiences.primary.channels.slice(0, 2).join(', ')}`, 'white');
    
    const totalMonthlyBudget = Object.values(marketingStrategy.acquisitionChannels.organic)
      .concat(Object.values(marketingStrategy.acquisitionChannels.paid))
      .reduce((sum, channel) => {
        const budget = parseInt(channel.budget.replace(/[^0-9]/g, '')) || 0;
        return sum + budget;
      }, 0);
    
    this.log(`Total Monthly Marketing Budget: $${totalMonthlyBudget.toLocaleString()}`, 'green');

    return marketingStrategy;
  }

  generateAnalyticsSetup() {
    this.logSection('Analytics and Tracking Setup');

    const analyticsConfig = {
      platforms: {
        googleAnalytics: {
          enabled: true,
          trackingId: 'GA_TRACKING_ID', // To be replaced with actual ID
          events: [
            'user_signup',
            'subscription_start',
            'subscription_cancel',
            'feature_usage',
            'study_session_complete',
            'ai_conversation_start',
            'file_upload',
            'payment_success',
            'payment_failed'
          ],
          goals: [
            'Free to paid conversion',
            'Monthly active users',
            'Session duration',
            'Feature adoption rate'
          ]
        },

        mixpanel: {
          enabled: true,
          projectToken: 'MIXPANEL_PROJECT_TOKEN',
          events: [
            'User Registration',
            'Subscription Created',
            'Subscription Cancelled',
            'Feature Used',
            'Study Session',
            'AI Query',
            'File Uploaded',
            'Payment Processed'
          ],
          funnels: [
            'Registration to First Use',
            'Free Trial to Paid',
            'Onboarding Completion',
            'Feature Discovery'
          ]
        },

        stripe: {
          enabled: true,
          webhooks: [
            'customer.subscription.created',
            'customer.subscription.updated',
            'customer.subscription.deleted',
            'invoice.payment_succeeded',
            'invoice.payment_failed',
            'customer.created',
            'customer.updated'
          ],
          metrics: [
            'Monthly Recurring Revenue (MRR)',
            'Annual Recurring Revenue (ARR)',
            'Customer Lifetime Value (CLV)',
            'Churn Rate',
            'Average Revenue Per User (ARPU)'
          ]
        },

        customMetrics: {
          enabled: true,
          kpis: [
            {
              name: 'Daily Active Users (DAU)',
              description: 'Users who engage with the platform daily',
              calculation: 'Unique users with activity in 24h period'
            },
            {
              name: 'Monthly Active Users (MAU)',
              description: 'Users who engage with the platform monthly',
              calculation: 'Unique users with activity in 30-day period'
            },
            {
              name: 'AI Conversations per User',
              description: 'Average number of AI conversations per user',
              calculation: 'Total AI conversations / Total active users'
            },
            {
              name: 'Study Session Duration',
              description: 'Average time spent in study sessions',
              calculation: 'Total session time / Number of sessions'
            },
            {
              name: 'Feature Adoption Rate',
              description: 'Percentage of users using key features',
              calculation: 'Users using feature / Total users'
            },
            {
              name: 'Free to Paid Conversion Rate',
              description: 'Percentage of free users who upgrade',
              calculation: 'Paid conversions / Free user signups'
            }
          ]
        }
      },

      dashboards: {
        executive: {
          name: 'Executive Dashboard',
          metrics: [
            'Total Revenue',
            'Monthly Recurring Revenue',
            'User Growth Rate',
            'Churn Rate',
            'Customer Acquisition Cost',
            'Customer Lifetime Value'
          ],
          updateFrequency: 'Daily'
        },

        product: {
          name: 'Product Dashboard',
          metrics: [
            'Daily/Monthly Active Users',
            'Feature Usage Statistics',
            'User Engagement Metrics',
            'Session Duration',
            'Retention Rates',
            'User Feedback Scores'
          ],
          updateFrequency: 'Real-time'
        },

        marketing: {
          name: 'Marketing Dashboard',
          metrics: [
            'Traffic Sources',
            'Conversion Rates by Channel',
            'Cost per Acquisition',
            'Return on Ad Spend',
            'Lead Quality Scores',
            'Campaign Performance'
          ],
          updateFrequency: 'Daily'
        }
      }
    };

    // Save analytics configuration
    const analyticsPath = path.join(this.projectRoot, 'config', 'analytics.json');
    this.ensureDirectoryExists(path.dirname(analyticsPath));
    fs.writeFileSync(analyticsPath, JSON.stringify(analyticsConfig, null, 2));

    this.logSuccess(`Analytics configuration saved to: ${analyticsPath}`);

    // Display analytics summary
    this.log('\n📊 Analytics Setup Summary:', 'blue');
    Object.entries(analyticsConfig.platforms).forEach(([platform, config]) => {
      if (config.enabled) {
        this.log(`✅ ${platform.charAt(0).toUpperCase() + platform.slice(1)} configured`, 'green');
      }
    });

    return analyticsConfig;
  }

  generateCompetitorAnalysis() {
    this.logSection('Competitive Analysis');

    const competitors = {
      direct: {
        quizlet: {
          name: 'Quizlet',
          strengths: [
            'Large user base',
            'Strong brand recognition',
            'Extensive content library',
            'Mobile app popularity'
          ],
          weaknesses: [
            'Limited AI capabilities',
            'Basic analytics',
            'Outdated interface',
            'Limited personalization'
          ],
          pricing: {
            free: 'Limited features',
            plus: '$7.99/month',
            go: '$3.99/month (students)'
          },
          marketShare: 'High',
          differentiators: [
            'Advanced AI tutoring',
            'Personalized study plans',
            'Real-time collaboration',
            'Better analytics'
          ]
        },

        coursehero: {
          name: 'Course Hero',
          strengths: [
            'Extensive document library',
            'Tutoring services',
            'University partnerships',
            'Strong SEO presence'
          ],
          weaknesses: [
            'Expensive pricing',
            'Limited AI features',
            'Poor user experience',
            'Subscription-heavy model'
          ],
          pricing: {
            basic: '$9.95/month',
            premier: '$19.95/month'
          },
          marketShare: 'Medium',
          differentiators: [
            'Better AI integration',
            'More affordable pricing',
            'Modern interface',
            'Collaborative features'
          ]
        },

        chegg: {
          name: 'Chegg',
          strengths: [
            'Comprehensive services',
            'Textbook rentals',
            'Tutoring network',
            'Strong financials'
          ],
          weaknesses: [
            'Expensive pricing',
            'Academic integrity concerns',
            'Limited innovation',
            'Poor customer service'
          ],
          pricing: {
            study: '$14.95/month',
            writing: '$9.95/month',
            math: '$16.95/month'
          },
          marketShare: 'High',
          differentiators: [
            'Ethical AI assistance',
            'Better pricing',
            'Focus on learning vs answers',
            'Modern technology'
          ]
        }
      },

      indirect: {
        khanAcademy: {
          name: 'Khan Academy',
          type: 'Free educational platform',
          strengths: ['Free', 'High quality content', 'Gamification'],
          weaknesses: ['Limited personalization', 'No AI tutoring'],
          differentiators: ['AI-powered personalization', 'Collaborative features']
        },

        duolingo: {
          name: 'Duolingo',
          type: 'Language learning',
          strengths: ['Gamification', 'Mobile-first', 'AI features'],
          weaknesses: ['Limited to languages', 'Shallow learning'],
          differentiators: ['Broader subject coverage', 'Deeper learning']
        }
      }
    };

    // Save competitor analysis
    const competitorPath = path.join(this.projectRoot, 'config', 'competitor-analysis.json');
    this.ensureDirectoryExists(path.dirname(competitorPath));
    fs.writeFileSync(competitorPath, JSON.stringify(competitors, null, 2));

    this.logSuccess(`Competitor analysis saved to: ${competitorPath}`);

    // Display competitive summary
    this.log('\n🏆 Competitive Positioning:', 'blue');
    Object.entries(competitors.direct).forEach(([key, competitor]) => {
      this.log(`\n${competitor.name}:`, 'cyan');
      this.log(`  Market Share: ${competitor.marketShare}`, 'white');
      this.log(`  Key Differentiator: ${competitor.differentiators[0]}`, 'green');
    });

    return competitors;
  }

  ensureDirectoryExists(dirPath) {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  generateMonetizationReport() {
    const report = {
      timestamp: new Date().toISOString(),
      status: this.errors.length === 0 ? 'SUCCESS' : 'NEEDS_ATTENTION',
      errors: this.errors,
      warnings: this.warnings,
      filesGenerated: [
        'config/pricing.json',
        'config/revenue-projections.json',
        'config/marketing-strategy.json',
        'config/analytics.json',
        'config/competitor-analysis.json'
      ],
      nextSteps: [
        'Review and adjust pricing based on market research',
        'Set up analytics tracking in production',
        'Implement Stripe pricing plans',
        'Launch marketing campaigns',
        'Monitor competitor pricing changes',
        'A/B test pricing strategies',
        'Collect user feedback on pricing'
      ]
    };

    const reportPath = path.join(this.projectRoot, 'monetization-setup-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    this.log(`\n📊 Monetization Setup Report:`, 'bright');
    this.log(`Status: ${report.status}`, report.status === 'SUCCESS' ? 'green' : 'yellow');
    this.log(`Files Generated: ${report.filesGenerated.length}`, 'blue');
    this.log(`Next Steps: ${report.nextSteps.length}`, 'cyan');
    this.log(`Report saved: ${reportPath}`, 'cyan');

    return report;
  }

  async run() {
    this.log('💰 StudyCopilot Monetization Setup', 'bright');
    this.log('==================================', 'bright');

    try {
      // Generate pricing strategy
      const pricingPlans = this.generatePricingStrategy();

      // Generate revenue projections
      const revenueProjections = this.generateRevenueProjections(pricingPlans);

      // Generate marketing strategy
      const marketingStrategy = this.generateMarketingStrategy();

      // Generate analytics setup
      const analyticsConfig = this.generateAnalyticsSetup();

      // Generate competitor analysis
      const competitorAnalysis = this.generateCompetitorAnalysis();

      // Generate final report
      const report = this.generateMonetizationReport();

      if (report.status === 'SUCCESS') {
        this.logSuccess('🎉 Monetization setup completed successfully!');
        this.log('💡 Review the generated configuration files and implement the strategies', 'green');
      } else {
        this.logWarning('Monetization setup completed with warnings - check the report for details');
      }

    } catch (error) {
      this.logError(`Monetization setup failed: ${error.message}`);
      process.exit(1);
    }
  }
}

// CLI interface
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--help')) {
    console.log(`
StudyCopilot Monetization Setup Script

Usage: node scripts/monetization-setup.js

This script generates:
- Pricing strategy and plans
- Revenue projections
- Marketing strategy
- Analytics configuration
- Competitive analysis

All configurations are saved to the config/ directory.
    `);
    process.exit(0);
  }

  const monetizationSetup = new MonetizationSetup();
  monetizationSetup.run().catch(console.error);
}

module.exports = MonetizationSetup;