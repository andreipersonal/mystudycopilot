import Image from 'next/image'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export function BrainrotShowcase() {
  return (
    <section className="py-16 md:py-24">
      <div className="container">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="order-2 lg:order-1">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              Introducing <span className="text-tiffanyBlue">Brainrot Videos</span>
            </h2>
            <p className="text-lg text-muted-foreground mb-6">
              Turn your study materials into engaging videos with Space, Minecraft, or Paint backgrounds and casual narration.
              Perfect for visual learners and making complex topics fun!
            </p>
            <ul className="space-y-3 mb-8">
              <li className="flex items-start">
                <svg className="h-6 w-6 text-tiffanyBlue mr-2 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Upload any PDF study material</span>
              </li>
              <li className="flex items-start">
                <svg className="h-6 w-6 text-tiffanyBlue mr-2 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Customize with Space, Minecraft, or Paint backgrounds</span>
              </li>
              <li className="flex items-start">
                <svg className="h-6 w-6 text-tiffanyBlue mr-2 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Choose casual or formal narration style</span>
              </li>
              <li className="flex items-start">
                <svg className="h-6 w-6 text-tiffanyBlue mr-2 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Watch or download your personalized video</span>
              </li>
            </ul>
            <Link href="/upload">
              <Button size="lg" className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate">Try Brainrot Videos</Button>
            </Link>
          </div>
          <div className="order-1 lg:order-2 relative">
            <div className="rounded-xl overflow-hidden border shadow-lg aspect-video relative">
              <Image
                src="/features.png"
                alt="Brainrot Video with Minecraft background"
                width={1200}
                height={675}
                priority={false}
                placeholder="blur"
                blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                className="object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="bg-black/70 rounded-full p-4 backdrop-blur-sm">
                  <svg className="h-12 w-12 text-tiffanyBlue" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-4 -right-4 bg-tiffanyBlue p-3 rounded-lg shadow-lg">
              <span className="text-white font-medium">TikTok-Style Learning</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
