// Dynamic imports for heavy AI processing libraries
// This helps reduce the main bundle size by loading these only when needed

export const loadPDFLoader = async () => {
  const { PDFLoader } = await import('@langchain/community/document_loaders/fs/pdf');
  return PDFLoader;
};

export const loadOpenAI = async () => {
  const { OpenAI } = await import('openai');
  return OpenAI;
};

export const loadTesseract = async () => {
  const tesseract = await import('tesseract.js');
  return tesseract;
};

export const loadSharp = async () => {
  try {
    const sharp = await import('sharp');
    return sharp.default;
  } catch (error) {
    console.warn('[loadSharp] Sharp module failed to load, using fallback:', error);
    // Return a comprehensive fallback implementation for Sharp that mimics the Sharp API
    const createChainableSharp = (buffer: Buffer) => {
       const chainable = {
         metadata: async () => ({
           width: 1920,
           height: 1080,
           format: 'jpeg',
           channels: 3,
           density: 72
         }),
         resize: (options: any) => createChainableSharp(buffer),
         grayscale: () => createChainableSharp(buffer),
         normalize: (options?: any) => createChainableSharp(buffer),
         sharpen: (options?: any) => createChainableSharp(buffer),
         median: (size?: number) => createChainableSharp(buffer),
         convolve: (options: any) => createChainableSharp(buffer),
         extract: (options: any) => createChainableSharp(buffer),
         gamma: (gamma?: number) => createChainableSharp(buffer),
         threshold: (threshold: number, options?: any) => createChainableSharp(buffer),
         png: () => ({
           toBuffer: async () => buffer || Buffer.from('fallback-image-data')
         }),
         toBuffer: async () => buffer || Buffer.from('fallback-image-data')
       };
       return chainable;
     };
    
    const fallbackSharp = (buffer: Buffer) => createChainableSharp(buffer);
     
     // Add static methods and properties that Sharp normally has
     fallbackSharp.cache = () => {};
     fallbackSharp.concurrency = () => {};
     fallbackSharp.kernel = {
       lanczos2: 'lanczos2',
       lanczos3: 'lanczos3',
       cubic: 'cubic',
       mitchell: 'mitchell'
     };
     
     return fallbackSharp;
  }
};

export const loadMammoth = async () => {
  const mammoth = await import('mammoth');
  return mammoth.default;
};

// Utility function to load multiple AI libraries at once
export const loadAIProcessingLibraries = async () => {
  const [PDFLoader, OpenAI, tesseract, sharp, mammoth] = await Promise.all([
    loadPDFLoader(),
    loadOpenAI(),
    loadTesseract(),
    loadSharp(),
    loadMammoth()
  ]);

  return {
    PDFLoader,
    OpenAI,
    tesseract,
    sharp,
    mammoth
  };
};