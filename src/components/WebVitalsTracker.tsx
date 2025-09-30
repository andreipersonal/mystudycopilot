'use client';

import { useEffect } from 'react';
import { onCLS, onFCP, onINP, onLCP, onTTFB, type Metric } from 'web-vitals';
import { logEvent } from '@/lib/monitoring';

/**
 * Core Web Vitals performance targets
 */
const PERFORMANCE_TARGETS = {
  LCP: 2500, // Largest Contentful Paint: <2.5 seconds
  INP: 200,  // Interaction to Next Paint: <200 milliseconds (replaces FID)
  CLS: 0.1,  // Cumulative Layout Shift: <0.1
  FCP: 1800, // First Contentful Paint: <1.8 seconds (good)
  TTFB: 800, // Time to First Byte: <800ms (good)
} as const;

/**
 * Send Core Web Vitals metrics to the monitoring system
 */
function sendToAnalytics(metric: Metric) {
  const { name, value, rating, delta, id } = metric;
  
  // Determine if the metric meets performance targets
  const target = PERFORMANCE_TARGETS[name as keyof typeof PERFORMANCE_TARGETS];
  const meetsTarget = target ? value <= target : true;
  
  // Log the metric to the existing monitoring system
  logEvent({
    level: meetsTarget ? 'info' : 'warn',
    message: `Core Web Vital: ${name}`,
    context: 'web-vitals',
    metadata: {
      name,
      value,
      rating,
      delta,
      id,
      target,
      meetsTarget,
      timestamp: Date.now(),
      url: typeof window !== 'undefined' ? window.location.href : undefined,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    },
    timestamp: Date.now(),
  });

  // Also send to console for development debugging
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Web Vitals] ${name}:`, {
      value: `${value}${name === 'CLS' ? '' : 'ms'}`,
      rating,
      target: target ? `${target}${name === 'CLS' ? '' : 'ms'}` : 'N/A',
      meetsTarget: meetsTarget ? '✅' : '❌',
    });
  }
}

/**
 * Web Vitals Tracker Component
 * Automatically tracks Core Web Vitals when mounted
 */
export function WebVitalsTracker() {
  useEffect(() => {
    // Only run in browser environment
    if (typeof window === 'undefined') return;

    try {
      // Track all Core Web Vitals
      onCLS(sendToAnalytics);
      onINP(sendToAnalytics);
      onFCP(sendToAnalytics);
      onLCP(sendToAnalytics);
      onTTFB(sendToAnalytics);

      // Log that tracking has started
      logEvent({
        level: 'info',
        message: 'Core Web Vitals tracking initialized',
        context: 'web-vitals',
        metadata: {
          targets: PERFORMANCE_TARGETS,
          url: window.location.href,
        },
        timestamp: Date.now(),
      });
    } catch (error) {
      // Log any errors in Web Vitals tracking
      logEvent({
        level: 'error',
        message: 'Failed to initialize Core Web Vitals tracking',
        context: 'web-vitals',
        metadata: {
          error: error instanceof Error ? error.message : String(error),
        },
        timestamp: Date.now(),
      });
    }
  }, []);

  // This component doesn't render anything visible
  return null;
}

export default WebVitalsTracker;