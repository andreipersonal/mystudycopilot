'use client';

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Check, Crown, Sparkles, Star } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'

const tiers = [
  {
    name: 'Free',
    price: '$0',
    description: 'Basic tools to get started with your study journey.',
    features: [
      'PDF Upload (up to 10MB)',
      'Basic Flashcards',
      'Basic Quizzes',
      'Limited Tests',
      'AI Tutor (5 questions/day)',
    ],
    limitations: [
      'No Brainrot Videos',
      'Limited Document Storage',
      'No Advanced Features',
    ],
    mostPopular: false,
    ctaText: 'Get Started Free',
    ctaLink: '/auth',
    planType: 'free',
    icon: Sparkles,
    gradient: 'from-gray-500 to-gray-600',
  },
  {
    name: 'Premium',
    price: '$9.99',
    period: 'per month',
    description: 'All essential features for serious students.',
    features: [
      'PDF Upload (up to 50MB)',
      'Advanced Flashcards',
      'Comprehensive Quizzes',
      'Full Tests with Analytics',
      'Brainrot Videos (5/month)',
      'AI Tutor (30 questions/day)',
      'Document Storage (25 PDFs)',
    ],
    mostPopular: true,
    ctaText: 'Upgrade to Premium',
    ctaLink: '/subscribe?plan=premium',
    planType: 'premium',
    icon: Star,
    gradient: 'from-tiffanyBlue to-cyan-500',
  },
  {
    name: 'Ultimate',
    price: '$12.99',
    period: 'per month',
    description: 'Comprehensive suite for power learners.',
    features: [
      'PDF Upload (unlimited size)',
      'Advanced Flashcards with Spaced Repetition',
      'Comprehensive Quizzes with Custom Creation',
      'Full Tests with Advanced Analytics',
      'Unlimited Brainrot Videos',
      'AI Tutor (unlimited questions)',
      'Document Storage (unlimited)',
      'Priority Support',
      'Team Sharing & Collaboration',
    ],
    mostPopular: false,
    ctaText: 'Upgrade to Ultimate',
    ctaLink: '/subscribe?plan=ultimate',
    planType: 'ultimate',
    icon: Crown,
    gradient: 'from-purple-500 to-pink-500',
  },
]

export default function PricingPage() {
  const { user } = useAuth();
  const router = useRouter();

  const handlePlanSelection = (tier: typeof tiers[0]) => {
    if (!user && tier.planType !== 'free') {
      // Redirect to auth if not logged in and trying to upgrade
      router.push('/auth?redirect=' + encodeURIComponent(tier.ctaLink));
      return;
    }
    
    if (tier.planType === 'free') {
      router.push('/auth');
    } else {
      router.push(tier.ctaLink);
    }
  };

  return (
    <div className="py-12 md:py-16">
      <div className="container">
        <div className="max-w-3xl mx-auto text-center mb-10">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Choose Your Perfect Plan
          </h1>
          <p className="text-lg text-muted-foreground">
            Select the plan that fits your study needs. All plans include our core learning tools.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {tiers.map((tier) => {
            const IconComponent = tier.icon;
            return (
              <div
                key={tier.name}
                className={`rounded-xl border bg-card text-card-foreground shadow-lg overflow-hidden transition-all duration-300 hover:shadow-xl hover:scale-105 ${
                  tier.mostPopular ? 'ring-2 ring-tiffanyBlue shadow-tiffanyBlue/20' : ''
                }`}
                data-testid={`pricing-tier-${tier.planType}`}
              >
                {tier.mostPopular && (
                  <div className="bg-gradient-to-r from-tiffanyBlue to-cyan-500 py-2 text-white text-sm font-medium text-center" data-testid="popular-badge">
                    <Star className="inline h-4 w-4 mr-1" />
                    Most Popular
                  </div>
                )}
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`p-2 rounded-lg bg-gradient-to-r ${tier.gradient}`}>
                      <IconComponent className="h-6 w-6 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold" data-testid={`tier-name-${tier.planType}`}>{tier.name}</h2>
                  </div>
                  <div className="mt-4 flex items-baseline text-4xl font-extrabold">
                    <span data-testid={`tier-price-${tier.planType}`}>{tier.price}</span>
                    {tier.period && (
                      <span className="ml-1 text-base font-medium text-muted-foreground">
                        {tier.period}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-muted-foreground text-sm" data-testid={`tier-description-${tier.planType}`}>
                    {tier.description}
                  </p>
                </div>
                <div className="px-6 pb-6">
                  <ul className="mt-6 space-y-3" data-testid={`tier-features-${tier.planType}`}>
                    {tier.features.map((feature) => (
                      <li key={feature} className="flex">
                        <Check className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mr-2" />
                        <span className="text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {tier.limitations && (
                    <>
                      <div className="border-t my-4"></div>
                      <ul className="space-y-3" data-testid={`tier-limitations-${tier.planType}`}>
                        {tier.limitations.map((limitation) => (
                          <li key={limitation} className="flex text-muted-foreground">
                            <span className="h-5 w-5 text-muted-foreground flex-shrink-0 mr-2">✕</span>
                            <span className="text-sm">{limitation}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <div className="mt-8">
                    <Button
                      onClick={() => handlePlanSelection(tier)}
                      className={`w-full transition-all duration-300 ${
                        tier.mostPopular 
                          ? 'bg-gradient-to-r from-tiffanyBlue to-cyan-500 hover:from-tiffanyBlue/90 hover:to-cyan-500/90 text-white neon-button neon-tiffany animate shadow-lg hover:shadow-tiffanyBlue/25' 
                          : tier.planType === 'ultimate'
                          ? 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg hover:shadow-purple-500/25'
                          : ''
                      }`}
                      variant={tier.mostPopular || tier.planType === 'ultimate' ? 'default' : 'outline'}
                      data-testid={`upgrade-button-${tier.planType}`}
                    >
                      <IconComponent className="h-4 w-4 mr-2" />
                      {tier.ctaText}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-16 bg-muted/50 rounded-xl p-8 max-w-3xl mx-auto">
          <h2 className="text-xl font-semibold mb-4">Frequently Asked Questions</h2>
          <div className="space-y-6">
            <div>
              <h3 className="font-medium mb-2">Can I upgrade or downgrade my plan later?</h3>
              <p className="text-muted-foreground text-sm">
                Yes, you can change your plan at any time. Upgrades take effect immediately, while downgrades will apply at the end of your current billing cycle.
              </p>
            </div>
            <div>
              <h3 className="font-medium mb-2">Do you offer student discounts?</h3>
              <p className="text-muted-foreground text-sm">
                Yes! Students with a valid student email can get 20% off any paid plan. Contact our support team for details.
              </p>
            </div>
            <div>
              <h3 className="font-medium mb-2">What happens when I reach my Brainrot Video limit?</h3>
              <p className="text-muted-foreground text-sm">
                When you reach your monthly limit, you can either wait for the next billing cycle or upgrade to a higher tier for more or unlimited videos.
              </p>
            </div>
            <div>
              <h3 className="font-medium mb-2">How long is the free trial?</h3>
              <p className="text-muted-foreground text-sm">
                All paid plans come with a 14-day free trial. You won't be charged until the trial period ends, and you can cancel anytime.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
