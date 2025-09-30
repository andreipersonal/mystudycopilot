import Image from 'next/image'
import Link from 'next/link'
import { Button } from '../../components/ui/button'; // Relative path
import { FeatureCard } from '../../components/features/FeatureCard'; // Relative path
import Folder from '../../components/features/Folder'; // Relative path
import {
  FileText,
  Zap,
  ListChecks,
  Film,
  Cpu, // Replaced Brain with Cpu as it's not available in the current version
  MessageCircle,
  Sparkles
} from 'lucide-react'

export const metadata = {
  title: 'Features - StudyCopilot',
  description: 'Explore the features that make StudyCopilot the ultimate AI-powered learning platform.',
}

export default function FeaturesPage() {
  return (
    <div className="py-12 md:py-16">
      <div className="container">
        <div className="max-w-3xl mx-auto text-center mb-16">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Powerful Features for Effective Learning
          </h1>
          <p className="text-lg text-muted-foreground">
            Discover how StudyCopilot can transform your study materials into engaging and effective learning tools.
          </p>
        </div>

        <div className="space-y-24">
          {/* PDF Upload Section */}
          <section>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
              <div>
                <div className="inline-block rounded-lg bg-muted/80 p-2 mb-4">
                  <FileText className="h-6 w-6 text-tiffanyBlue" />
                </div>
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-4">
                  Simple PDF Upload
                </h2>
                <p className="text-lg text-muted-foreground mb-6">
                  Upload any PDF document - textbooks, lecture notes, research papers, or your own study materials - and let our AI analyze the content.
                </p>
                <ul className="space-y-2 mb-8">
                  <li className="flex items-start">
                    <svg className="h-5 w-5 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Support for various document formats</span>
                  </li>
                  <li className="flex items-start">
                    <svg className="h-5 w-5 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Advanced text and image recognition</span>
                  </li>
                  <li className="flex items-start">
                    <svg className="h-5 w-5 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Secure document storage and management</span>
                  </li>
                </ul>
                <Link href="/upload">
                  <Button className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate">Upload Your Document</Button>
                </Link>
              </div>
              {/* Replaced Image with Folder component */}
              <div className="flex justify-center items-center min-h-[300px] mt-24"> {/* Further increased top margin */}
                <Folder color="#0ABABA" size={2} /> {/* Use correct neon Tiffany Blue color */}
              </div>
            </div>
          </section>


          {/* Mind Map Section */}
          <section>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
              <div className="order-2 md:order-1"> {/* Image/Visual on the left for variety */}
                {/* Placeholder for Mind Map visual - Using Folder for now */}
                <div className="flex justify-center items-center min-h-[300px] mt-8 md:mt-0">
                   {/* We need a better visual here, maybe a generic mind map graphic? */}
                   <Image
                     src="/mindmap.png" // Updated image path
                     alt="Mind Map Visualization"
                     width={500}
                     height={350}
                     priority={false}
                     placeholder="blur"
                     blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                     className="rounded-xl border shadow-lg" // Basic styling
                   />
                </div>
              </div>
              <div className="order-1 md:order-2">
                <div className="inline-block rounded-lg bg-muted/80 p-2 mb-4">
                  <Zap className="h-6 w-6 text-tiffanyBlue" /> {/* Using Zap icon */}
                </div>
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-4">
                  Visualize with Interactive Mind Maps
                </h2>
                <p className="text-lg text-muted-foreground mb-6">
                  Transform the core ideas from your uploaded documents into dynamic mind maps. Visually organize information, brainstorm new connections, and explore concepts in a non-linear way.
                </p>
                <ul className="space-y-2 mb-8">
                  <li className="flex items-start">
                    <svg className="h-5 w-5 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>AI-generated hierarchy from your text</span>
                  </li>
                  <li className="flex items-start">
                    <svg className="h-5 w-5 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Explore connections between topics and sub-points</span>
                  </li>
                  <li className="flex items-start">
                    <svg className="h-5 w-5 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Ideal for brainstorming and visual learning</span>
                  </li>
                </ul>
                <Link href="/upload">
                  <Button className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate">Generate a Mind Map</Button>
                </Link>
              </div>
            </div>
          </section>

          {/* Learning Tools Section */}
          <section>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-4 text-center">
              Transform Materials Into Learning Tools
            </h2>
            <p className="text-lg text-muted-foreground mb-12 text-center max-w-3xl mx-auto">
              Our AI analyzes your documents and converts them into various interactive study tools.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <FeatureCard
                icon={<Image src="/mindmap.png" alt="Mind Map Icon" width={40} height={40} className="text-tiffanyBlue" />} // Updated icon
                title="Mind Maps"
                description="Generate interactive mind maps from your documents to visualize concepts, brainstorm ideas, and understand connections."
              >
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start">
                    <svg className="h-4 w-4 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>AI-generated question-answer pairs</span>
                  </li>
                  <li className="flex items-start">
                    <svg className="h-4 w-4 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Spaced repetition learning</span>
                  </li>
                </ul>
              </FeatureCard>

              <FeatureCard
                icon={<ListChecks className="h-10 w-10 text-tiffanyBlue" />}
                title="Quizzes & Tests"
                description="Generate comprehensive quizzes and tests to assess your knowledge and identify areas for improvement."
              >
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start">
                    <svg className="h-4 w-4 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Multiple choice, true/false, and short answer questions</span>
                  </li>
                  <li className="flex items-start">
                    <svg className="h-4 w-4 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Performance analytics and progress tracking</span>
                  </li>
                </ul>
              </FeatureCard>

              <FeatureCard
                icon={<Film className="h-10 w-10 text-tiffanyBlue" />}
                title="Brainrot Videos"
                description="Create engaging educational videos with Minecraft backgrounds and customizable narration styles."
              >
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start">
                    <svg className="h-4 w-4 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>TikTok-style educational content</span>
                  </li>
                  <li className="flex items-start">
                    <svg className="h-4 w-4 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Downloadable for offline viewing</span>
                  </li>
                </ul>
              </FeatureCard>
            </div>
          </section>

          {/* AI Tutor Section */}
          <section>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
              <div className="order-2 md:order-1 rounded-xl border shadow-lg overflow-hidden">
                <Image
                  src="/features.png" // Updated image source
                  alt="AI Tutor Feature"
                  width={600}
                  height={400}
                  priority={false}
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                  className="w-full h-auto"
                />
              </div>
              <div className="order-1 md:order-2">
                <div className="inline-block rounded-lg bg-muted/80 p-2 mb-4">
                  <MessageCircle className="h-6 w-6 text-tiffanyBlue" />
                </div>
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-4">
                  Copilot AI Tutor
                </h2>
                <p className="text-lg text-muted-foreground mb-6">
                  Get personalized help from our AI tutor anytime you need it. Ask questions, get explanations, and receive guidance tailored to your needs.
                </p>
                <ul className="space-y-2 mb-8">
                  <li className="flex items-start">
                    <svg className="h-5 w-5 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Contextual understanding of your materials</span>
                  </li>
                  <li className="flex items-start">
                    <svg className="h-5 w-5 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Clear explanations of complex concepts</span>
                  </li>
                  <li className="flex items-start">
                    <svg className="h-5 w-5 text-tiffanyBlue mr-2 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Personalized study recommendations</span>
                  </li>
                </ul>
                <Link href="/features">
                  <Button className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate">Learn More</Button>
                </Link>
              </div>
            </div>
          </section>

          {/* Call to Action */}
          <section className="bg-muted/30 rounded-2xl p-8 md:p-12">
            <div className="max-w-3xl mx-auto text-center">
              <Sparkles className="h-12 w-12 text-tiffanyBlue mx-auto mb-6" />
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-4">
                Ready to Revolutionize Your Learning?
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                Join thousands of students who are already using StudyCopilot to learn more efficiently and effectively.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/upload">
                  <Button size="lg" className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate">
                    Get Started Now
                  </Button>
                </Link>
                <Link href="/pricing">
                  <Button size="lg" variant="outline">
                    View Pricing
                  </Button>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
