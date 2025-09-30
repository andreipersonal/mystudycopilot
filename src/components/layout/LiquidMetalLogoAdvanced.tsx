'use client'

import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils'; // Assuming this path is correct despite editor error
import { MetallicPaint } from "./MetallicPaint"; // Corrected import

// Path to the logo SVG in the public directory
const logoPath = '/logo-no-circles.svg';

interface MetallicLogoProps {
  className?: string;
}

export function LiquidMetalLogoAdvanced({ className }: MetallicLogoProps) {

  // Define the parameters for the metallic paint effect
  const metallicParams = {
    edge: 2,
    patternBlur: 0.005,
    patternScale: 2,
    refraction: 0.015, // Controls wave amplitude
    speed: 0.3,
    liquid: 0.07 // This might control the 'liquify' intensity, adjust as needed
  };

  // Define dimensions for the logo display
  // Set large dimensions passed as props
  const logoWidth = 400;
  const logoHeight = 100;

  return (
    <Link href="/" className={cn('flex items-center', className)}>
      {/* Container for the MetallicPaint component - Adjusted height class */}
      <div className="relative" style={{ width: 'auto', height: 'auto', background: 'transparent' }}> {/* Allow container to adapt */}
        <MetallicPaint
          logoSrc={logoPath}
          alt="StudyCopilot Logo"
          width={logoWidth}
          height={logoHeight}
          params={metallicParams}
        />
      </div>
    </Link>
  );
}