/**
 * Unified error handling system for upload components
 * Provides consistent user feedback messages and error categorization
 */

import { toast } from '@/hooks/use-toast';

export interface UploadError {
  type: 'validation' | 'network' | 'processing' | 'server' | 'unknown';
  message: string;
  originalError?: Error | unknown;
  context?: string;
}

export interface ErrorHandlerConfig {
  showToast?: boolean;
  toastDuration?: number;
  logToConsole?: boolean;
  context?: string;
}

const DEFAULT_ERROR_CONFIG: Required<ErrorHandlerConfig> = {
  showToast: true,
  toastDuration: 5000,
  logToConsole: true,
  context: 'Upload'
};

/**
 * Categorizes and formats upload errors for consistent user experience
 * @param error - The error to handle
 * @param config - Configuration for error handling behavior
 * @returns Formatted UploadError object
 */
export function handleUploadError(
  error: Error | unknown,
  config: ErrorHandlerConfig = {}
): UploadError {
  const finalConfig = { ...DEFAULT_ERROR_CONFIG, ...config };
  let uploadError: UploadError;

  // Categorize the error
  if (error instanceof Error) {
    uploadError = categorizeError(error, finalConfig.context);
  } else {
    uploadError = {
      type: 'unknown',
      message: 'An unexpected error occurred during upload.',
      originalError: error,
      context: finalConfig.context
    };
  }

  // Log to console if enabled
  if (finalConfig.logToConsole) {
    console.error(`[${finalConfig.context}] ${uploadError.type.toUpperCase()} Error:`, {
      message: uploadError.message,
      originalError: uploadError.originalError,
      context: uploadError.context
    });
  }

  // Show toast notification if enabled
  if (finalConfig.showToast) {
    showErrorToast(uploadError, finalConfig.toastDuration);
  }

  return uploadError;
}

/**
 * Categorizes errors based on their characteristics
 * @param error - The error to categorize
 * @param context - Context where the error occurred
 * @returns Categorized UploadError
 */
function categorizeError(error: Error, context?: string): UploadError {
  const errorMessage = error.message.toLowerCase();

  // Network-related errors
  if (
    errorMessage.includes('fetch') ||
    errorMessage.includes('network') ||
    errorMessage.includes('connection') ||
    errorMessage.includes('timeout') ||
    error.name === 'NetworkError' ||
    error.name === 'TypeError' && errorMessage.includes('failed to fetch')
  ) {
    return {
      type: 'network',
      message: 'Network connection failed. Please check your internet connection and try again.',
      originalError: error,
      context
    };
  }

  // Server-related errors (HTTP status codes)
  if (
    errorMessage.includes('500') ||
    errorMessage.includes('502') ||
    errorMessage.includes('503') ||
    errorMessage.includes('504') ||
    errorMessage.includes('internal server error') ||
    errorMessage.includes('service unavailable')
  ) {
    return {
      type: 'server',
      message: 'Server is temporarily unavailable. Please try again in a few moments.',
      originalError: error,
      context
    };
  }

  // Validation errors
  if (
    errorMessage.includes('file size') ||
    errorMessage.includes('file type') ||
    errorMessage.includes('unsupported') ||
    errorMessage.includes('invalid file') ||
    errorMessage.includes('validation')
  ) {
    return {
      type: 'validation',
      message: error.message, // Use original message for validation errors
      originalError: error,
      context
    };
  }

  // Processing errors
  if (
    errorMessage.includes('processing') ||
    errorMessage.includes('failed to process') ||
    errorMessage.includes('extraction') ||
    errorMessage.includes('ocr') ||
    errorMessage.includes('document analysis')
  ) {
    return {
      type: 'processing',
      message: 'Failed to process the uploaded file. Please ensure the file is not corrupted and try again.',
      originalError: error,
      context
    };
  }

  // Client errors (4xx)
  if (
    errorMessage.includes('400') ||
    errorMessage.includes('401') ||
    errorMessage.includes('403') ||
    errorMessage.includes('404') ||
    errorMessage.includes('bad request') ||
    errorMessage.includes('unauthorized') ||
    errorMessage.includes('forbidden')
  ) {
    return {
      type: 'server',
      message: 'Request failed. Please refresh the page and try again.',
      originalError: error,
      context
    };
  }

  // Default to unknown error
  return {
    type: 'unknown',
    message: error.message || 'An unexpected error occurred during upload.',
    originalError: error,
    context
  };
}

