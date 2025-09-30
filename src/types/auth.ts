import { DefaultSession } from 'next-auth';

// Extend the built-in session types
declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      subscription: string;
    } & DefaultSession['user'];
  }
}

// Subscription plan types
export type SubscriptionTier = 'free' | 'premium' | 'ultimate';

export interface SubscriptionFeatures {
  pdfUploadLimit: number | 'unlimited';
  flashcardsType: string;
  quizzesType: string;
  testsLimit: string;
  aiTutorQuestionsPerDay: number | 'unlimited';
  brainrotVideos: number | 'unlimited';
  documentStorage: number | 'unlimited' | 'limited';
  advancedFeatures: boolean;
  prioritySupport?: boolean;
  teamSharing?: boolean;
}

export interface SubscriptionPlan {
  name: string;
  price: string;
  features: SubscriptionFeatures;
}

export interface SubscriptionPlans {
  free: SubscriptionPlan;
  premium: SubscriptionPlan;
  ultimate: SubscriptionPlan;
}