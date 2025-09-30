import React from 'react'; // Explicit import workaround
import Image from 'next/image';

import {
  FileText,
  MessageCircle,
  Cpu, // Using Cpu instead of Brain/BrainCircuit
  Play,
  Zap,
  ListChecks,
  Film,
  Book
} from '@/lib/icons'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card'

const features = [
  {
    icon: <FileText className="h-12 w-12 text-tiffanyBlue" />,
    title: "PDF Upload",
    description: "Upload your study materials in PDF format and let our AI analyze the content."
  },
  {
    icon: <Image 
      src="/mindmap.png" 
      alt="Mind Map Icon" 
      width={48} 
      height={48} 
      className="text-tiffanyBlue"
      loading="lazy"
      placeholder="blur"
      blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
    />, // Replaced Zap icon with optimized Image
    title: "Mind Maps",
    description: "Visualize concepts and connections from your documents as interactive mind maps."
  },
  {
    icon: <ListChecks className="h-12 w-12 text-tiffanyBlue" />,
    title: "Quizzes & Tests",
    description: "Create personalized quizzes and tests to assess your knowledge and retention."
  },
  {
    icon: <Film className="h-12 w-12 text-tiffanyBlue" />,
    title: "Brainrot Videos",
    description: "Generate engaging educational videos with Minecraft backgrounds and casual narration."
  },
  {
    icon: <Cpu className="h-12 w-12 text-tiffanyBlue" />, // Replaced BrainCircuit with Cpu
    title: "AI Analysis",
    description: "Our AI analyzes your materials to extract key concepts and generate learning content."
  },
  {
    icon: <MessageCircle className="h-12 w-12 text-tiffanyBlue" />,
    title: "Copilot AI Tutor",
    description: "Get personalized help from our AI tutor whenever you have questions."
  }
]

import RollingGallery from './RollingGallery';

export function FeaturesSection() {
  // Create feature cards to pass to the RollingGallery
  const featureCards = features.map((feature, i) => (
    <Card key={i} className="h-full w-[280px] transition-all bg-gray-900 border-gray-800 text-white">
      <CardHeader>
        <div className="mb-4">{feature.icon}</div>
        <CardTitle className="text-xl">{feature.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <CardDescription className="text-base">{feature.description}</CardDescription>
      </CardContent>
    </Card>
  ));

  return (
    <section className="pt-16 pb-32 md:pt-24 md:pb-48 bg-black text-white"> {/* Increased bottom padding */}
      <div className="container">
        <div className="flex flex-col items-center text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4 text-white">
            Supercharge Your <span className="text-tiffanyBlue">Learning</span>
          </h2>
          <p className="text-lg text-gray-300 max-w-[800px]">
            Our platform offers a range of AI-powered tools to help you learn efficiently and effectively.
          </p>
        </div>
        <div className="-mt-32"> {/* Further increased negative margin */}
          <RollingGallery items={featureCards} autoplay={true} pauseOnHover={true} />
        </div>
      </div>
    </section>
  )
}
