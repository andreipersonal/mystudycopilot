'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import SplashScreen to prevent SSR hydration issues
const SplashScreen = dynamic(() => import('./SplashScreen'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-50 bg-black overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-[#81D8D0] text-xl font-medium">
          Loading...
        </div>
      </div>
    </div>
  )
});

interface SplashWrapperProps {
  children: React.ReactNode;
}

const SplashWrapper: React.FC<SplashWrapperProps> = ({ children }) => {
  const [showSplash, setShowSplash] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    // Only run once on mount to check session storage
    if (isInitialized) return;
    
    // Use a flag to track if we should show splash
    let shouldShowSplash = false;
    
    try {
      // Check if user has already visited (using sessionStorage for per-session)
      const visited = sessionStorage.getItem('splash-visited');
      shouldShowSplash = !visited;
    } catch (error) {
      // Fallback if sessionStorage is not available - don't show splash
      console.warn('SessionStorage not available, skipping splash screen');
      shouldShowSplash = false;
    }
    
    setShowSplash(shouldShowSplash);
    setIsInitialized(true);
  }, []); // Empty dependency array - only run once on mount

  const handleEnter = useCallback(() => {
    try {
      // Mark as visited for this session
      sessionStorage.setItem('splash-visited', 'true');
    } catch (error) {
      console.warn('Failed to set splash-visited in sessionStorage');
    }
    setShowSplash(false);
  }, []);

  // Don't render anything until initialized to prevent hydration mismatch
  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-black">
        {/* Minimal loading state that matches both server and client */}
      </div>
    );
  }

  // Show splash screen if user hasn't visited yet
  if (showSplash) {
    return <SplashScreen onEnter={handleEnter} />;
  }

  // Show main content
  return <>{children}</>;
};

export default SplashWrapper;