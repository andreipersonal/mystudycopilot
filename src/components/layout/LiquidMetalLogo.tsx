'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'
import { useState, useEffect, useRef, useCallback } from 'react'
import { motion } from 'framer-motion'

interface LiquidMetalLogoProps {
  className?: string
}

export function LiquidMetalLogo({ className }: LiquidMetalLogoProps) {
  // Using the exact parameters specified in the requirements
  const [params, setParams] = useState({
    edge: 0.24, // Controlled edge parameter as specified
    patternBlur: 0.019, // Slight smudging during motion as specified
    liquify: 0.51, // Controls wave amplitude and frequency as specified
    speed: 0.3, // Moderate tempo for smooth transitions as specified
    patternScale: 2.0,
    dispersion: 0 // Disabled to prevent fragmentation as specified
  })
  
  // State to track hover status
  const [isHovered, setIsHovered] = useState(false)
  // State to track animation progress for the text reveal
  const [hoverProgress, setHoverProgress] = useState(0)

  const svgRef = useRef<SVGSVGElement>(null)
  const requestRef = useRef<number>()
  const previousTimeRef = useRef<number>()
  const turbulenceRef = useRef<SVGFETurbulenceElement>(null)
  const clipPathRef = useRef<SVGClipPathElement>(null)
  
  // Animation loop for the liquid effect with enhanced multi-directional ripples
  const animate = useCallback((time: number) => {
    if (previousTimeRef.current !== undefined) {
      const deltaTime = time - previousTimeRef.current
      
      // Update the turbulence filter to create the liquid animation
      if (turbulenceRef.current) {
        // Slowly changing the seed creates the flowing liquid effect
        const newSeed = (time * params.speed * 0.005) % 100
        turbulenceRef.current.setAttribute('seed', newSeed.toString())
        
        // Update baseFrequency based on patternScale - lower values create larger waves
        const baseFreq = (1 / params.patternScale) * 0.05
        
        // Create multi-directional ripples by varying x and y frequencies independently
        // This creates more organic, water-like motion as specified
        const baseFreqX = baseFreq * (1 + Math.sin(time * 0.0003) * 0.15 + Math.cos(time * 0.0007) * 0.1)
        const baseFreqY = baseFreq * (1 + Math.cos(time * 0.0004) * 0.15 + Math.sin(time * 0.0006) * 0.1)
        
        turbulenceRef.current.setAttribute('baseFrequency', `${baseFreqX} ${baseFreqY}`)
      }
      
      // Update the clip path for the text reveal animation when hovered
      if (clipPathRef.current && isHovered) {
        // Increase the hover progress for the text reveal animation - slower for smoother transition
        setHoverProgress(prev => Math.min(prev + 0.025, 1))
      } else if (clipPathRef.current && !isHovered) {
        // Decrease the hover progress when not hovered - slower for smoother transition
        setHoverProgress(prev => Math.max(prev - 0.025, 0))
      }
    }
    
    previousTimeRef.current = time
    requestRef.current = requestAnimationFrame(animate)
  }, [params.speed, params.patternScale, isHovered])
  
  useEffect(() => {
    // Always run the animation for continuous liquid metal effect
    requestRef.current = requestAnimationFrame(animate)
    
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current)
      }
    }
  }, [params, isHovered, animate])
  
  // Update filter parameters when params change
  useEffect(() => {
    if (!svgRef.current) return
    
    const feGaussianBlur = svgRef.current.querySelector('feGaussianBlur[result="edgeBlur"]')
    if (feGaussianBlur) {
      feGaussianBlur.setAttribute('stdDeviation', params.edge.toString())
    }
    
    const feGaussianBlurPattern = svgRef.current.querySelector('feGaussianBlur[result="patternBlur"]')
    if (feGaussianBlurPattern) {
      feGaussianBlurPattern.setAttribute('stdDeviation', params.patternBlur.toString())
    }
    
    const feDisplacementMap = svgRef.current.querySelector('feDisplacementMap')
    if (feDisplacementMap) {
      feDisplacementMap.setAttribute('scale', (params.liquify * 10).toString())
    }
  }, [params])

  // Calculate the width for the clip path based on hover progress
  const clipWidth = hoverProgress * 100

  return (
    <Link href="/" className={cn('flex items-center', className)}>
      <motion.div
        whileHover={{ scale: 1.05 }}
        transition={{ type: 'spring', stiffness: 300, damping: 15 }}
        className="relative cursor-pointer"
        style={{ 
          background: 'transparent', 
          padding: '10px', 
          borderRadius: '8px',
          transition: 'all 0.3s ease-in-out'
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <svg 
          ref={svgRef}
          xmlns="http://www.w3.org/2000/svg" 
          viewBox="0 0 350 60" 
          width="250" 
          height="53"
          className="h-10 w-auto"
        >
          <defs>
            {/* Liquid metal filter */}
            <filter id="liquidMetal" x="-20%" y="-20%" width="140%" height="140%">
              {/* Base metallic look with 3D depth */}
              <feGaussianBlur in="SourceAlpha" stdDeviation="1" result="blur"/>
              
              {/* Primary specular highlight - simulated directional light */}
              <feSpecularLighting in="blur" surfaceScale="14" specularConstant="1.5" 
                specularExponent="45" lightingColor="#FFFFFF" result="specular">
                <feDistantLight azimuth="45" elevation="45"/>
              </feSpecularLighting>
              <feComposite in="specular" in2="SourceAlpha" operator="in" result="specular2"/>
              
              {/* Secondary highlights - creates bright reflections on convex surfaces */}
              <feSpecularLighting in="blur" surfaceScale="8" specularConstant="1.1" 
                specularExponent="45" lightingColor="#FFFFFF" result="specular3">
                <fePointLight x="60" y="25" z="150"/>
              </feSpecularLighting>
              <feComposite in="specular3" in2="SourceAlpha" operator="in" result="specular4"/>
              
              {/* Tertiary highlight from another angle */}
              <feSpecularLighting in="blur" surfaceScale="9" specularConstant="0.9" 
                specularExponent="35" lightingColor="#FFFFFF" result="specular5">
                <fePointLight x="280" y="35" z="80"/>
              </feSpecularLighting>
              <feComposite in="specular5" in2="SourceAlpha" operator="in" result="specular6"/>
              
              {/* Combine all reflections with source for complex metallic sheen */}
              <feComposite in="SourceGraphic" in2="specular2" operator="arithmetic" 
                k1="0" k2="1" k3="1" k4="0" result="metallic1"/>
              <feComposite in="metallic1" in2="specular4" operator="arithmetic" 
                k1="0" k2="1" k3="0.5" k4="0" result="metallic2"/>
              <feComposite in="metallic2" in2="specular6" operator="arithmetic" 
                k1="0" k2="1" k3="0.3" k4="0" result="metallic"/>
              
              {/* Edge effect */}
              <feGaussianBlur in="SourceAlpha" stdDeviation={params.edge} result="edgeBlur"/>
              
              {/* Liquid distortion effect */}
              <feTurbulence 
                ref={turbulenceRef}
                type="turbulence" 
                baseFrequency="0.05" 
                numOctaves="3" 
                seed="0" 
                result="turbulence"
              />
              
              {/* Liquify parameter controls wave amplitude and frequency */}
              <feDisplacementMap 
                in="metallic" 
                in2="turbulence" 
                scale={params.liquify * 10} 
                xChannelSelector="R" 
                yChannelSelector="G" 
                result="displacedMetallic"
              />
              
              {/* Pattern Blur for slight smudging during motion */}
              <feGaussianBlur 
                in="displacedMetallic" 
                stdDeviation={params.patternBlur} 
                result="patternBlur"
              />
              
              {/* Ambient occlusion to enhance depth in crevices */}
              <feDiffuseLighting in="edgeBlur" surfaceScale="2" diffuseConstant="0.5" result="ao">
                <feDistantLight azimuth="45" elevation="60"/>
              </feDiffuseLighting>
              <feComposite in="patternBlur" in2="ao" operator="arithmetic" k1="1" k2="0" k3="0.3" k4="0" result="withAO"/>
              
              {/* Final composition with highlights on convex surfaces */}
              <feComposite in="withAO" in2="edgeBlur" operator="over" result="final"/>
              
              {/* Add a subtle glow for the metallic sheen */}
              <feGaussianBlur in="final" stdDeviation="0.5" result="glow"/>
              <feComposite in="glow" in2="final" operator="over"/>
            </filter>
            
            {/* Clip path for the text reveal animation */}
            <clipPath id="revealClip" ref={clipPathRef}>
              <rect x="0" y="0" width={`${clipWidth}%`} height="100%" />
            </clipPath>
            
            {/* Tiffany blue glow filter for the hover effect */}
            <filter id="tiffanyGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2" result="blur" />
              <feFlood floodColor="#0ABAB5" floodOpacity="0.7" result="glowColor" />
              <feComposite in="glowColor" in2="blur" operator="in" result="softGlow" />
              <feComposite in="SourceGraphic" in2="softGlow" operator="over" />
            </filter>
          </defs>
          
          {/* Black text with liquid metal effect */}
          <text 
            x="10" 
            y="40" 
            fontFamily="'Segoe Script', 'Brush Script MT', cursive" 
            fontSize="30" 
            fontWeight="bold" 
            fill="#000000"
            style={{ 
              letterSpacing: '0.5px',
              textShadow: '0 0 8px white, 0 0 15px white, 0 0 20px white'
            }}
            textAnchor="start"
          >
            StudyCopilot
          </text>
          
          {/* Tiffany blue text that reveals on hover with the clip path */}
          
          {/* Border line that animates with the text reveal */}
          <line 
            x1={10 + clipWidth * 1.8} 
            y1="15" 
            x2={10 + clipWidth * 1.8} 
            y2="45" 
            stroke="#0ABAB5" 
            strokeWidth="6" 
            opacity={hoverProgress > 0 ? 1 : 0}
            style={{ 
              filter: 'url(#tiffanyGlow)',
              transition: 'opacity 0.5s ease, x1 0.5s ease, x2 0.5s ease'
            }}
            className="tiffany-glow"
          />
        </svg>
      </motion.div>
    </Link>
  )
}