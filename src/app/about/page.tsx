import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'; // Use original Button
// Removed GitHubButton import

export const metadata = {
  title: 'About - StudyCopilot',
  description: 'Learn about StudyCopilot - the AI-powered learning platform changing how students study.',
}

export default function AboutPage() {
  return (
    <div className="py-12 md:py-16">
      <div className="container">
        <div className="max-w-3xl mx-auto text-center mb-16">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            About StudyCopilot
          </h1>
          <p className="text-lg text-muted-foreground">
            Our mission is to transform the way students learn by making education more engaging, accessible, and effective.
          </p>
        </div>

        <div className="space-y-24">
          {/* Our Story Section */}
          <section>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-4">
                  Our Story
                </h2>
                <p className="text-lg text-muted-foreground mb-6">
                  StudyCopilot was born from a simple observation: traditional study methods don't work for everyone. Our founders, a group of education technology enthusiasts, wanted to create a platform that could adapt to each student's unique learning style.
                </p>
                <p className="text-lg text-muted-foreground">
                  We launched in 2023 with a mission to leverage artificial intelligence to transform how students interact with their study materials. Since then, we've helped thousands of students worldwide achieve better learning outcomes through our innovative tools.
                </p>
              </div>
              <div className="rounded-xl border shadow-lg overflow-hidden"> {/* Keep container styling */}
                <Image
                  src="/about.png" // Corrected image source
                  alt="StudyCopilot Est. 2023"
                  width={600} // Adjust width as needed
                  height={400} // Adjust height as needed
                  priority={false}
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                  className="w-full h-auto object-cover" // Ensure image covers the area
                />
              </div>
            </div>
          </section>

          {/* Our Values */}
          <section className="bg-black text-white p-8 md:p-12 rounded-2xl">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-8 text-center">
              Our Values
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-gray-900 p-6 rounded-xl shadow-sm border border-gray-800">
                <div className="bg-tiffanyBlue/10 h-12 w-12 rounded-full flex items-center justify-center text-tiffanyBlue mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                    <path d="M5 3v16h16"></path>
                    <path d="m5 19 6-6"></path>
                    <path d="m2 6 3-3 3 3"></path>
                    <path d="m18 16 3 3-3 3"></path>
                  </svg>
                </div>
                <h3 className="text-xl font-bold mb-2 text-white">Continuous Improvement</h3>
                <p className="text-gray-300">
                  We're constantly evolving our platform based on research, feedback, and technological advancements to provide the best learning experience.
                </p>
              </div>

              <div className="bg-gray-900 p-6 rounded-xl shadow-sm border border-gray-800">
                <div className="bg-tiffanyBlue/10 h-12 w-12 rounded-full flex items-center justify-center text-tiffanyBlue mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                    <path d="M7 10v12"></path>
                    <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2h0a3.13 3.13 0 0 1 3 3.88Z"></path>
                  </svg>
                </div>
                <h3 className="text-xl font-bold mb-2 text-white">Accessibility</h3>
                <p className="text-gray-300">
                  We believe that quality education should be accessible to everyone, regardless of their background or circumstances.
                </p>
              </div>

              <div className="bg-gray-900 p-6 rounded-xl shadow-sm border border-gray-800">
                <div className="bg-tiffanyBlue/10 h-12 w-12 rounded-full flex items-center justify-center text-tiffanyBlue mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                    <path d="M17 6.1H3"></path>
                    <path d="M21 12.1H3"></path>
                    <path d="M15.1 18H3"></path>
                  </svg>
                </div>
                <h3 className="text-xl font-bold mb-2 text-white">Personalization</h3>
                <p className="text-gray-300">
                  We recognize that every student learns differently, which is why our platform adapts to individual learning styles and needs.
                </p>
              </div>
            </div>
          </section>

          {/* Our Team */}
          <section className="bg-black text-white p-8 md:p-12 rounded-2xl">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-8 text-center">
              Our Team
            </h2>
            <p className="text-lg text-gray-300 text-center max-w-3xl mx-auto mb-12">
              StudyCopilot is built by a team of passionate educators, engineers, and designers dedicated to improving education through technology.
            </p>

            <div className="flex justify-center gap-8"> {/* Changed grid to flex for centering */}
              {[ // Updated team member array
                {
                  name: "Andrei Paraschiv",
                  role: "AI Engineer",
                  bio: "", // Bio can be added if needed
                }
              ].map((member, index) => (
                <div key={index} className="flex flex-col items-center text-center">
                  <div className="bg-gray-900 h-24 w-24 rounded-full flex items-center justify-center text-3xl text-tiffanyBlue font-bold mb-4">
                    {member.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <h3 className="font-bold text-lg text-white">{member.name}</h3>
                  <p className="text-tiffanyBlue text-sm">{member.role}</p>
                  <p className="text-gray-300 text-sm mt-2">{member.bio}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Call to Action */}
          <section className="bg-tiffanyBlue rounded-2xl p-8 md:p-12 text-white">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-4">
                Join Our Learning Revolution
              </h2>
              <p className="text-lg opacity-90 mb-8">
                Experience the future of education with StudyCopilot. Transform your study materials into effective learning tools today.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/upload">
                  {/* Reverted back to standard Button with black style */}
                  <Button size="lg" className="bg-black text-white hover:bg-black/90 hover:shadow-[0_0_20px_5px_#0ABABA] transition-shadow duration-300"> {/* Made Tiffany Blue hover shadow more prominent */}
                    Get Started Now
                  </Button>
                </Link>
                <Link href="/contact">
                  <Button size="lg" variant="outline" className="bg-white text-black"> {/* Removed hover effect */}
                    Contact Us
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
