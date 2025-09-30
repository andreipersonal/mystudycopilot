"use client";

import React from 'react';
import { useEffect, useRef, useState, ReactNode, useCallback, memo, useMemo } from "react";
import { motion, useMotionValue, useAnimation, useTransform, PanInfo } from "framer-motion";
import "@/styles/RollingGallery.css";

interface QuizGalleryProps {
  autoplay?: boolean;
  pauseOnHover?: boolean;
  items: ReactNode[];
}

// Debounce function to limit how often a function can be called
const debounce = <T extends unknown[]>(func: (...args: T) => void, wait: number) => {
  let timeout: NodeJS.Timeout;
  return function executedFunction(...args: T) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

const QuizGallery: React.FC<QuizGalleryProps> = memo(({ autoplay = true, pauseOnHover = true, items = [] }) => {
  const [isScreenSizeSm, setIsScreenSizeSm] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isHovering, setIsHovering] = useState(false); // State for hover speed control
  const hoveringRef = useRef(isHovering); // Ref to track latest hover state

  // Handle client-side only code
  useEffect(() => {
    setIsMounted(true);
    setIsScreenSizeSm(window.innerWidth <= 640);
  }, []);

  // Keep hoveringRef updated with the latest state
  useEffect(() => {
    hoveringRef.current = isHovering;
  }, [isHovering]);
  
  // Memoize the resize handler to prevent recreation on each render
  const handleResize = useCallback(() => {
    const debouncedResize = debounce(() => {
      setIsScreenSizeSm(window.innerWidth <= 640);
    }, 200);
    debouncedResize();
  }, []);

  // Use useMemo to prevent recalculation on every render
  const calculations = useMemo(() => {
    // Optimize cylinder width based on screen size for better performance
    const cylinderWidth = isScreenSizeSm ? 800 : 1400; // Further reduced width for better performance
    const faceCount = items.length;
    // Optimize face width for better spacing and performance
    const faceWidth = (cylinderWidth / faceCount) * 1.4; // Slightly reduced multiplier for better performance
    // Optimize drag factor based on screen size
    const dragFactor = isScreenSizeSm ? 0.012 : 0.01; // Further reduced for smoother drag
    // Calculate optimal radius for smoother rotation
    const radius = cylinderWidth / (2 * Math.PI);
    
    return { cylinderWidth, faceCount, faceWidth, dragFactor, radius };
  }, [isScreenSizeSm, items.length]);
  
  // Animation settings for smoother transitions
  const animationSettings = useMemo(() => ({
    duration: 0.5, // Reduced duration for smoother performance
    ease: [0.1, 0.0, 0.1, 1], // Flatter cubic-bezier for smoother motion
    rotationIncrement: 360 / calculations.faceCount
  }), [calculations.faceCount]);

  const rotation = useMotionValue(0);
  const controls = useAnimation();
  const autoplayRef = useRef<number>();
  const lastTimestampRef = useRef<number>(0); // Ref for last timestamp in animation loop

  // Optimized drag handler with smoother response
  const handleDrag = useCallback((_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    rotation.set(rotation.get() + info.offset.x * calculations.dragFactor);
  }, [calculations.dragFactor, rotation]);

  // Enhanced drag end handler with improved spring physics
  const handleDragEnd = useCallback((_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    controls.start({
      rotateY: rotation.get() + info.velocity.x * calculations.dragFactor,
      transition: { 
        type: "spring", 
        stiffness: 25, // Further reduced stiffness for smoother motion
        damping: 25,   // Increased damping to prevent oscillation
        mass: 0.15,    // Further reduced mass for faster response
        restDelta: 0.001, // Smaller rest delta for more precise stopping
        restSpeed: 0.001, // Smaller rest speed for smoother finish
        ease: "easeOut"
      },
    });
  }, [controls, calculations.dragFactor, rotation]);

  // Memoized transform function for better performance
  const transform = useTransform(rotation, (value) => {
    return `rotate3d(0, 1, 0, ${value}deg)`;
  });

  // Define animation speeds
  const slowRotationSpeed = 0.015; // Slightly faster default slow speed
  const fastRotationSpeed = 0.04; // Faster speed for hover

  // Memoized animation logic
  const animateRotation = useCallback((timestamp: number, lastTimestampRef: React.MutableRefObject<number>) => {
    // Initialize timestamp on first run
    if (!lastTimestampRef.current) {
      lastTimestampRef.current = timestamp;
      autoplayRef.current = requestAnimationFrame((ts) => animateRotation(ts, lastTimestampRef));
      return;
    }

    // Calculate time elapsed since last frame
    const deltaTime = timestamp - lastTimestampRef.current;
    lastTimestampRef.current = timestamp;

    // Select speed based on the latest hover state from the ref
    const currentSpeed = hoveringRef.current ? fastRotationSpeed : slowRotationSpeed;
    // Calculate smooth rotation increment based on elapsed time and current speed
    const rotationIncrement = currentSpeed * deltaTime;

    // Get current rotation and apply the increment
    const currentRotation = rotation.get();
    const newRotation = currentRotation - rotationIncrement; // Negative for clockwise rotation

    // Apply rotation directly
    rotation.set(newRotation);

    // Continue the animation loop
    autoplayRef.current = requestAnimationFrame((ts) => animateRotation(ts, lastTimestampRef));
  }, [rotation, slowRotationSpeed, fastRotationSpeed]); // Dependencies for the animation logic
  
  // Cleanup function to properly cancel animation frames
  const cleanupAutoplay = useCallback(() => {
    if (autoplayRef.current) {
      cancelAnimationFrame(autoplayRef.current);
      autoplayRef.current = undefined;
    }
  }, []);
  
  // Effect to manage the animation loop lifecycle
  useEffect(() => {
    // Clear any existing frame on re-run
    cleanupAutoplay();
    lastTimestampRef.current = 0; // Reset timestamp

    if (autoplay && isMounted) {
      // Start the animation loop directly
      autoplayRef.current = requestAnimationFrame((ts) => animateRotation(ts, lastTimestampRef));
    }

    // Cleanup function
    return cleanupAutoplay;
  // Depend on autoplay, isMounted, and the memoized animateRotation function
  }, [autoplay, isMounted, animateRotation, cleanupAutoplay]);

  // Add debounced resize listener
  useEffect(() => {
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [handleResize]);

  // Optimized pause on hover with smooth transition
  // Simplified hover handlers - only set state
  const handleMouseEnter = useCallback(() => {
    setIsHovering(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsHovering(false);
  }, []);

  // Don't render the carousel until client-side hydration is complete
  if (!isMounted) {
    return (
      <div className="gallery-container">
        <div className="flex justify-center items-center h-full">
          <div className="animate-pulse bg-gray-800 rounded-xl w-full h-[300px]"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="gallery-container">
      <div className="gallery-gradient gallery-gradient-left"></div>
      <div className="gallery-gradient gallery-gradient-right"></div>
      <div className="gallery-content">
        <motion.div
          className="gallery-track"
          style={{ transform }}
          animate={controls}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.05} // Reduced elasticity for more precise control
          dragTransition={{ power: 0.15, timeConstant: 200 }} // Optimized drag transition
          onDrag={handleDrag}
          onDragEnd={handleDragEnd}
          onMouseEnter={pauseOnHover ? handleMouseEnter : undefined}
          onMouseLeave={pauseOnHover ? handleMouseLeave : undefined}
        >
          {items.map((item, i) => {
            // Calculate the angle for each item based on its position
            const angle = (i / items.length) * 360;
            // Calculate the 3D position using trigonometry
            const x = calculations.radius * Math.sin((angle * Math.PI) / 180);
            const z = calculations.radius * Math.cos((angle * Math.PI) / 180);
            
            return (
              <motion.div
                key={i}
                className="gallery-item"
                style={{
                  position: "absolute",
                  transform: `translateX(${x}px) translateZ(${z}px) rotateY(${angle}deg)`,
                  transformOrigin: `center center -${calculations.radius}px`,
                  zIndex: z < 0 ? 0 : 1, // Items in front have higher z-index
                  opacity: z < 0 ? 0.7 : 1, // Items in back are slightly transparent
                  filter: z < 0 ? "brightness(0.7)" : "brightness(1)", // Items in back are darker
                  scale: z < 0 ? 0.9 : 1, // Items in back are slightly smaller
                }}
              >
                {item}
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
});

QuizGallery.displayName = "QuizGallery";

export default QuizGallery;