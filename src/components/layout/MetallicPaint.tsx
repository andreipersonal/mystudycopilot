'use client'
import React from 'react';

import { useEffect, useRef, useState, useCallback } from "react";
import "@/styles/MetallicPaint.css";

type ShaderParams = {
  patternScale: number;
  refraction: number;
  edge: number;
  patternBlur: number;
  liquid: number;
  speed: number;
};

const defaultParams: ShaderParams = {
  patternScale: 2,
  refraction: 0.015,
  edge: 1,
  patternBlur: 0.005,
  liquid: 0.07,
  speed: 0.3,
};

export function parseLogoImage(
  file: File
): Promise<{ imageData: ImageData; pngBlob: Blob }> {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  return new Promise((resolve, reject) => {
    if (!file || !ctx) {
      reject(new Error("Invalid file or context"));
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = function () {
      if (file.type === "image/svg+xml") {
        img.width = 1000;
        img.height = 1000;
      }

      const MAX_SIZE = 1000;
      const MIN_SIZE = 500;
      let width = img.naturalWidth;
      let height = img.naturalHeight;

      if (width > MAX_SIZE || height > MAX_SIZE || width < MIN_SIZE || height < MIN_SIZE) {
        if (width > height) {
          if (width > MAX_SIZE) {
            height = Math.round((height * MAX_SIZE) / width);
            width = MAX_SIZE;
          } else if (width < MIN_SIZE) {
            height = Math.round((height * MIN_SIZE) / width);
            width = MIN_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width = Math.round((width * MAX_SIZE) / height);
            height = MAX_SIZE;
          } else if (height < MIN_SIZE) {
            width = Math.round((width * MIN_SIZE) / height);
            height = MIN_SIZE;
          }
        }
      }

      canvas.width = width;
      canvas.height = height;

      const shapeCanvas = document.createElement("canvas");
      shapeCanvas.width = width;
      shapeCanvas.height = height;
      const shapeCtx = shapeCanvas.getContext("2d")!;
      shapeCtx.drawImage(img, 0, 0, width, height);

      const shapeImageData = shapeCtx.getImageData(0, 0, width, height);
      const data = shapeImageData.data;
      const shapeMask = new Array(width * height).fill(false);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const idx4 = (y * width + x) * 4;
          const r = data[idx4];
          const g = data[idx4 + 1];
          const b = data[idx4 + 2];
          const a = data[idx4 + 3];
          
          // Detect non-transparent pixels to create the shape mask
          if (a > 20) {
            shapeMask[y * width + x] = true;
          }
        }
      }

      // Draw the original image
      ctx.drawImage(img, 0, 0, width, height);
      
      // Get the image data for processing
      const imageData = ctx.getImageData(0, 0, width, height);
      
      // Convert to PNG for display
      canvas.toBlob((blob) => {
        if (blob) {
          resolve({
            imageData,
            pngBlob: blob
          });
        } else {
          reject(new Error("Failed to create blob"));
        }
      }, 'image/png');
    };

    img.onerror = function() {
      reject(new Error("Failed to load image"));
    };

    // Load from file
    const reader = new FileReader();
    reader.onload = function(e) {
      if (e.target?.result) {
        img.src = e.target.result as string;
      } else {
        reject(new Error("Failed to read file"));
      }
    };
    reader.readAsDataURL(file);
  });
}

interface MetallicPaintProps {
  className?: string;
  logoSrc: string;
  alt: string;
  width: number;
  height: number;
  params?: Partial<ShaderParams>;
}

