/**
 * Standardized file processing pipeline for uploaded documents
 * Handles .docx, .png, and other supported formats consistently
 */

export interface ProcessingOptions {
  endpoint: string;
  context?: string;
  additionalData?: Record<string, string | number | boolean>;
  onProgress?: (progress: number) => void;
  timeout?: number;
}

export interface ProcessingResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  processingTime?: number;
}

export interface FileMetadata {
  name: string;
  size: number;
  type: string;
  lastModified: number;
  category: 'document' | 'image';
}

/**
 * Creates FormData for file upload with standardized structure
 * @param file - The file to process
 * @param additionalData - Additional data to include in the FormData
 * @returns FormData object ready for upload
 */
export function createFileFormData(
  file: File,
  additionalData: Record<string, string | number | boolean> = {}
): FormData {
  const formData = new FormData();
  
  // Add the file
  formData.append('file', file);
  
  // Add file metadata
  const metadata: FileMetadata = {
    name: file.name,
    size: file.size,
    type: file.type,
    lastModified: file.lastModified,
    category: file.type.startsWith('image/') ? 'image' : 'document'
  };
  
  formData.append('metadata', JSON.stringify(metadata));
  
  // Add additional data
  Object.entries(additionalData).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
    }
  });
  
  return formData;
}

/**
 * Processes a file through the specified endpoint with standardized handling
 * @param file - The file to process
 * @param options - Processing options including endpoint and callbacks
 * @returns Promise resolving to processing result
 */
export async function processFile(
  file: File,
  options: ProcessingOptions
): Promise<ProcessingResult> {
  const startTime = Date.now();
  const { endpoint, context = 'File Processing', additionalData = {}, onProgress, timeout = 300000 } = options;
  
  try {
    // Create FormData with standardized structure
    const formData = createFileFormData(file, additionalData);
    
    // Set up progress tracking if callback provided
    if (onProgress) {
      onProgress(10); // Initial progress
    }
    
    // Create abort controller for timeout handling
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    try {
      // Make the request
      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (onProgress) {
        onProgress(50); // Mid-progress
      }
      
      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.error || errorData.message || errorMessage;
        } catch {
          // If not JSON, use the text as is or fall back to status
          errorMessage = errorText || errorMessage;
        }
        
        throw new Error(errorMessage);
      }
      
      // Parse response
      const result = await response.json();
      
      if (onProgress) {
        onProgress(100); // Complete
      }
      
      const processingTime = Date.now() - startTime;
      
      return {
        success: true,
        data: result,
        processingTime
      };
      
    } catch (fetchError) {
      clearTimeout(timeoutId);
      
      if (fetchError instanceof Error) {
        if (fetchError.name === 'AbortError') {
          throw new Error(`Processing timeout after ${timeout / 1000} seconds. Please try with a smaller file or try again later.`);
        }
        throw fetchError;
      }
      
      throw new Error('Network error occurred during file processing.');
    }
    
  } catch (error) {
    const processingTime = Date.now() - startTime;
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
      processingTime
    };
  }
}

/**
 * Processes multiple files sequentially with progress tracking
 * @param files - Array of files to process
 * @param options - Processing options
 * @returns Promise resolving to array of processing results
 */
export async function processMultipleFiles(
  files: File[],
  options: ProcessingOptions
): Promise<ProcessingResult[]> {
  const results: ProcessingResult[] = [];
  const totalFiles = files.length;
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const fileProgress = (progress: number) => {
      const overallProgress = ((i / totalFiles) * 100) + ((progress / totalFiles));
      options.onProgress?.(Math.round(overallProgress));
    };
    
    const fileOptions = {
      ...options,
      onProgress: fileProgress
    };
    
    const result = await processFile(file, fileOptions);
    results.push(result);
    
    // Stop processing if one fails (optional behavior)
    if (!result.success && options.additionalData?.stopOnError) {
      break;
    }
  }
  
  return results;
}

/**
 * Validates and processes a file with comprehensive error handling
 * @param file - The file to validate and process
 * @param options - Processing options
 * @returns Promise resolving to processing result
 */
export async function validateAndProcessFile(
  file: File,
  options: ProcessingOptions
): Promise<ProcessingResult> {
  try {
    // Import validation function dynamically to avoid circular dependencies
    const { validateFile } = await import('./fileValidation');
    
    // Validate the file first
    const validationResult = validateFile(file);
    
    if (!validationResult.isValid) {
      return {
        success: false,
        error: validationResult.error || 'File validation failed'
      };
    }
    
    // Process the validated file
    return await processFile(file, options);
    
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Validation or processing failed'
    };
  }
}

/**
 * Gets appropriate processing endpoint based on file type and context
 * @param fileType - The MIME type of the file
 * @param context - The processing context
 * @returns Appropriate API endpoint
 */
export function getProcessingEndpoint(
  fileType: string,
  context: 'ai-tutor' | 'auto-assessment' | 'legacy' | 'general' = 'general'
): string {
  // Map contexts to their appropriate endpoints
  const endpointMap = {
    'ai-tutor': '/api/process-document',
    'auto-assessment': '/api/auto-assess',
    'legacy': '/api/process-document', // Legacy uses the same as general processing
    'general': '/api/process-document'
  };
  
  return endpointMap[context];
}

/**
 * Creates processing options with sensible defaults for different contexts
 * @param context - The processing context
 * @param customOptions - Custom options to override defaults
 * @returns Complete processing options
 */
export function createProcessingOptions(
  context: 'ai-tutor' | 'auto-assessment' | 'legacy' | 'general',
  customOptions: Partial<ProcessingOptions> = {}
): ProcessingOptions {
  const baseOptions: ProcessingOptions = {
    endpoint: getProcessingEndpoint('', context),
    context: context.charAt(0).toUpperCase() + context.slice(1).replace('-', ' '),
    timeout: 300000, // 5 minutes default
    additionalData: {}
  };
  
  // Context-specific defaults
  switch (context) {
    case 'ai-tutor':
      baseOptions.additionalData = {
        source: 'ai-tutor',
        enableOCR: true,
        ...customOptions.additionalData
      };
      break;
      
    case 'auto-assessment':
      baseOptions.endpoint = '/api/auto-assess';
      baseOptions.additionalData = {
        source: 'auto-assessment',
        generateAssessment: true,
        ...customOptions.additionalData
      };
      break;
      
    case 'legacy':
      baseOptions.additionalData = {
        source: 'legacy-upload',
        ...customOptions.additionalData
      };
      break;
  }
  
  return {
    ...baseOptions,
    ...customOptions,
    additionalData: {
      ...baseOptions.additionalData,
      ...customOptions.additionalData
    }
  };
}

/**
 * Utility function to simulate progress for operations without real progress tracking
 * @param duration - Duration in milliseconds
 * @param onProgress - Progress callback
 * @returns Promise that resolves when simulation is complete
 */
export function simulateProgress(
  duration: number,
  onProgress: (progress: number) => void
): Promise<void> {
  return new Promise((resolve) => {
    let progress = 0;
    const interval = duration / 100; // Update every 1% of duration
    
    const timer = setInterval(() => {
      progress += 1;
      onProgress(Math.min(progress, 99)); // Never reach 100% in simulation
      
      if (progress >= 99) {
        clearInterval(timer);
        resolve();
      }
    }, interval);
  });
}