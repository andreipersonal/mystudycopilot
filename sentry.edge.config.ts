import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  
  // Adjust this value in production, or use tracesSampler for greater control
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  
  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: process.env.NODE_ENV === 'development',
  
  // Release tracking
  release: process.env.NEXT_PUBLIC_APP_VERSION || 'development',
  
  // Environment
  environment: process.env.NODE_ENV || 'development',
  
  // Edge runtime specific configuration
  beforeSend(event, hint) {
    // Filter edge runtime specific errors
    if (process.env.NODE_ENV === 'production') {
      if (event.exception) {
        const error = hint.originalException;
        if (error instanceof Error) {
          // Skip edge runtime specific errors that are not actionable
          if (error.message.includes('Dynamic Code Evaluation') ||
              error.message.includes('eval is not allowed')) {
            return null;
          }
        }
      }
    }
    return event;
  },
  
  // Tag all events with additional context
  initialScope: {
    tags: {
      component: "edge"
    }
  }
});