import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  
  // Adjust this value in production, or use tracesSampler for greater control
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  
  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: process.env.NODE_ENV === 'development',
  
  // Performance monitoring
  profilesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  
  // Release tracking
  release: process.env.NEXT_PUBLIC_APP_VERSION || 'development',
  
  // Environment
  environment: process.env.NODE_ENV || 'development',
  
  // Server-specific integrations
  integrations: [
    Sentry.httpIntegration({
      // HTTP integration automatically captures breadcrumbs and spans for HTTP requests
      // No need for the tracing property - it's handled automatically
    }),
    Sentry.nodeContextIntegration(),
    Sentry.localVariablesIntegration(),
  ],
  
  // Additional options for server-side
  beforeSend(event, hint) {
    // Enhanced server-side error filtering
    if (process.env.NODE_ENV === 'production') {
      // Skip certain error types
      if (event.exception) {
        const error = hint.originalException;
        if (error instanceof Error) {
          // Skip database connection timeouts that are temporary
          if (error.message.includes('connection timeout') ||
              error.message.includes('ECONNRESET') ||
              error.message.includes('socket hang up')) {
            return null;
          }
        }
      }
      
      // Skip certain transaction types that are not critical
      if (event.type === 'transaction') {
        const transactionName = event.transaction;
        if (transactionName?.includes('/_next/') || 
            transactionName?.includes('/favicon.ico')) {
          return null;
        }
      }
    }
    return event;
  },
  
  // Tag all events with additional context
  initialScope: {
    tags: {
      component: "server"
    }
  },
  
  // Enhanced error context
  beforeSendTransaction(event) {
    // Add additional context to transactions
    if (event.contexts) {
      event.contexts.runtime = {
        name: 'node',
        version: process.version,
      };
    }
    return event;
  }
});