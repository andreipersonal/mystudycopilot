'use client'

import React from 'react'; // Explicit import workaround

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileUp, ArrowRight, FileText, Loader2, CheckCircle } from 'lucide-react' // Added CheckCircle
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
// RadioGroup imports removed as they are no longer used in this tab
// import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'; // Import cn utility
import { validateFile, getFileTypeDescription, formatFileSize, getAcceptAttribute } from '@/lib/fileValidation';
import { handleUploadError, handleUploadSuccess } from '@/lib/uploadErrorHandler';

export function UploadForm() {
  const router = useRouter()
  const { toast } = useToast()
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [processingType, setProcessingType] = useState('mindmap');
  // State for brainrot options
  const [narrationStyle, setNarrationStyle] = useState('casual');
  const [backgroundType, setBackgroundType] = useState('space'); // Default to space

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      // Validate the selected file
      const validationResult = validateFile(selectedFile);
      
      if (!validationResult.isValid) {
        handleUploadError(
          new Error(validationResult.error || 'File validation failed'),
          { context: 'Legacy Upload', showToast: true }
        );
        // Clear the file input
        e.target.value = '';
        return;
      }
      
      setFile(selectedFile)
    }
  }

  // Rewritten handleSubmit with correct scoping and refined mindmap check
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    // --- Capture state at the moment of submission ---
    const currentProcessingType = processingType; // Use this captured value throughout
    const currentNarrationStyle = narrationStyle;
    const currentBackgroundType = backgroundType;
    const includeSummaryInput = document.getElementById('summary') as HTMLInputElement | null;
    const includeSummaryValue = (currentProcessingType === 'brainrot') ? (includeSummaryInput?.checked ?? false) : false;
    // --- End Capture state ---

    console.log("handleSubmit called. Processing Type:", currentProcessingType, "File:", file?.name);
    setUploading(true);

    let apiUrl = '';
    let storageKey = '';
    let redirectPath = '';

    // Determine API endpoint, storage key, and redirect path based on captured type
    if (currentProcessingType === 'mindmap') {
      apiUrl = '/api/mindmap-json'; // Updated API path
      storageKey = 'generatedMindmap'; // Updated storage key
      redirectPath = '/mindmap'; // Updated redirect path
    } else if (currentProcessingType === 'quizzes') {
      apiUrl = '/api/quizzes';
      storageKey = 'generatedQuiz';
      redirectPath = '/quizzes';
    } else if (currentProcessingType === 'tests') {
      apiUrl = '/api/tests';
      storageKey = 'generatedTest';
      redirectPath = '/tests';
    } else if (currentProcessingType === 'brainrot') {
      apiUrl = '/api/brainrot-script';
      storageKey = 'generatedBrainrot';
      redirectPath = '/brainrot';
    } else {
      toast({ title: "Error", description: "Invalid processing type selected.", variant: "destructive" });
      setUploading(false);
      return;
    }

    // Prepare request body
    let requestBody: FormData | string | null;
    let requestHeaders: HeadersInit | undefined;

    if (currentProcessingType === 'brainrot') {
      const storedContext = sessionStorage.getItem('documentContextText');
      if (!storedContext) {
        toast({ title: "Error", description: "Document context not found. Please process for mindmap/Quiz/Test first.", variant: "destructive", duration: 7000 });
        setUploading(false);
        return;
      }
      requestBody = JSON.stringify({
        contextText: storedContext,
        backgroundType: currentBackgroundType,
        narrationStyle: currentNarrationStyle,
        includeSummary: includeSummaryValue
      });
      requestHeaders = { 'Content-Type': 'application/json' };
    } else {
      // Use FormData for mindmap, quizzes, tests
      requestBody = new FormData();
      requestBody.append('file', file);
      // Don't set headers for FormData - let browser set Content-Type with boundary
      requestHeaders = undefined;
    }

    try {
      // --- API Call ---
      const response = await fetch(apiUrl, {
        method: 'POST',
        body: requestBody,
        ...(requestHeaders && { headers: requestHeaders }), // Only include headers if defined
      });

      if (!response.ok) {
        let errorMsg = `API error! status: ${response.status}`;
        let rawResponseText = ''; // Variable to store raw text
        try {
          // Attempt to get raw text first
          rawResponseText = await response.text();
          console.error("[UploadForm] Raw API Error Response Text:", rawResponseText); // Log raw text
          // Now try to parse as JSON
          const errorData = JSON.parse(rawResponseText);
          errorMsg = errorData.error || errorMsg;
        } catch (e) {
          // If JSON parsing fails or getting text fails, use statusText or the initial message
          errorMsg = response.statusText || errorMsg;
          console.error("[UploadForm] Failed to parse error response as JSON or read text. Raw text was:", rawResponseText); // Log raw text even if JSON parse failed
        }
        throw new Error(errorMsg);
      }

      // --- Add logging for raw success response text BEFORE parsing --- START
      const rawSuccessResponseText = await response.text();
      console.log(`[UploadForm DEBUG] Raw success response text received for ${currentProcessingType}:`, rawSuccessResponseText);
      // --- Add logging for raw success response text BEFORE parsing --- END

      // --- Parse the raw text as JSON --- START
      let responseData;
      try {
        responseData = JSON.parse(rawSuccessResponseText);
      } catch (parseError) {
        console.error(`[UploadForm] Failed to parse successful response as JSON for ${currentProcessingType}. Raw text:`, rawSuccessResponseText);
        throw new Error(`Failed to parse API response: ${parseError instanceof Error ? parseError.message : 'Invalid JSON format'}. Raw response logged.`);
      }
      // --- Parse the raw text as JSON --- END

      // --- Add detailed logging for brainrot response --- START
      if (currentProcessingType === 'brainrot') {
        console.log(`[UploadForm DEBUG] Raw responseData received for BRAINROT:`, JSON.stringify(responseData, null, 2));
      }
      // --- Add detailed logging for brainrot response --- END
      console.log(`[UploadForm] Raw responseData received for ${currentProcessingType}:`, responseData);
      // --- End API Call ---


      // --- Process Response & Save Data ---
      const contextText = responseData.contextText; // Always try to get context

      try {
        console.log("[UploadForm] Handling response for:", currentProcessingType); // Use captured value

        // Check for explicit error returned from API first (applies to all types now)
        if (responseData && responseData.error) {
            console.error(`[UploadForm] API returned an error for ${currentProcessingType}:`, responseData.error);
            throw new Error(responseData.error); // Throw the specific error from the API
        }

        // --- Add a check for Brainrot specifically: Is responseData even an object? ---
        if (currentProcessingType === 'brainrot' && (typeof responseData !== 'object' || responseData === null)) {
            console.error("[UploadForm] Brainrot response is not a valid object:", responseData);
            // Log the raw text again in this specific failure case
            console.error("[UploadForm] Raw text that resulted in non-object response:", rawSuccessResponseText);
            throw new Error("Unexpected API response format for Brainrot generation: Expected an object.");
        }
        // --- End added check ---

        // Process based on type
        if (currentProcessingType === 'mindmap') {
          // Check if 'mindMapData' exists and is valid (for the /mindmap page mind map)
          if (responseData && responseData.mindMapData && responseData.mindMapData.centralIdea && Array.isArray(responseData.mindMapData.branches)) {
            // Save the entire response which includes mindMapData and contextText
            sessionStorage.setItem(storageKey, JSON.stringify(responseData));
            console.log(`[UploadForm] Storing mind map response (for mindmap page) in sessionStorage key '${storageKey}':`, JSON.stringify(responseData));
          } else {
            // If no explicit error, but 'mindMapData' is missing/invalid
            console.error(`[UploadForm] ERROR BLOCK ENTERED! currentProcessingType: ${currentProcessingType} (expecting mindMapData)`);
            console.error(`[UploadForm] ERROR BLOCK - responseData:`, JSON.stringify(responseData));
            console.error(`[UploadForm] ERROR BLOCK - responseData.mindMapData exists?:`, responseData.hasOwnProperty('mindMapData'));
            console.error(`[UploadForm] ERROR BLOCK - responseData.mindMapData structure valid?:`, !!(responseData?.mindMapData?.centralIdea && Array.isArray(responseData?.mindMapData?.branches)));
            console.error(`[UploadForm] Throwing error because mindMapData structure check failed.`);
            throw new Error(responseData?.error || `Received invalid or incomplete data structure from API (mindMapData check failed).`);
          }
        } else if (currentProcessingType === 'quizzes' || currentProcessingType === 'tests') {
          const generatedContent = responseData.quiz || responseData.test;
          if (generatedContent && generatedContent.questions?.length > 0) {
            sessionStorage.setItem(storageKey, JSON.stringify(generatedContent)); // Save just quiz/test object
            console.log(`[UploadForm] ${currentProcessingType} generated and stored:`, generatedContent);
          } else {
            console.error(`[UploadForm] No valid ${currentProcessingType} content found in API response:`, responseData);
            throw new Error(`Failed to retrieve valid ${currentProcessingType} content from API.`);
          }
        } else if (currentProcessingType === 'brainrot') {
          // --- Refined Brainrot Data Validation & Handling ---

          // 1. Check for a top-level API error first (consistent with other types)
          if (responseData && responseData.error) {
            console.error(`[UploadForm] API returned a top-level error for brainrot:`, responseData.error);
            throw new Error(responseData.error);
          }

          // 2. Safely access script and summary
          const scriptText = responseData.script;
          const summaryText = responseData.summary;

          // 3. Validate the presence and type of essential fields
          // Explicitly check for null/undefined before type checks
          const isScriptPresent = scriptText !== null && scriptText !== undefined;
          const isSummaryPresent = summaryText !== null && summaryText !== undefined;

          const isScriptValid = isScriptPresent && typeof scriptText === 'string' && scriptText.trim() !== '';
          const isSummaryValid = isSummaryPresent && typeof summaryText === 'string'; // Allow empty summary string

          // 4. Check for explicit error strings within the fields *only if they are strings and present*
          const scriptHasError = isScriptPresent && typeof scriptText === 'string' && scriptText.startsWith("Error:");
          const summaryHasError = isSummaryPresent && typeof summaryText === 'string' && summaryText.startsWith("Error:");

          // 5. Determine if the overall response is considered erroneous
          if (!isScriptValid || !isSummaryValid || scriptHasError || summaryHasError) {
            console.error("[UploadForm] Brainrot response validation failed.", {
              responseData,
              isScriptPresent,
              isSummaryPresent,
              isScriptValid,
              isSummaryValid,
              scriptHasError,
              summaryHasError
            });

            // Construct a more specific error message
            let errorDetail = "Unexpected API response format for Brainrot generation.";
            if (scriptHasError) {
              errorDetail = scriptText; // Use the specific error from the script field
            } else if (summaryHasError) {
              errorDetail = summaryText; // Use the specific error from the summary field
            } else if (!isScriptPresent) {
              errorDetail = "API response missing 'script' data.";
            } else if (!isSummaryPresent) {
              errorDetail = "API response missing 'summary' data.";
            } else if (typeof scriptText !== 'string') {
              errorDetail = "API response 'script' data is not a string.";
            } else if (scriptText.trim() === '') {
              errorDetail = "API response 'script' data is empty.";
            } else if (typeof summaryText !== 'string') {
              errorDetail = "API response 'summary' data is not a string.";
            }
            // Keep the generic message if none of the above specific conditions match, though unlikely

            throw new Error(`Failed to generate script: ${errorDetail}`);
          }

          // --- End Refined Validation ---

          // If validation passes, proceed to store data
          const brainrotData = {
            script: scriptText, // Already validated as a non-empty string
            summary: summaryText, // Already validated as a string
            metadata: {
              narrationStyle: currentNarrationStyle,
              backgroundType: currentBackgroundType,
              includeSummary: includeSummaryValue,
              fileName: file.name, // file should still be in scope here
              created: new Date().toISOString(),
            }
          };
          sessionStorage.setItem(storageKey, JSON.stringify(brainrotData));
          console.log("[UploadForm] Brainrot data stored in sessionStorage:", brainrotData);

        } else {
          // Should not happen due to initial check
          throw new Error(`Invalid processing type "${currentProcessingType}" encountered during response handling.`);
        }

        // Store context text separately if available (applies after mindmap, quizzes, or tests)
        // Note: For 'mindmap' type, contextText is already part of the main object saved above.
        if (contextText && storageKey && currentProcessingType !== 'mindmap' && currentProcessingType !== 'brainrot') {
            sessionStorage.setItem('documentContextText', contextText);
            console.log('[UploadForm] Document context text stored separately for', currentProcessingType);
        } else if (!contextText && storageKey && currentProcessingType !== 'mindmap' && currentProcessingType !== 'brainrot') {
            console.warn('[UploadForm] No context text found in API response for', currentProcessingType);
        }

        // --- Redirect on Success ---
        toast({
          title: "Success!",
          description: `${currentProcessingType.charAt(0).toUpperCase() + currentProcessingType.slice(1)} generated successfully. Redirecting...`,
        });
        router.push(redirectPath);
        // --- End Redirect ---

      } catch (error) { // Catch errors from data validation or sessionStorage.setItem
        console.error(`[UploadForm] Error processing/saving data for ${currentProcessingType}:`, error);
        toast({ title: "Processing Error", description: error instanceof Error ? error.message : `Failed to process ${currentProcessingType} data.`, variant: "destructive" });
        setUploading(false); // Ensure loading stops on processing error
        return; // Stop execution
      }
      // --- End Process Response ---

    } catch (error) { // Catch fetch errors or errors thrown from response handling
      console.error('[UploadForm] Error during fetch or initial response handling:', error);
      let description = "An unknown error occurred."; // Default message

      if (error instanceof Error) {
        // Prioritize showing the specific error message if available
        description = error.message;

        // Add specific user-friendly messages for common format issues if the error message isn't already specific enough
        if (currentProcessingType === 'quizzes' && error.message.includes('Failed to retrieve valid quizzes content')) {
          description = "The AI failed to generate quiz content in the expected format. Please try again or use a different document.";
        } else if (currentProcessingType === 'tests' && error.message.includes('Failed to retrieve valid tests content')) {
          description = "The AI failed to generate test content in the expected format. Please try again or use a different document.";
        } else if (currentProcessingType === 'brainrot' && error.message.startsWith('Failed to generate script:')) {
          // The refined validation already provides a good error message starting with 'Failed to generate script:'
          // No need to override it unless we want an even more generic fallback
          description = error.message; // Keep the specific message from validation
        } else if (currentProcessingType === 'brainrot' && !error.message.startsWith('Failed to generate script:')) {
            // Catch other potential brainrot errors (e.g., fetch failed, JSON parse failed before validation)
            description = `Brainrot generation failed: ${error.message || 'An API or network error occurred.'}`;
        }
        // Add more specific checks as needed

      } else {
        // Handle non-Error objects thrown (less common)
        description = String(error) || description;
      }

      toast({
        title: "Upload Failed",
        description: description,
        variant: "destructive",
        duration: 7000, // Give more time to read potentially longer message
      });
    } finally {
      setUploading(false);
    }
  }; // End handleSubmit

  // Helper component for clickable option cards
  const OptionCard = ({ title, value, selectedValue, onClick }: { title: string, value: string, selectedValue: string, onClick: (value: string) => void }) => {
    const isSelected = value === selectedValue;
    return (
      <Card
        className={cn(
          "cursor-pointer transition-all duration-200 hover:shadow-md hover:border-primary/50",
          isSelected ? "border-primary ring-2 ring-primary ring-offset-2" : "border-border"
        )}
        onClick={() => onClick(value)}
      >
        <CardContent className="p-4 flex items-center justify-center">
          <span className={cn("text-sm", isSelected ? "font-semibold text-primary" : "text-muted-foreground")}>
            {title}
          </span>
          {/* {isSelected && <CheckCircle className="ml-2 h-4 w-4 text-primary" />} */}
        </CardContent>
      </Card>
    );
  };


  return (
    <div className="max-w-3xl mx-auto">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Upload Your Study Material</CardTitle>
          <CardDescription>
            Upload a PDF, Word document (.docx), or image file to transform it into interactive study tools
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <Label htmlFor="file" className="block mb-2">
                Upload Document or Image
              </Label>
              {!file ? (
                <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center cursor-none hover:bg-tiffanyBlue/90 text-white transition-colors" onClick={() => document.getElementById('file')?.click()}>
                  <FileUp className="mx-auto h-12 w-12 text-muted-foreground/70 mb-3" />
                  <p className="text-muted-foreground">
                    Click to upload or drag and drop a PDF, Word document, or image file here
                  </p>
                  <p className="text-xs text-muted-foreground/70 mt-2">
                    Max file size: 50MB
                  </p>
                  <Input
                    id="file"
                    type="file"
                    className="hidden"
                    accept={getAcceptAttribute()}
                    onChange={handleFileChange}
                  />
                </div>
              ) : (
                <div className="p-4 bg-muted rounded-lg flex items-center">
                  <FileText className="h-8 w-8 text-tiffanyBlue mr-3" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setFile(null)}
                  >
                    Change
                  </Button>
                </div>
              )}
            </div>

            <div className="mb-6">
              <Label className="block mb-2">
                Process this PDF into:
              </Label>
              <Tabs defaultValue="mindmap" onValueChange={(value) => setProcessingType(value)}>
                <TabsList className="grid grid-cols-4 mb-4"> {/* Keep 4 columns */}
                  <TabsTrigger value="mindmap">Mind Map</TabsTrigger> {/* Updated Tab Label */}
                  <TabsTrigger value="quizzes">Quizzes</TabsTrigger>
                  <TabsTrigger value="tests">Tests</TabsTrigger>
                  <TabsTrigger value="brainrot">Brainrot Video</TabsTrigger> {/* Keep name */}
                </TabsList>

                <TabsContent value="mindmap" className="bg-muted/30 p-4 rounded-lg">
                  <p className="text-sm">
                    Visually organizes key ideas from your PDF. Helps with brainstorming and exploring connections between concepts on the /mindmap page.
                  </p>
                </TabsContent>

                <TabsContent value="quizzes" className="bg-muted/30 p-4 rounded-lg">
                  <p className="text-sm">
                    Generates quizzes with multiple choice and true/false questions based on your PDF content.
                  </p>
                </TabsContent>

                <TabsContent value="tests" className="bg-muted/30 p-4 rounded-lg">
                  <p className="text-sm">
                    Creates comprehensive tests with various question types to assess your knowledge.
                  </p>
                </TabsContent>

                {/* Brainrot Tab Content using Clickable Cards */}
                <TabsContent value="brainrot" className="space-y-6 bg-muted/30 p-4 rounded-lg"> {/* Increased spacing */}
                  <p className="text-sm text-muted-foreground">
                    Generates a script plan + analytical summary. Select options below. Redirects to display page.
                  </p>
                  <div className="space-y-4">
                    {/* Background Type Cards */}
                    <div>
                      <Label className="text-sm font-medium mb-2 block">Background Type</Label>
                      <div className="grid grid-cols-3 gap-4"> {/* Grid layout for cards */}
                        <OptionCard
                          title="Space 1"
                          value="space"
                          selectedValue={backgroundType}
                          onClick={setBackgroundType}
                        />
                        <OptionCard
                          title="Space 2"
                          value="space2"
                          selectedValue={backgroundType}
                          onClick={setBackgroundType}
                        />
                        <OptionCard
                          title="Space 3"
                          value="space3"
                          selectedValue={backgroundType}
                          onClick={setBackgroundType}
                        />
                      </div>
                    </div>

                    {/* Narration Style Cards */}
                    <div>
                      <Label className="text-sm font-medium mb-2 block">Narration Style</Label>
                      <div className="grid grid-cols-2 gap-4"> {/* Grid layout for cards */}
                         <OptionCard
                           title="Casual & Engaging"
                           value="casual"
                           selectedValue={narrationStyle}
                           onClick={setNarrationStyle}
                         />
                         <OptionCard
                           title="Formal & Educational"
                           value="formal"
                           selectedValue={narrationStyle}
                           onClick={setNarrationStyle}
                         />
                      </div>
                    </div>

                    {/* Include Summaries Checkbox */}
                    <div className="flex items-start space-x-3 pt-2"> {/* Added padding top */}
                      <Checkbox id="summary" className="border-2 mt-0.5 focus:ring-2 focus:ring-primary focus:ring-offset-1 transition-all duration-200 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground" />
                      <div className="grid gap-1.5 leading-none">
                        <Label htmlFor="summary" className="text-sm font-normal cursor-pointer">Include chapter summaries</Label>
                        <p className="text-xs text-muted-foreground">
                          Add brief summaries at the beginning of each chapter section (if applicable).
                        </p>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            {uploading ? (
              <div className="flex flex-col items-center justify-center space-y-2">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-center text-muted-foreground">
                  Processing your document... Please wait.
                </p>
              </div>
            ) : (
              <Button
                type="submit"
                className="w-full bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate"
                disabled={!file}
                onClick={() => console.log("Button element clicked!")} // Keep direct click log
              >
                Process Document
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            )}
          </form>
        </CardContent>
        <CardFooter className="flex justify-center border-t pt-6">
          <p className="text-xs text-muted-foreground">
            By uploading, you agree to our <a href="/terms" className="underline">Terms of Service</a> and <a href="/privacy" className="underline">Privacy Policy</a>
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}
