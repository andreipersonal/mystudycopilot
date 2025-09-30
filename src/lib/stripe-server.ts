import Stripe from 'stripe';

// Initialize Stripe with secret key for server-side operations
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-08-27.basil', // Using the supported API version
  typescript: true, // Enable TypeScript support
});

export default stripe;