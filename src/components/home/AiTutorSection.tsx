import Image from 'next/image'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export function AiTutorSection() {
  return (
    <section className="py-16 md:py-24 bg-black text-white">
      <div className="container">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="relative">
            <div className="bg-gray-900 rounded-xl border border-gray-800 shadow-lg p-6 max-w-md mx-auto">
              <div className="flex items-start mb-8">
                <div className="bg-tiffanyBlue h-10 w-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  AI
                </div>
                <div className="ml-4 bg-gray-800 rounded-lg p-4 relative">
                  <div className="absolute left-[-8px] top-3 border-t-[8px] border-r-[8px] border-b-[8px] border-t-transparent border-r-gray-800 border-b-transparent"></div>
                  <p className="text-sm font-medium text-gray-200">
                    Hi there! I'm Copilot AI, your personalized study companion.
                    I can help you understand difficult concepts, answer questions about your course material, and guide you through study sessions.
                  </p>
                </div>
              </div>

              <div className="flex items-start mb-8">
                <div className="bg-gray-800 rounded-lg p-4 mr-4 relative">
                  <div className="absolute right-[-8px] top-3 border-t-[8px] border-l-[8px] border-b-[8px] border-t-transparent border-l-gray-800 border-b-transparent"></div>
                  <p className="text-sm font-medium text-gray-200">
                    Can you explain the concept of photosynthesis in simple terms?
                  </p>
                </div>
                <div className="bg-secondary h-10 w-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  You
                </div>
              </div>

              <div className="flex items-start">
                <div className="bg-tiffanyBlue h-10 w-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  AI
                </div>
                <div className="ml-4 bg-gray-800 rounded-lg p-4 relative">
                  <div className="absolute left-[-8px] top-3 border-t-[8px] border-r-[8px] border-b-[8px] border-t-transparent border-r-gray-800 border-b-transparent"></div>
                  <p className="text-sm font-medium text-gray-200">
                    Sure! Photosynthesis is how plants make their own food. It's like plants cooking a meal using sunlight, water, and carbon dioxide as ingredients! The plant takes in carbon dioxide from the air through tiny holes in its leaves. It absorbs water through its roots. Then, using chlorophyll (the green stuff in leaves) and energy from sunlight, it transforms these ingredients into glucose (sugar) for food and oxygen, which it releases into the air. The simple equation is: Sunlight + CO₂ + Water → Glucose + Oxygen.
                  </p>
                </div>
              </div>
            </div>
            <div className="hidden lg:block absolute -bottom-10 -left-10 w-32 h-32 bg-tiffanyBlue/20 rounded-full"></div>
            <div className="hidden lg:block absolute -top-10 -right-10 w-32 h-32 bg-tiffanyBlue/20 rounded-full"></div>
          </div>
          <div>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4 text-white">
              Meet Your <span className="text-tiffanyBlue">AI Study Tutor</span>
            </h2>
            <p className="text-lg text-gray-300 mb-6">
              Get personalized help from our AI tutor anytime you need it. Copilot AI is designed to assist with all your learning needs.
            </p>
            <ul className="space-y-3 mb-8 text-gray-200">
              <li className="flex items-start">
                <svg className="h-6 w-6 text-tiffanyBlue mr-2 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Ask questions about your study materials</span>
              </li>
              <li className="flex items-start">
                <svg className="h-6 w-6 text-tiffanyBlue mr-2 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Get explanations for complex concepts</span>
              </li>
              <li className="flex items-start">
                <svg className="h-6 w-6 text-tiffanyBlue mr-2 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Practice with interactive quizzing</span>
              </li>
              <li className="flex items-start">
                <svg className="h-6 w-6 text-tiffanyBlue mr-2 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Receive personalized study recommendations</span>
              </li>
            </ul>
            <Link href="/features">
              <Button size="lg" className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate">Learn More</Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
