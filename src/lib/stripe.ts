// This file contains shared configuration, types, and centralized Stripe client
import { loadStripe, Stripe, StripeConstructor } from '@stripe/stripe-js';

// Extend the Window interface to include Stripe
declare global {
  interface Window {
    Stripe?: StripeConstructor;
  }
}

// Optimized Stripe loading with immediate initialization
let stripePromise: Promise<Stripe | null> | null = null;
let stripeInstance: Stripe | null = null;

// Check if we're in a browser environment and have the required key
const canInitializeStripe = () => {
  return typeof window !== 'undefined' && 
         typeof document !== 'undefined' &&
         process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
};

// Pre-load Stripe.js as soon as possible, but only in browser environment
if (canInitializeStripe()) {
  // Delay initialization slightly to ensure DOM is ready
  setTimeout(() => {
    stripePromise = initializeStripe();
  }, 100);
}

async function initializeStripe(): Promise<Stripe | null> {
  if (stripeInstance) {
    return stripeInstance;
  }

  if (!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
    console.error('Stripe publishable key is not set');
    return null;
  }

  // Ensure we're in a browser environment
  if (!canInitializeStripe()) {
    console.warn('Stripe initialization skipped - not in browser environment');
    return null;
  }

  try {
    console.log('Initializing Stripe.js...');
    
    // Try multiple loading strategies with timeouts
    let stripe: Stripe | null = null;
    
    // Strategy 1: Try the official loadStripe method with timeout
    try {
      const loadStripePromise = loadStripe(
        process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
        {
          stripeAccount: undefined,
          apiVersion: '2024-06-20',
        }
      );
      
      // Add timeout to loadStripe
      stripe = await Promise.race([
        loadStripePromise,
        new Promise<null>((_, reject) => 
          setTimeout(() => reject(new Error('loadStripe timeout')), 10000)
        )
      ]);
    } catch (loadStripeError) {
       console.warn('loadStripe failed, trying fallback method:', loadStripeError);
       
       // Strategy 2: Fallback to direct script loading
       try {
         stripe = await loadStripeViaScript();
       } catch (scriptError) {
         console.warn('Script loading failed, using mock for development:', scriptError);
         
         // Strategy 3: Use fallback for development/testing
         const { getFallbackStripe } = await import('./stripe-fallback');
         stripe = await getFallbackStripe();
       }
     }

    if (stripe) {
      stripeInstance = stripe;
      console.log('Stripe.js initialized successfully');
      return stripe;
    } else {
      throw new Error('Failed to initialize Stripe - no instance returned');
    }

  } catch (error) {
    console.error('Stripe initialization failed:', error);
    logStripeError(error as Error, 'initialization');
    
    // Final fallback: Use mock Stripe for development
     try {
       const { getFallbackStripe } = await import('./stripe-fallback');
       stripeInstance = await getFallbackStripe();
       console.warn('Using fallback Stripe implementation');
       return stripeInstance;
     } catch (fallbackError) {
       console.error('Even fallback Stripe failed:', fallbackError);
       stripeInstance = null;
       return null;
     }
  }
}

export const getStripe = (): Promise<Stripe | null> => {
  // Ensure we're in a browser environment
  if (!canInitializeStripe()) {
    console.warn('getStripe called outside browser environment');
    return Promise.resolve(null);
  }

  // Return existing promise if already loading
  if (stripePromise) {
    return stripePromise;
  }

  // Create new promise if not already loading
  stripePromise = initializeStripe();
  return stripePromise;
};

// Optimized script loading with timeout and error handling
function loadStripeViaScript(): Promise<Stripe | null> {
  return new Promise((resolve, reject) => {
    // Ensure we're in a browser environment
    if (!canInitializeStripe()) {
      reject(new Error('Script loading not available outside browser environment'));
      return;
    }

    // Set a reasonable timeout for script loading
    const timeout = setTimeout(() => {
      reject(new Error('Stripe script loading timeout'));
    }, 15000); // Increased timeout for slower connections

    // Check if Stripe is already loaded
    if (window.Stripe) {
      clearTimeout(timeout);
      try {
        resolve(window.Stripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!));
      } catch (error) {
        reject(error);
      }
      return;
    }

    // Create script element
    const script = document.createElement('script');
    script.src = 'https://js.stripe.com/v3/';
    script.async = true;
    script.crossOrigin = 'anonymous'; // Add CORS support

    script.onload = () => {
      clearTimeout(timeout);
      if (window.Stripe) {
        try {
          resolve(window.Stripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!));
        } catch (error) {
          reject(error);
        }
      } else {
        reject(new Error('Stripe object not available after script load'));
      }
    };

    script.onerror = (error) => {
      clearTimeout(timeout);
      reject(new Error(`Failed to load Stripe script: ${error}`));
    };

    // Add script to head
    try {
      document.head.appendChild(script);
    } catch (error) {
      clearTimeout(timeout);
      reject(new Error(`Failed to append Stripe script: ${error}`));
    }
  });
}

// Enhanced error handling and logging
const logStripeError = (error: Error, context: string) => {
  console.error(`[Stripe Error - ${context}]:`, error);
  
  // Send error to error boundary or global error handler
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('stripe-error', {
      detail: { error, context }
    }));
  }
};

// Type declaration is handled in src/types/stripe.d.ts

// Export types for use in other files
export type { Stripe } from '@stripe/stripe-js';

// Subscription plan configurations matching pricing page
export const SUBSCRIPTION_PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    price: 0,
    priceId: null,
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
    ]
  },
  premium: {
    id: 'premium',
    name: 'Premium',
    price: 9.99, // $9.99/month (999 cents)
    priceId: 'price_1RPRLTPLtFpCrQhmks2XwIHT', // Actual Stripe price ID for Premium
    productId: 'prod_SK5W9GT98TB4Bk', // Stripe product ID
    features: [
      'PDF, TXT Upload',
      'Advanced Flashcards',
      'Comprehensive Quizzes',
      'Full Tests with Analytics',
      'Brainrot Videos (200/month)',
      'AI Tutor (100 questions/day)',
    ]
  },
  ultimate: {
    id: 'ultimate',
    name: 'Ultimate',
    price: 12.99, // $12.99/month (1299 cents)
    priceId: 'price_1RPRJtPLtFpCrQhmJxXxVBAj', // Actual Stripe price ID for Ultimate
    productId: 'prod_SK5UU4UlLvchiI', // Stripe product ID
    features: [
      'PDF, TXT Upload',
      'Advanced Flashcards with Spaced Repetition',
      'Comprehensive Quizzes with Custom Creation',
      'Full Tests with Advanced Analytics',
      'Unlimited Brainrot Videos',
      'AI Tutor (unlimited questions)',
      'Priority Support',
      'Team Sharing & Collaboration',
    ]
  }
} as const;

export type SubscriptionPlanId = keyof typeof SUBSCRIPTION_PLANS;