export function MetallicPaint({ 
  className = "", 
  logoSrc, 
  alt, 
  width, 
  height,
  params: customParams 
}: MetallicPaintProps) {
  // Merge default params with custom params
  const [params, setParams] = useState<ShaderParams>({
    ...defaultParams,
    ...customParams
  });

  const svgRef = useRef<SVGSVGElement>(null);
  const requestRef = useRef<number>();
  const previousTimeRef = useRef<number>();
  const turbulenceRef = useRef<SVGFETurbulenceElement>(null);
  const displacementMapRef = useRef<SVGFEDisplacementMapElement>(null);
  
  // Animation loop for the metallic paint effect
  const animate = useCallback((time: number) => {
    if (previousTimeRef.current !== undefined) {
      // Update the turbulence filter to create the liquid animation
      if (turbulenceRef.current) {
        // Slowly changing the seed creates the flowing liquid effect
        const newSeed = (time * params.speed * 0.005) % 100;
        turbulenceRef.current.setAttribute('seed', newSeed.toString());
        
        // Update baseFrequency based on patternScale
        const baseFreq = (1 / params.patternScale) * 0.05;
        
        // Create multi-directional ripples by varying x and y frequencies independently
        const baseFreqX = baseFreq * (1 + Math.sin(time * 0.0003) * 0.15);
        const baseFreqY = baseFreq * (1 + Math.cos(time * 0.0004) * 0.15);
        
        turbulenceRef.current.setAttribute('baseFrequency', `${baseFreqX} ${baseFreqY}`);
      }
      
      // Animate displacement map for dynamic liquid effect
      if (displacementMapRef.current) {
        const pulseScale = params.liquid * 10 + Math.sin(time * 0.001) * params.liquid * 2;
        displacementMapRef.current.setAttribute('scale', pulseScale.toString());
      }
    }
    
    previousTimeRef.current = time;
    requestRef.current = requestAnimationFrame(animate);
  }, [params.speed, params.patternScale, params.liquid]);
  
  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [params, animate]);
  
  // Update filter parameters when params change
  useEffect(() => {
    if (!svgRef.current) return;
    
    const feGaussianBlur = svgRef.current.querySelector('feGaussianBlur[result="edgeBlur"]');
    if (feGaussianBlur) {
      feGaussianBlur.setAttribute('stdDeviation', params.edge.toString());
    }
    
    const feGaussianBlurPattern = svgRef.current.querySelector('feGaussianBlur[result="patternBlur"]');
    if (feGaussianBlurPattern) {
      feGaussianBlurPattern.setAttribute('stdDeviation', params.patternBlur.toString());
    }
    
    const feDisplacementMap = svgRef.current.querySelector('feDisplacementMap');
    if (feDisplacementMap) {
      feDisplacementMap.setAttribute('scale', (params.refraction * 100).toString());
    }
  }, [params]);

  return (
    <div className={`metallic-paint ${className}`}>
      <svg 
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg" 
        viewBox={`0 0 ${width} ${height}`} 
        width={width} 
        height={height}
      >
        <defs>
          {/* Metallic paint filter */}
          <filter id="metallicPaint" x="-20%" y="-20%" width="140%" height="140%">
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
            
            {/* Combine all reflections with source for complex metallic sheen */}
            <feComposite in="SourceGraphic" in2="specular2" operator="arithmetic" 
              k1="0" k2="1" k3="1" k4="0" result="metallic1"/>
            <feComposite in="metallic1" in2="specular4" operator="arithmetic" 
              k1="0" k2="1" k3="0.5" k4="0" result="metallic"/>
            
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
            
            {/* Refraction parameter controls wave amplitude */}
            <feDisplacementMap 
              ref={displacementMapRef}
              in="metallic" 
              in2="turbulence" 
              scale={params.refraction * 100} 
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
            
            {/* Final composition */}
            <feComposite in="patternBlur" in2="edgeBlur" operator="over" result="final"/>
            
            {/* Add a subtle glow for the metallic sheen */}
            <feGaussianBlur in="final" stdDeviation="0.5" result="glow"/>
            <feComposite in="glow" in2="final" operator="over"/>
          </filter>
          
          {/* Gradient for metallic appearance */}
          <linearGradient id="metallicGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#111111" stopOpacity="1.0" />  {/* Darkest Black */}
            <stop offset="45%" stopColor="#333333" stopOpacity="1.0" />  {/* Dark Grey Highlight */}
            <stop offset="55%" stopColor="#222222" stopOpacity="1.0" />  {/* Slightly Lighter Black */}
            <stop offset="100%" stopColor="#111111" stopOpacity="1.0" />
          </linearGradient> {/* Added closing tag */}
        </defs>
        
        {/* Image with metallic paint effect */}
        <image 
          href={logoSrc} 
          width={width} 
          height={height} 
          // filter="url(#metallicPaint)" // Removed filter to eliminate potential background
          className="metallic-element"
        />
      </svg>
      {/* Removed moving highlight overlay */}
      <div className="metallic-highlight"></div>
    </div>
  );
}