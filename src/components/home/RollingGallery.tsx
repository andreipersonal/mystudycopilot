"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo, memo, ReactNode } from 'react';
import { motion, useMotionValue, useAnimation, useTransform } from 'framer-motion';
import { debounce } from 'lodash';
import "@/styles/RollingGallery.css";

interface RollingGalleryProps {
  autoplay?: boolean;
  pauseOnHover?: boolean;
  items: ReactNode[];
}

const RollingGallery: React.FC<RollingGalleryProps> = memo(({ autoplay = true, pauseOnHover = true, items = [] }) => {
  const [isScreenSizeSm, setIsScreenSizeSm] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isHovering, setIsHovering] = useState(false); // State for hover speed control
  const hoveringRef = useRef(isHovering); // Ref to track latest hover state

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

  useEffect(() => {
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [handleResize]);

  // Handle client-side only code
  useEffect(() => {
    setIsMounted(true);
    setIsScreenSizeSm(window.innerWidth <= 640);
  }, []);

  // Import framer-motion hooks directly - this ensures consistent hook calls
  const rotation = useMotionValue(0);
  const controls = useAnimation();

  // Memoize animation settings - moved before usage to avoid initialization error
  const animationSettings = useMemo(() => ({
    duration: 20,
    ease: "linear" as const,
    repeat: Infinity,
  }), []);

  // Memoize cylinder width calculation
  const cylinderWidth = useMemo(() => {
    return isScreenSizeSm ? 1100 : 1800;
  }, [isScreenSizeSm]);

  // Memoize face count calculation
  const faceCount = useMemo(() => {
    return items.length;
  }, [items.length]);

  // Memoize drag factor calculation - moved before usage to avoid initialization error
  const dragFactor = useMemo(() => {
    return isScreenSizeSm ? 0.05 : 0.1;
  }, [isScreenSizeSm]);

  const rotateCylinder = useCallback(async () => {
    if (!autoplay || hoveringRef.current) return;
    
    await controls.start({
      rotateY: rotation.get() - 360,
      transition: animationSettings,
    });
    
    rotation.set(rotation.get() - 360);
    rotateCylinder(); // Continue the loop
  }, [autoplay, controls, rotation, animationSettings]);

  useEffect(() => {
    if (autoplay && !isHovering) {
      rotateCylinder();
    } else {
      controls.stop();
    }
  }, [autoplay, isHovering, rotateCylinder, controls]);

  const handleDrag = useCallback((_: any, info: any) => {
    const offset = info.offset.x * dragFactor;
    rotation.set(rotation.get() + offset);
  }, [rotation, dragFactor]);

  const handleMouseEnter = useCallback(() => {
    if (pauseOnHover) {
      setIsHovering(true);
    }
  }, [pauseOnHover]);

  const handleMouseLeave = useCallback(() => {
    if (pauseOnHover) {
      setIsHovering(false);
    }
  }, [pauseOnHover]);

  const rotateY = useTransform(rotation, (value: number) => `${value}deg`);

  // Early return if not mounted - this is safe because all hooks are called above
  if (!isMounted) {
    return (
      <div className="rolling-gallery-container">
        <div className="rolling-gallery-loading">
          <div className="loading-spinner" />
          <span>Loading gallery...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rolling-gallery-container">
      <div className="rolling-gallery-scene">
        <motion.div
          className="rolling-gallery-cylinder"
          style={{
            rotateY,
            width: `${cylinderWidth}px`,
            height: `${cylinderWidth}px`,
          }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          onDrag={handleDrag}
          animate={controls}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          {items.map((item, index) => {
            const rotateY = (360 / faceCount) * index;
            const translateZ = cylinderWidth / 2;

            return (
              <div
                key={index}
                className="rolling-gallery-face"
                style={{
                  transform: `rotateY(${rotateY}deg) translateZ(${translateZ}px)`,
                }}
              >
                {item}
              </div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
});

RollingGallery.displayName = 'RollingGallery';

export default RollingGallery;