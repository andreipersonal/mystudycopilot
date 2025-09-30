import React from 'react'; // Explicit import workaround
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import "@/styles/neon-button.css" // Import neon button styles
import "@/styles/liquid-metal-animation.css"
import "@/styles/MetallicPaint.css"
import "@/styles/quiz-styles.css" // Import quiz-specific styles
import { Header } from "@/components/layout/Header"
import { Footer } from "@/components/layout/Footer"
// Removed NeonBlobCursor import here, handled by wrapper
import MainLayoutWrapper from '@/components/layout/MainLayoutWrapper'; // Import the wrapper
// Removed RollingGallery import
// Removed unused cursor imports and comments
import { Providers } from "./providers";
import { WebVitalsTracker } from "@/components/WebVitalsTracker";
import SkipLink from "@/components/ui/SkipLink";
const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

export const metadata: Metadata = {
  title: "StudyCopilot - AI-Powered Learning Platform",
  description: "StudyCopilot is an AI-powered learning platform that transforms your study materials into effective and engaging learning tools.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "StudyCopilot",
  },
  icons: {
    icon: "/logo.svg",
    apple: "/logo-192.png",
  },
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#14b8a6",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">{/* Removed inline styles */}<body className={`min-h-screen font-sans antialiased text-foreground ${inter.variable}`}> {/* Use theme foreground */}
        {/* Wrap content with the layout wrapper */}
        <Providers>
        <WebVitalsTracker />
        <SkipLink />
        <MainLayoutWrapper>
          <div className="relative flex min-h-screen flex-col">
            <Header />
            <main id="main-content" role="main" className="flex-1 bg-black/70 p-4 md:p-6 lg:p-8">{children}</main>
            <Footer />
            {/* Cursor is now rendered conditionally inside MainLayoutWrapper */}
          </div>
        </MainLayoutWrapper>
        </Providers>
      </body>
    </html>
  )
}
