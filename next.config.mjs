// Conditional import for bundle analyzer only when needed
const withBundleAnalyzer = process.env.ANALYZE === 'true' 
  ? (await import('@next/bundle-analyzer')).default({
      enabled: true,
    })
  : (config) => config;

// Conditional import for Sentry
const withSentryConfig = process.env.SENTRY_ORG && process.env.SENTRY_PROJECT
  ? (await import('@sentry/nextjs')).withSentryConfig
  : (config) => config;

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['lucide-react'],
  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // your project has ESLint errors.
    ignoreDuringBuilds: true,
  },
  experimental: {
    serverActions: {},
  },
  serverExternalPackages: [
    // Move heavy AI processing libraries to server-side only
    '@langchain/community',
    'tesseract.js',
    'pdf-parse'
  ],
  // Ensure Tesseract.js files are properly traced and included
  outputFileTracingIncludes: {
    '/api/**/*': [
      './node_modules/tesseract.js/src/**/*',
      './node_modules/tesseract.js-core/**/*',
      './node_modules/**/*.wasm',
      './node_modules/**/*.traineddata'
    ]
  },
  // Security headers for production
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' https://js.stripe.com https://checkout.stripe.com https://js.stripe.com/v3/fingerprinted/; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https: blob:; connect-src 'self' https://api.stripe.com https://checkout.stripe.com https://*.supabase.co https://*.supabase.com wss: ws:; frame-src https://js.stripe.com https://hooks.stripe.com; object-src 'none'; base-uri 'self'; form-action 'self'; trusted-types 'none' stripe;"
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains'
          }
        ]
      }
    ];
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "source.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },

  poweredByHeader: false,
};

// Wrap with Sentry configuration
export default withSentryConfig(
  withBundleAnalyzer(nextConfig),
  process.env.SENTRY_ORG && process.env.SENTRY_PROJECT ? {
    // For all available options, see:
    // https://github.com/getsentry/sentry-webpack-plugin#options

    // Suppresses source map uploading logs during build
    silent: true,
    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,
    
    // Upload source maps to Sentry
    widenClientFileUpload: true,
    
    // Hides source maps from generated client bundles
    hideSourceMaps: true,
    
    // Automatically tree-shake Sentry logger statements to reduce bundle size
    disableLogger: true,
    
    // Enables automatic instrumentation of Vercel Cron Monitors.
    automaticVercelMonitors: true,
  } : {}
);
