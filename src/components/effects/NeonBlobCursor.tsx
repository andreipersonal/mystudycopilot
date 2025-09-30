'use client';

import React, { useState, useEffect, useRef } from 'react';
import './NeonBlobCursor.css';

// Simple throttle implementation
const throttle = <T extends unknown[]>(func: (...args: T) => void, limit: number) => {
  let inThrottle: boolean;
  let lastFunc: ReturnType<typeof setTimeout>;
  let lastRan: number;
  return {
    run: function(this: unknown, ...args: T) {
      if (!inThrottle) {
        func.apply(this, args);
        lastRan = Date.now();
        inThrottle = true;
        setTimeout(() => {
          inThrottle = false;
        }, limit);
      } else {
        clearTimeout(lastFunc);
        lastFunc = setTimeout(() => {
          if ((Date.now() - lastRan) >= limit) {
            func.apply(this, args);
            lastRan = Date.now();
          }
        }, limit - (Date.now() - lastRan));
      }
    },
    cancel: () => { // Add cancel method
        clearTimeout(lastFunc);
        inThrottle = false;
    }
  };
};


interface TrailParticle {
  id: number;
  x: number;
  y: number;
  timestamp: number;
}

const NeonBlobCursor = () => {
  const [position, setPosition] = useState({ x: -100, y: -100 });
  const [isVisible, setIsVisible] = useState(false);
  const [isHoveringLink, setIsHoveringLink] = useState(false);
  const [trailParticles, setTrailParticles] = useState<TrailParticle[]>([]);
  const cursorRef = useRef<HTMLDivElement>(null);

  // Refs for animation physics
  const previousPosition = useRef({ x: -100, y: -100 });
  const positionRef = useRef({ x: -100, y: -100 }); // Ref to store latest position for animation loop
  const velocity = useRef({ x: 0, y: 0 });
  const angle = useRef(0);
  const scale = useRef({ x: 1, y: 1 });
  const animationFrameRef = useRef<number>();

  const trailDuration = 500; // ms for particle to fade
  const trailInterval = 50; // ms between adding particles

  // --- Trail Logic ---
  const addTrailParticle = () => { // No longer needs x, y directly
    // Use the smoothed velocity from the animation loop's ref
    const velX = velocity.current.x;
    const velY = velocity.current.y;
    const speed = Math.sqrt(velX**2 + velY**2);

    // Only add particle if moving significantly
    if (speed < 1) return;

    // Normalize velocity vector
    const normVelX = velX / speed;
    const normVelY = velY / speed;

    // Offset distance behind cursor (adjust as needed)
    const offsetDistance = 15;

    // Calculate particle position behind the current cursor position
    const particleX = positionRef.current.x - normVelX * offsetDistance;
    const particleY = positionRef.current.y - normVelY * offsetDistance;

    setTrailParticles((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        x: particleX, // Position behind cursor based on velocity
        y: particleY,
        timestamp: Date.now()
      },
    ]);
  };
  // Throttle adding particles
  const throttledAddTrail = useRef(throttle(addTrailParticle, trailInterval)).current;

  // --- Animation Loop (Stretching + Position) ---
  useEffect(() => {
    const animate = () => {
      if (!cursorRef.current) {
        animationFrameRef.current = requestAnimationFrame(animate);
        return;
      }

      // Calculate velocity using ref
      const dx = positionRef.current.x - previousPosition.current.x;
      const dy = positionRef.current.y - previousPosition.current.y;
      velocity.current.x += (dx - velocity.current.x) * 0.1; // Smoothing
      velocity.current.y += (dy - velocity.current.y) * 0.1;

      // Calculate speed and angle
      const speed = Math.sqrt(velocity.current.x**2 + velocity.current.y**2);
      if (speed > 0.1) {
        angle.current = Math.atan2(velocity.current.y, velocity.current.x) * (180 / Math.PI);
      }

      // Calculate scale based on speed
      const maxStretch = 1.5;
      const minStretch = 0.8;
      const speedFactor = Math.min(speed * 0.05, 1);
      scale.current.x = 1 + (maxStretch - 1) * speedFactor;
      scale.current.y = 1 - (1 - minStretch) * speedFactor;

      // Determine target scale (enlarge on link hover)
      const targetScaleX = isHoveringLink ? 1.3 : scale.current.x;
      const targetScaleY = isHoveringLink ? 1.3 : scale.current.y;

      // Smooth position update (lerp) towards latest ref position
      const currentTransform = cursorRef.current.style.transform || '';
      const match = currentTransform.match(/translate\(([^p]+)px,\s*([^p]+)px\)/);
      const currentX = match ? parseFloat(match[1]) : positionRef.current.x;
      const currentY = match ? parseFloat(match[2]) : positionRef.current.y;
      const lerpFactor = 0.2;
      const smoothedX = currentX + (positionRef.current.x - currentX) * lerpFactor;
      const smoothedY = currentY + (positionRef.current.y - currentY) * lerpFactor;

      // Apply transform including position, rotation, and scale
      cursorRef.current.style.transform = `translate(${smoothedX}px, ${smoothedY}px) rotate(${angle.current}deg) scaleX(${targetScaleX}) scaleY(${targetScaleY})`;

      // Update previous position for next frame's velocity calculation
      previousPosition.current.x = smoothedX;
      previousPosition.current.y = smoothedY;

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isHoveringLink]); // Only depends on hover state for target scale

  // --- Event Listeners & Trail Cleanup ---
  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      const newPos = { x: event.clientX, y: event.clientY };
      setPosition(newPos); // Update state for potential use elsewhere (though animation uses ref)
      positionRef.current = newPos; // Update ref for animation loop
      throttledAddTrail.run(); // Call throttled function
      if (!isVisible) setIsVisible(true);
    };

    const handleMouseEnterBody = () => setIsVisible(true);
    const handleMouseLeaveBody = () => setIsVisible(false);

    const handleMouseOver = (event: MouseEvent) => {
      if (event.target instanceof Element) {
        setIsHoveringLink(event.target.closest('a, button') !== null);
        // Note: Quiz option hover detection removed as it caused issues
      }
    };

    // Particle cleanup interval
    const cleanupInterval = setInterval(() => {
      const now = Date.now();
      setTrailParticles((prev) => prev.filter(p => now - p.timestamp < trailDuration));
    }, trailDuration / 2);

    // Add Listeners
    document.addEventListener('mousemove', handleMouseMove);
    document.body.addEventListener('mouseenter', handleMouseEnterBody);
    document.body.addEventListener('mouseleave', handleMouseLeaveBody);
    document.addEventListener('mouseover', handleMouseOver);

    // Cleanup function
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.body.removeEventListener('mouseenter', handleMouseEnterBody);
      document.body.removeEventListener('mouseleave', handleMouseLeaveBody);
      document.removeEventListener('mouseover', handleMouseOver);
      throttledAddTrail.cancel(); // Cancel throttled calls
      clearInterval(cleanupInterval);
    };
  }, [isVisible]); // Removed throttledAddTrail dependency to prevent infinite re-renders

  const blobClasses = `neon-blob-cursor ${isVisible ? 'visible' : ''} ${isHoveringLink ? 'hovering-link' : ''}`;

  return (
    <>
      {/* Apply pointer-events-none directly */}
      <div ref={cursorRef} className={`${blobClasses} pointer-events-none`} />
      {/* Render trail particles */}
      {trailParticles.map((particle) => (
        <div
          key={particle.id}
          className="neon-trail-particle" // Ensure CSS exists for this
          style={{
            left: `${particle.x}px`,
            top: `${particle.y}px`,
          }}
        />
      ))}
    </>
  );
};

export default NeonBlobCursor;