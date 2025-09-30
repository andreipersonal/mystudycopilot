'use client';
import React, { useEffect, useRef, useState } from "react"; // Added React import
import { motion } from "framer-motion";
import "./TrueFocus.css"; // Assuming CSS will be in the same folder for now

const TrueFocus = ({
  sentence = "True Focus",
  manualMode = false,
  blurAmount = 5,
  borderColor = "green",
  glowColor = "rgba(0, 255, 0, 0.6)",
  animationDuration = 0.5,
  pauseBetweenAnimations = 1,
}) => {
  const words = sentence.split(" ");
  // Always initialize state consistently regardless of manualMode
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [lastActiveIndex, setLastActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null); // Added type
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]); // Added type
  const [focusRect, setFocusRect] = useState({ x: 0, y: 0, width: 0, height: 0 });

  useEffect(() => {
    if (!manualMode) {
      // Set initial index for auto mode
      setCurrentIndex(0);
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % words.length);
      }, (animationDuration + pauseBetweenAnimations) * 1000);

      return () => clearInterval(interval);
    }
  }, [manualMode, animationDuration, pauseBetweenAnimations, words.length]);

  useEffect(() => {
    // Ensure currentIndex is valid before accessing refs
    if (currentIndex === null || currentIndex < 0 || currentIndex >= words.length) {
       setFocusRect({ x: 0, y: 0, width: 0, height: 0 }); // Reset or hide rect
       return;
    }

    const currentWordRef = wordRefs.current[currentIndex];
    const currentContainerRef = containerRef.current;

    if (!currentWordRef || !currentContainerRef) return;

    const parentRect = currentContainerRef.getBoundingClientRect();
    const activeRect = currentWordRef.getBoundingClientRect();

    setFocusRect({
      x: activeRect.left - parentRect.left,
      y: activeRect.top - parentRect.top,
      width: activeRect.width,
      height: activeRect.height,
    });
  }, [currentIndex, words.length]); // Removed words from dependency array as it's stable based on sentence prop

  // Handlers for manual mode (hover)
  const handleMouseEnter = (index: number) => { // Added type
    if (manualMode) {
      setLastActiveIndex(index); // Keep track of last hovered for mouse leave
      setCurrentIndex(index);
    }
  };

  const handleMouseLeave = () => {
    if (manualMode) {
      // Optionally reset to -1 or keep last active index based on desired behavior
      setCurrentIndex(-1); // Reset focus when mouse leaves container
    }
  };

  return (
    // Added onMouseLeave to the container for manual mode reset
    <div className="focus-container" ref={containerRef} onMouseLeave={handleMouseLeave}>
      {words.map((word, index) => {
        const isActive = index === currentIndex;
        return (
          <span
            key={index}
            ref={(el: HTMLSpanElement | null) => { wordRefs.current[index] = el; }} // Corrected ref assignment
            className={`focus-word ${manualMode ? "manual" : ""} ${isActive ? "active" : "" // Simplified active class logic
              }`}
            style={{
              // Apply blur based on isActive state directly
              filter: isActive ? `blur(0px)` : `blur(${blurAmount}px)`,
              // Pass CSS variables for colors
              "--border-color": borderColor,
              "--glow-color": glowColor,
              transition: `filter ${animationDuration}s ease`,
            } as React.CSSProperties & { [key: string]: string }}
            onMouseEnter={() => handleMouseEnter(index)}
            // Removed onMouseLeave from individual words
          >
            {word}
          </span>
        );
      })}
      {/* Removed motion div for focus frame */}
    </div>
  );
};

export default TrueFocus;