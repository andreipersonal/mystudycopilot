import React from 'react'; // Explicit import workaround

import Link from 'next/link'
import { Button } from '../ui/button'; // Relative path
// Removed GitHubButton import

export function Hero() {
  return (
    <section className="py-16 md:py-24 lg:py-32">
      <div className="container flex flex-col items-center text-center">
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
          Transform Your Study Materials
          <span className="block text-tiffanyBlue">With AI-Powered Learning</span>
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-[800px] mb-8">
          StudyCopilot is an AI-powered learning platform that transforms your study materials into effective and engaging learning tools.
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Updated Link href to point to /auth for proper authentication flow */}
          <Link href="/auth?redirect=/dashboard">
            <Button size="lg" className="w-full sm:w-auto bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate" data-testid="get-started-button">
              Get Started Now
            </Button>
          </Link>
          <Link href="/features">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              Learn More
            </Button>
          </Link>
        </div>
      </div>
    </section>
  )
}