/**
 * Shows appropriate toast notification for the error
 * @param uploadError - The categorized error
 * @param duration - Toast duration in milliseconds
 */
function showErrorToast(uploadError: UploadError, duration: number): void {
  const titles = {
    validation: 'Invalid File',
    network: 'Connection Error',
    processing: 'Processing Failed',
    server: 'Server Error',
    unknown: 'Upload Failed'
  };

  toast({
    title: titles[uploadError.type],
    description: uploadError.message,
    variant: 'destructive',
    duration
  });
}

/**
 * Handles successful upload with consistent messaging
 * @param message - Success message to display
 * @param config - Configuration for success handling
 */
export function handleUploadSuccess(
  message: string = 'File uploaded successfully!',
  config: Partial<ErrorHandlerConfig> = {}
): void {
  const finalConfig = { ...DEFAULT_ERROR_CONFIG, ...config };

  if (finalConfig.logToConsole) {
    console.log(`[${finalConfig.context}] Upload Success:`, message);
  }

  if (finalConfig.showToast) {
    toast({
      title: 'Upload Successful',
      description: message,
      variant: 'default',
      duration: finalConfig.toastDuration
    });
  }
}

/**
 * Handles upload progress updates
 * @param progress - Progress percentage (0-100)
 * @param message - Optional progress message
 * @param config - Configuration for progress handling
 */
export function handleUploadProgress(
  progress: number,
  message?: string,
  config: Partial<ErrorHandlerConfig> = {}
): void {
  const finalConfig = { ...DEFAULT_ERROR_CONFIG, ...config };

  if (finalConfig.logToConsole) {
    console.log(`[${finalConfig.context}] Upload Progress: ${progress}%`, message || '');
  }

  // Progress updates typically don't show toasts to avoid spam
  // But can be customized if needed
}

/**
 * Creates a standardized error message for specific upload contexts
 * @param context - The upload context (e.g., 'AI Tutor', 'Auto Assessment')
 * @param fileType - The type of file being uploaded
 * @returns Contextual error message
 */
export function createContextualErrorMessage(
  context: string,
  fileType?: string
): string {
  const fileTypeText = fileType ? ` ${fileType}` : '';
  return `Failed to upload${fileTypeText} file to ${context}. Please try again.`;
}

/**
 * Validates and handles file upload in a standardized way
 * @param file - The file to upload
 * @param uploadFn - Function that performs the actual upload
 * @param config - Error handling configuration
 * @returns Promise that resolves with upload result or rejects with handled error
 */
export async function handleFileUpload<T>(
  file: File,
  uploadFn: (file: File) => Promise<T>,
  config: ErrorHandlerConfig = {}
): Promise<T> {
  try {
    const result = await uploadFn(file);
    handleUploadSuccess(
      `${file.name} uploaded successfully!`,
      { ...config, showToast: false } // Let the calling component handle success toast
    );
    return result;
  } catch (error) {
    const uploadError = handleUploadError(error, config);
    throw uploadError;
  }
}

/**
 * Gets user-friendly error messages for common upload scenarios
 */
export const UPLOAD_ERROR_MESSAGES = {
  FILE_TOO_LARGE: 'File size exceeds the maximum allowed limit.',
  UNSUPPORTED_FORMAT: 'File format is not supported.',
  NETWORK_ERROR: 'Network connection failed. Please check your internet connection.',
  SERVER_ERROR: 'Server is temporarily unavailable. Please try again later.',
  PROCESSING_ERROR: 'Failed to process the uploaded file.',
  VALIDATION_ERROR: 'File validation failed.',
  UNKNOWN_ERROR: 'An unexpected error occurred during upload.'
} as const;

/**
 * Type for upload error message keys
 */
export type UploadErrorMessageKey = keyof typeof UPLOAD_ERROR_MESSAGES;