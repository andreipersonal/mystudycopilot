import React, { Suspense, lazy } from 'react'
import { Hero } from '@/components/home/Hero'
import SplashWrapper from '@/components/splash/SplashWrapper'
import { Loader2 } from '@/lib/icons'

// Lazy load non-critical components to improve LCP
const FeaturesSection = lazy(() => import('@/components/home/FeaturesSection').then(module => ({ default: module.FeaturesSection })))
const BrainrotShowcase = lazy(() => import('@/components/home/BrainrotShowcase').then(module => ({ default: module.BrainrotShowcase })))
const AiTutorSection = lazy(() => import('@/components/home/AiTutorSection').then(module => ({ default: module.AiTutorSection })))
const CallToAction = lazy(() => import('@/components/home/CallToAction').then(module => ({ default: module.CallToAction })))

// Loading component for lazy-loaded sections
const SectionLoader = () => (
  <div className="flex items-center justify-center py-16">
    <Loader2 className="h-8 w-8 animate-spin text-tiffanyBlue" />
  </div>
)

export default function Home() {
  return (
    <SplashWrapper>
      <main className="min-h-screen">
        <Hero />
        <Suspense fallback={<SectionLoader />}>
          <FeaturesSection />
        </Suspense>
        <Suspense fallback={<SectionLoader />}>
          <BrainrotShowcase />
        </Suspense>
        <Suspense fallback={<SectionLoader />}>
          <AiTutorSection />
        </Suspense>
        <Suspense fallback={<SectionLoader />}>
          <CallToAction />
        </Suspense>
      </main>
    </SplashWrapper>
  )
}
