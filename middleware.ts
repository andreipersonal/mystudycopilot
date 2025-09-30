import { NextRequest, NextResponse } from 'next/server';
import { collectMetrics, logEvent } from './src/lib/monitoring';
import { getClientIP } from './src/lib/utils';

export async function middleware(request: NextRequest) {
  console.log(`🚀 MIDDLEWARE: Starting middleware for ${request.nextUrl.pathname}`);
  console.log(`🚀 MIDDLEWARE: Request URL: ${request.url}`);
  console.log(`🚀 MIDDLEWARE: Request method: ${request.method}`);
  console.log(`🚀 MIDDLEWARE: Headers:`, Object.fromEntries(request.headers.entries()));
  
  const startTime = Date.now();
  const pathname = request.nextUrl.pathname;
  const ip = getClientIP(request);
  
  // Skip middleware for static files and Next.js internals
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon.ico') ||
    (pathname.includes('.') && !pathname.startsWith('/api/'))
  ) {
    console.log(`⏭️ MIDDLEWARE: Skipping static file: ${pathname}`);
    return NextResponse.next();
  }
  
  console.log(`📝 MIDDLEWARE: Logging request for ${pathname}`);
  
  // Log incoming request
  logEvent({
    level: 'debug',
    message: `Incoming ${request.method} request`,
    context: 'middleware',
    metadata: {
      path: pathname,
      method: request.method,
      userAgent: request.headers.get('user-agent'),
      ip: getClientIP(request)
    },
    timestamp: startTime
  });
  
  console.log(`✅ MIDDLEWARE: Request allowed, proceeding`);
  
  // Continue with the request
  const response = NextResponse.next();
  
  // Add security headers
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Collect metrics for successful request
  collectMetrics(request, response, startTime);
  
  console.log(`🏁 MIDDLEWARE: Completed processing for ${pathname}`);
  
  return response;
}



export const config = {
  matcher: [
    /*
     * Match all request paths including API routes
     * Using a simpler matcher pattern for Next.js 15
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ]
};