'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button'; // For a potential back button
import { Loader2 } from 'lucide-react';

import { AlertCircle } from 'lucide-react';

// Simple Typewriter Hook (Optional, can implement directly in component)
function useTypewriter(text: string, speed = 50) {
  const [displayText, setDisplayText] = useState('');

  useEffect(() => {
    setDisplayText(''); // Reset when text changes
    if (text) {
      let i = 0;
      const typingInterval = setInterval(() => {
        if (i < text.length) {
          setDisplayText(prevText => prevText + text.charAt(i));
          i++;
        } else {
          clearInterval(typingInterval);
        }
      }, speed);

      return () => {
        clearInterval(typingInterval);
      };
    }
  }, [text, speed]);

  return displayText;
}


export default function SummaryDisplayPage() {
  const router = useRouter();
  const [summaryLines, setSummaryLines] = useState<string[]>([]);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Get the current line text and apply typewriter effect
  // Move this BEFORE any conditional returns to ensure consistent hook calls
  const currentLineText = summaryLines[currentLineIndex] || "";
  const displayedText = useTypewriter(currentLineText, 75); // Adjust speed as needed

  useEffect(() => {
    // Load summary lines from sessionStorage
    const storedLines = sessionStorage.getItem('generatedSummaryLines');
    if (storedLines) {
      try {
        const parsedLines = JSON.parse(storedLines);
        if (Array.isArray(parsedLines) && parsedLines.length > 0) {
          setSummaryLines(parsedLines);
        } else {
          setError("Invalid summary data found.");
        }
      } catch (e) {
        setError("Failed to parse summary data.");
        console.error("Error parsing summary lines:", e);
      }
    } else {
      setError("No summary data found in session storage. Please generate it first.");
    }
    setLoading(false);
  }, []);

  // Effect to cycle through lines every 6 seconds
  useEffect(() => {
    if (summaryLines.length === 0 || currentLineIndex >= summaryLines.length) {
        // Stop interval if no lines or end is reached
        return;
    }

    const intervalId = setInterval(() => {
      setCurrentLineIndex((prevIndex) => {
        const nextIndex = prevIndex + 1;
        // Stop cycling if we've shown the last line
        if (nextIndex >= summaryLines.length) {
          clearInterval(intervalId);
          return prevIndex; // Keep showing the last line
        }
        return nextIndex;
      });
    }, 6000); // 6 seconds per line

    // Cleanup interval on component unmount or when lines change
    return () => clearInterval(intervalId);
  }, [summaryLines, currentLineIndex]); // Rerun when lines load or index changes

  // Ensure video loops and plays
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.loop = true;
      videoRef.current.play().catch(err => {
        console.error("Video autoplay failed:", err);
        // Autoplay might be blocked, user interaction might be needed
      });
    }
  }, []);

  // Conditional returns AFTER all hooks
  if (loading) {
    return <div className="flex justify-center items-center h-screen"><Loader2 className="h-16 w-16 animate-spin" /></div>;
  }

  if (error) {
    return (
      <div className="container py-12 md:py-16 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
        <h1 className="text-2xl font-bold mb-2">Error</h1>
        <p className="text-muted-foreground mb-6">{error}</p>
        <Button onClick={() => router.push('/upload')}>Go Back to Upload</Button>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden">
      {/* Background Video */}
      <video
        ref={videoRef}
        src="/space.mp4" // Assuming space.mp4 is in the /public folder
        className="absolute top-0 left-0 w-full h-full object-cover z-0"
        autoPlay
        muted // Autoplay often requires muted
        loop
        playsInline // Important for mobile
      />

      {/* Overlay for Text */}
      <div className="absolute inset-0 flex justify-center items-center z-10 bg-black bg-opacity-30">
         {/* Apply text styling here */}
         <p
            key={currentLineIndex} // Add key to force re-render for animation reset
            className="text-white font-bold text-center px-4 text-shadow-dark"
            style={{ fontSize: '1.5vw' }} // Example: Responsive font size (adjust as needed)
            >
             {displayedText}
         </p>
      </div>

       {/* Optional: Back Button */}
       <Button
         onClick={() => router.push('/upload')}
         variant="outline"
         className="absolute top-4 left-4 z-20 bg-white/70 hover:bg-white"
        >
         Back to Upload
       </Button>
    </div>
  );
}

// Add basic text shadow utility class to globals.css if needed:
/*
in globals.css:
.text-shadow-dark {
  text-shadow: 1px 1px 3px rgba(0, 0, 0, 0.8);
}
*/