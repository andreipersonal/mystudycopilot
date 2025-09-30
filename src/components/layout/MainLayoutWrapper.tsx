'use client';

import React, { useEffect, useState } from 'react';
// Removed usePathname as it's no longer needed for conditional logic
// import { usePathname } from 'next/navigation';
import NeonBlobCursor from '../effects/NeonBlobCursor'; // Relative path
import { AuthStatusWrapper } from './AuthStatusWrapper'; // Relative path
import PWAInstallPrompt from '../PWAInstallPrompt'; // PWA install prompt
import { registerPWA } from '@/lib/pwa'; // PWA utilities
// Removed Header/Footer imports as they are handled in RootLayout

export default function MainLayoutWrapper({ children }: { children: React.ReactNode }) {
  // State to track hover over quiz card
  const [isOverQuizCard, setIsOverQuizCard] = useState(false);
  // Removed pathname and isBrainrotPage logic

  // Initialize PWA features
  useEffect(() => {
    // Register service worker
    registerPWA()?.then((registration) => {
      if (registration) {
        console.log('PWA features initialized successfully');
      }
    }).catch((error) => {
      console.error('PWA initialization failed:', error);
    });
  }, []);

  // Effect to detect hover over quiz card using mousemove
  useEffect(() => {
    // Removed isBrainrotPage check
    const handleMouseMove = (event: MouseEvent) => {
      const elementUnderCursor = document.elementFromPoint(event.clientX, event.clientY);
      setIsOverQuizCard(elementUnderCursor?.closest('#quiz-card-container') !== null);
    };
    document.addEventListener('mousemove', handleMouseMove);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
    };
  }, []); // Run once on mount

  // Effect to manage body cursor style based on hover state
  useEffect(() => {
    // Removed isBrainrotPage check
    if (!isOverQuizCard) {
      document.body.style.cursor = 'auto'; // Changed from 'none' to 'auto' to fix interactivity
    } else {
      document.body.style.cursor = 'auto'; // Show default if OVER quiz card
    }
    // Cleanup
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [isOverQuizCard]); // Rerun when hover state changes

  return (
    <>
      <AuthStatusWrapper>
        {/* Removed conditional rendering, children passed directly from RootLayout */}
        {/* RootLayout now handles Header/Footer/main structure */}
        {children}
      </AuthStatusWrapper>
      {/* Render custom cursor only when NOT hovering over quiz card */}
      {!isOverQuizCard && <NeonBlobCursor />}
      {/* PWA install prompt */}
      <PWAInstallPrompt />
    </>
  );
}