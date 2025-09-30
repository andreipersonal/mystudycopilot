'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'
import { useState, useEffect } from 'react'

interface LogoProps {
  className?: string
}

export function Logo({ className }: LogoProps) {
  const [motionComponents, setMotionComponents] = useState<any>(null)

  useEffect(() => {
    // Dynamically import framer-motion to reduce initial bundle size
    const loadFramerMotion = async () => {
      try {
        const { motion } = await import('framer-motion')
        setMotionComponents({ motion })
      } catch (error) {
        console.error('Error loading framer-motion:', error)
      }
    }
    
    loadFramerMotion()
  }, [])

  const logoContent = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 800 120"
      className="h-14 w-auto"
    >
      <text
        x="60"
        y="80"
        fontFamily="Arial, sans-serif"
        fontSize="40"
        fontWeight="bold"
        style={{ fill: '#000000 !important' }}
        letterSpacing="-2"
      >
        StudyCopilot
      </text>
    </svg>
  )

  return (
    <Link href="/" className={cn('flex items-center', className)} aria-label="StudyCopilot - Go to homepage">
      {motionComponents ? (
        <motionComponents.motion.div
          whileHover={{ scale: 1.05 }}
          transition={{ type: 'spring', stiffness: 400, damping: 10 }}
          className="relative cursor-pointer"
        >
          {logoContent}
        </motionComponents.motion.div>
      ) : (
        <div className="relative cursor-pointer hover:scale-105 transition-transform duration-200">
          {logoContent}
        </div>
      )}
    </Link>
  )
}