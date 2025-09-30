'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { BackButton } from '@/components/ui/back-button';
import { AlertCircle, Loader2 } from 'lucide-react';

// Simple Typewriter Hook
function useTypewriter(text: string, speed = 120) {
  const [displayText, setDisplayText] = useState('');

  useEffect(() => {
    // console.log(`[Typewriter] Hook triggered. Text: "${text.substring(0, 30)}...", Speed: ${speed}`);
    setDisplayText(''); // Reset when text changes
    if (text) {
      let i = 0;
      const typingInterval = setInterval(() => {
        if (i < text.length) {
          setDisplayText(prevText => prevText + text.charAt(i));
          i++;
        } else {
          // console.log('[Typewriter] Typing finished.');
          clearInterval(typingInterval);
        }
      }, speed);

      return () => {
        // console.log('[Typewriter] Cleanup interval.');
        clearInterval(typingInterval);
      };
    }
  }, [text, speed]);

  return displayText;
}

export default function BrainrotPage() {
  const router = useRouter();
  const [summaryLines, setSummaryLines] = useState<string[]>([]);
  const [currentLineIndex, setCurrentLineIndex] = useState(-1); // Start at -1 to trigger initial load to 0
  const [showFinalSummary, setShowFinalSummary] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [videoSrc, setVideoSrc] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement>(null);

  // Load data and set video source
  useEffect(() => {
    console.log('[BrainrotPage] Mount/Load Effect Triggered.');
    setLoading(true);
    setError(null); // Reset error on load
    setVideoSrc(''); // Reset video src
    setSummaryLines([]); // Reset summary lines
    setCurrentLineIndex(-1); // Reset index
    setShowFinalSummary(false); // Reset final summary flag

    const storedData = sessionStorage.getItem('generatedBrainrot');
    console.log('[BrainrotPage] Attempting to load from sessionStorage key "generatedBrainrot".');

    if (storedData) {
      console.log('[BrainrotPage] Found data in sessionStorage.');
      try {
        const parsedData = JSON.parse(storedData);
        console.log("[BrainrotPage] Successfully parsed data:", JSON.stringify(parsedData, null, 2)); // Log parsed data structure

        // --- Set Video Source ---
        const bgType = parsedData?.metadata?.backgroundType;
        console.log(`[BrainrotPage] Extracted backgroundType: ${bgType}`);
        let selectedVideo = '/space.mp4'; // Default
        if (bgType === 'space') {
            selectedVideo = '/space.mp4';
        } else if (bgType === 'space2') {
            selectedVideo = '/space2.mp4';
        } else if (bgType === 'space3') {
            selectedVideo = '/space3.mp4';
        } else {
            console.warn("[BrainrotPage] Unknown/unexpected background type in metadata, defaulting to space.mp4:", bgType);
        }
        console.log("[BrainrotPage] Determined video source:", selectedVideo);
        setVideoSrc(selectedVideo); // State update

        // --- Set Summary Lines ---
        const summaryText = parsedData?.summary;
        console.log(`[BrainrotPage] Extracted summary field: ${summaryText ? `Found (${summaryText.length} chars)` : "Not Found/Empty"}`);

        if (summaryText && typeof summaryText === 'string' && summaryText.trim().length > 0 && !summaryText.startsWith("Error:")) {
            console.log('[BrainrotPage] Summary text is valid. Processing lines...');
            const lines = summaryText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
            console.log(`[BrainrotPage] Processed lines: ${lines.length} lines found.`, lines);
             if (lines.length > 0) {
                setSummaryLines(lines); // State update
                console.log("[BrainrotPage] Successfully set summaryLines state.");
            } else {
                 const errMsg = "Summary text found, but it resulted in empty lines after processing.";
                 setError(errMsg);
                 console.error("[BrainrotPage] Error:", errMsg);
            }
        } else {
          const errorMsg = summaryText?.startsWith("Error:") ? summaryText : "Could not find valid summary text in stored object.";
          setError(errorMsg);
          console.error("[BrainrotPage] Error setting summary lines:", errorMsg, "Raw summaryText:", summaryText);
        }

      } catch (e) {
        const errMsg = "Failed to parse stored brainrot data.";
        setError(errMsg);
        console.error("[BrainrotPage] Error parsing stored data:", e);
      }
    } else {
      const errMsg = "No brainrot data found in session storage. Please generate it via the Upload page.";
      setError(errMsg);
      console.error("[BrainrotPage] Error:", errMsg);
    }
    setLoading(false);
    console.log('[BrainrotPage] Mount/Load Effect Finished.');
  }, []); // Run only once on mount

  // Effect to manage the display sequence
  useEffect(() => {
    console.log(`[BrainrotPage] Display Sequence Effect Triggered. State: loading=${loading}, error=${!!error}, summaryLines=${summaryLines.length}, currentLineIndex=${currentLineIndex}, showFinalSummary=${showFinalSummary}`);
    if (summaryLines.length === 0 || loading || error) {
      console.log('[BrainrotPage] Display Sequence: Aborting (no lines, loading, or error).');
      return;
    }

    // Initialize: If index is -1 and we have lines, start at index 0
    if (currentLineIndex === -1) {
        console.log('[BrainrotPage] Display Sequence: Initializing, setting currentLineIndex to 0.');
        setCurrentLineIndex(0);
        return; // Let the effect run again with the new index
    }

    // Advance line: If not showing final summary and not on the last line yet
    if (!showFinalSummary && currentLineIndex < summaryLines.length - 1) {
        console.log(`[BrainrotPage] Display Sequence: Setting timer to advance from line ${currentLineIndex} to ${currentLineIndex + 1}.`);
        const timer = setTimeout(() => {
            console.log(`[BrainrotPage] Display Sequence: Timer fired. Advancing line index.`);
            setCurrentLineIndex(prev => prev + 1);
        }, 6000);
        return () => {
            console.log('[BrainrotPage] Display Sequence: Clearing advance line timer.');
            clearTimeout(timer);
        };
    }

    // Show final summary: If not showing final summary and currently on the last line
    if (!showFinalSummary && currentLineIndex === summaryLines.length - 1) {
        console.log('[BrainrotPage] Display Sequence: Setting timer to show final summary.');
        const timer = setTimeout(() => {
            console.log('[BrainrotPage] Display Sequence: Timer fired. Setting showFinalSummary to true.');
            setShowFinalSummary(true);
        }, 6000);
        return () => {
            console.log('[BrainrotPage] Display Sequence: Clearing show final summary timer.');
            clearTimeout(timer);
        };
    }

    console.log('[BrainrotPage] Display Sequence: No action taken in this run.');

}, [summaryLines, currentLineIndex, showFinalSummary, loading, error]);

// Add a new effect to check state consistency after loading
useEffect(() => {
  // Only run this check once after loading is complete and no error was set during loading
  if (!loading && !error && !videoSrc && summaryLines.length === 0) {
    // Check if we expected data but didn't get it
    const storedDataExists = !!sessionStorage.getItem('generatedBrainrot');
    if (storedDataExists) {
        const consistencyError = "Brainrot data was found, but failed to process video source or summary lines correctly. Please check the console for details.";
        console.error("[BrainrotPage] Consistency Check Failed:", consistencyError);
        setError(consistencyError);
    } else {
        // This case should have been caught earlier, but double-check
         const noDataError = "No brainrot data found in session storage after loading. Please generate it via the Upload page.";
         console.error("[BrainrotPage] Consistency Check Failed:", noDataError);
         setError(noDataError);
    }
  }
}, [loading, error, videoSrc, summaryLines]); // Dependencies ensure it runs when these change after load


// Determine text to display based on state
  // Determine the base text for the current phase
  let textToShow = "";
  if (showFinalSummary) {
      // Format final summary as a bulleted list
      textToShow = summaryLines.map(line => `• ${line}`).join('\n');
      // console.log('[BrainrotPage] Text Determination: Showing final summary text.');
  } else if (currentLineIndex >= 0 && currentLineIndex < summaryLines.length) {
      // Format individual line as a bullet point
      textToShow = `• ${summaryLines[currentLineIndex]}`;
      // console.log(`[BrainrotPage] Text Determination: Showing line index ${currentLineIndex}.`);
  } else {
      // console.log('[BrainrotPage] Text Determination: No text to show yet.');
  }

  // Always call useTypewriter hook to maintain consistent hook order
  const typewriterOutput = useTypewriter(textToShow, 120);

  // Render the final summary directly if showFinalSummary is true, otherwise use the typewriter output
  const textToRender = showFinalSummary ? textToShow : typewriterOutput;

  // Ensure video playback rate is set correctly
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = 0.75;
    }
  }, [videoSrc]); // Re-apply if video source changes

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-black/90 z-0">
      {/* Centered Video Container with vertical margin */}
      <div className="flex-1 flex flex-col items-center justify-center w-full py-12 md:py-20">
        <div className="relative flex items-center justify-center w-[80vw] h-[45vw] max-w-[1400px] max-h-[800px] min-w-[320px] min-h-[180px] rounded-[2.5vw] overflow-hidden shadow-xl bg-black/20">
          {/* Back Button */}
          <div className="absolute top-4 left-4 z-30" style={{pointerEvents:'auto'}}>
            <BackButton className="bg-white/80 hover:bg-white" />
          </div>
          {videoSrc && (
            <video
              ref={videoRef}
              key={videoSrc}
              className="w-full h-full object-cover rounded-2xl"
              src={videoSrc}
              autoPlay
              loop
              muted
              playsInline
              style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:'center center',borderRadius:'2.5vw'}}
              onLoadedMetadata={() => {
                if (videoRef.current) {
                  videoRef.current.playbackRate = 0.75;
                  console.log(`[BrainrotPage] Video metadata loaded. Set playbackRate to 0.75 for ${videoSrc}`);
                }
              }}
            />
          )}
          {/* Overlay for Text, centered absolutely over video */}
          <div className="absolute inset-0 flex justify-center items-center z-20 p-8 pointer-events-none">
            <div className="w-full max-h-full flex items-center justify-center pointer-events-auto">
              <span className="bg-black/70 px-6 py-4 rounded-md inline-block whitespace-pre-wrap text-left w-full max-w-[1200px] max-h-[70vh] overflow-y-auto scrollbar-thin scrollbar-thumb-tiffanyBlue/60 scrollbar-track-transparent">
                <p
                  key={showFinalSummary ? 'final' : currentLineIndex}
                  className="text-tiffanyBlue font-bold"
                  style={{ fontSize: '2vw', minWidth:'220px', maxWidth:'1200px', wordBreak:'break-word', lineHeight: 1.4 }}
                >
                  {textToRender || '\u00A0'}
                </p>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}