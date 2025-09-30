/**
 * Standardized file validation utility for document uploads
 * Supports .docx and .png formats with consistent validation rules
 */

export interface FileValidationResult {
  isValid: boolean;
  error?: string;
  fileType?: 'document' | 'image';
}

export interface FileValidationConfig {
  maxImageSize?: number; // in bytes, default 25MB
  maxDocumentSize?: number; // in bytes, default 10MB
  allowedImageTypes?: string[];
  allowedDocumentTypes?: string[];
}

// Default configuration
const DEFAULT_CONFIG: Required<FileValidationConfig> = {
  maxImageSize: 25 * 1024 * 1024, // 25MB
  maxDocumentSize: 10 * 1024 * 1024, // 10MB
  allowedImageTypes: [
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/gif',
    'image/webp',
    'image/bmp',
    'image/tiff'
  ],
  allowedDocumentTypes: [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
    'application/msword', // .doc
    'application/pdf',
    'text/plain'
  ]
};

/**
 * Validates a file based on type, size, and format requirements
 * @param file - The file to validate
 * @param config - Optional configuration to override defaults
 * @returns FileValidationResult with validation status and details
 */
export function validateFile(
  file: File,
  config: FileValidationConfig = {}
): FileValidationResult {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };

  // Check if file exists
  if (!file) {
    return {
      isValid: false,
      error: 'No file selected. Please choose a file to upload.'
    };
  }

  // Determine file type category
  const isImage = finalConfig.allowedImageTypes.includes(file.type);
  const isDocument = finalConfig.allowedDocumentTypes.includes(file.type);

  // Check if file type is supported
  if (!isImage && !isDocument) {
    const supportedTypes = [
      ...finalConfig.allowedDocumentTypes.map(type => {
        switch (type) {
          case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
            return '.docx';
          case 'application/msword':
            return '.doc';
          case 'application/pdf':
            return '.pdf';
          case 'text/plain':
            return '.txt';
          default:
            return type;
        }
      }),
      ...finalConfig.allowedImageTypes.map(type => {
        switch (type) {
          case 'image/png':
            return '.png';
          case 'image/jpeg':
          case 'image/jpg':
            return '.jpg/.jpeg';
          case 'image/gif':
            return '.gif';
          case 'image/webp':
            return '.webp';
          case 'image/bmp':
            return '.bmp';
          case 'image/tiff':
            return '.tiff';
          default:
            return type;
        }
      })
    ];

    return {
      isValid: false,
      error: `Unsupported file type. Please upload one of the following formats: ${supportedTypes.join(', ')}`
    };
  }

  // Check file size based on type
  const fileType = isImage ? 'image' : 'document';
  const maxSize = isImage ? finalConfig.maxImageSize : finalConfig.maxDocumentSize;
  const maxSizeMB = Math.round(maxSize / (1024 * 1024));

  if (file.size > maxSize) {
    return {
      isValid: false,
      error: `File size too large. ${fileType === 'image' ? 'Images' : 'Documents'} must be under ${maxSizeMB}MB. Your file is ${Math.round(file.size / (1024 * 1024))}MB.`,
      fileType
    };
  }

  // Additional validation for specific file types
  if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    // Additional .docx validation could be added here
    if (!file.name.toLowerCase().endsWith('.docx')) {
      return {
        isValid: false,
        error: 'File appears to be corrupted or has an incorrect extension. Please ensure you are uploading a valid .docx file.',
        fileType: 'document'
      };
    }
  }

  if (file.type === 'image/png') {
    // Additional .png validation could be added here
    if (!file.name.toLowerCase().endsWith('.png')) {
      return {
        isValid: false,
        error: 'File appears to be corrupted or has an incorrect extension. Please ensure you are uploading a valid .png file.',
        fileType: 'image'
      };
    }
  }

  return {
    isValid: true,
    fileType
  };
}

/**
 * Gets user-friendly file type description
 * @param file - The file to describe
 * @returns Human-readable file type description
 */
export function getFileTypeDescription(file: File): string {
  switch (file.type) {
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return 'Word Document (.docx)';
    case 'application/msword':
      return 'Word Document (.doc)';
    case 'application/pdf':
      return 'PDF Document';
    case 'text/plain':
      return 'Text File';
    case 'image/png':
      return 'PNG Image';
    case 'image/jpeg':
    case 'image/jpg':
      return 'JPEG Image';
    case 'image/gif':
      return 'GIF Image';
    case 'image/webp':
      return 'WebP Image';
    case 'image/bmp':
      return 'BMP Image';
    case 'image/tiff':
      return 'TIFF Image';
    default:
      return file.name.split('.').pop()?.toUpperCase() + ' File' || 'Unknown File';
  }
}

/**
 * Formats file size in human-readable format
 * @param bytes - File size in bytes
 * @returns Formatted file size string
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Checks if a file is a supported document type
 * @param file - The file to check
 * @returns True if the file is a supported document
 */
export function isDocumentFile(file: File): boolean {
  return DEFAULT_CONFIG.allowedDocumentTypes.includes(file.type);
}

/**
 * Checks if a file is a supported image type
 * @param file - The file to check
 * @returns True if the file is a supported image
 */
export function isImageFile(file: File): boolean {
  return DEFAULT_CONFIG.allowedImageTypes.includes(file.type);
}

/**
 * Gets the appropriate accept attribute value for file inputs
 * @param fileTypes - Array of file types to accept ('document', 'image', or both)
 * @returns Accept attribute value for HTML file input
 */
export function getAcceptAttribute(fileTypes: ('document' | 'image')[] = ['document', 'image']): string {
  const acceptTypes: string[] = [];
  
  if (fileTypes.includes('document')) {
    acceptTypes.push(
      '.docx',
      '.doc', 
      '.pdf',
      '.txt',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'application/pdf',
      'text/plain'
    );
  }
  
  if (fileTypes.includes('image')) {
    acceptTypes.push(
      '.png',
      '.jpg',
      '.jpeg',
      '.gif',
      '.webp',
      '.bmp',
      '.tiff',
      'image/*'
    );
  }
  
  return acceptTypes.join(',');
}