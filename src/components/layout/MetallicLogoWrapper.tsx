'use client'

import React from 'react'
import { MetallicPaint } from './MetallicPaint'

interface MetallicLogoWrapperProps {
  paintParams?: {
    patternScale?: number;
    refraction?: number;
    edge?: number;
    patternBlur?: number;
    liquid?: number;
    speed?: number;
  }
}

export function MetallicLogoWrapper({ paintParams }: MetallicLogoWrapperProps) {
  return (
    <MetallicPaint
      logoSrc="/logo-no-circles.svg"
      alt="StudyCopilot Logo"
      width={300} // Increased width to ensure all letters are visible
      height={53}
      params={paintParams}
    />
  )
}