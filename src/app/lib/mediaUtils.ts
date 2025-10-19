export interface UploadedFile {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  uploadedAt: Date;
}

export interface MediaUploadOptions {
  maxSize?: number; // in bytes
  allowedTypes?: string[];
  quality?: number; // for image compression (0-1)
  maxWidth?: number; // for image resizing
  maxHeight?: number; // for image resizing
}

const defaultOptions: Required<MediaUploadOptions> = {
  maxSize: 10 * 1024 * 1024, // 10MB
  allowedTypes: [
    // Images
    'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
    // Documents
    'application/pdf', 'text/plain', 'text/markdown',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    // Archives
    'application/zip', 'application/x-zip-compressed',
    // Code files
    'text/javascript', 'text/css', 'application/json',
    // Other
    'text/csv', 'application/vnd.ms-excel'
  ],
  quality: 0.8,
  maxWidth: 1920,
  maxHeight: 1080,
};

/**
 * Validate file against upload options
 */
export function validateFile(file: File, options: MediaUploadOptions = {}): { valid: boolean; error?: string } {
  const opts = { ...defaultOptions, ...options };

  if (file.size > opts.maxSize) {
    return {
      valid: false,
      error: `File size (${formatFileSize(file.size)}) exceeds maximum allowed size (${formatFileSize(opts.maxSize)})`
    };
  }

  if (!opts.allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type "${file.type}" is not supported`
    };
  }

  return { valid: true };
}

/**
 * Format file size in human readable format
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Get file type category for display
 */
export function getFileCategory(mimeType: string): 'image' | 'document' | 'archive' | 'code' | 'other' {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.includes('pdf') || mimeType.includes('word') || mimeType.includes('document')) return 'document';
  if (mimeType.includes('zip') || mimeType.includes('archive')) return 'archive';
  if (mimeType.includes('javascript') || mimeType.includes('json') || mimeType.includes('css') || mimeType === 'text/plain') return 'code';
  return 'other';
}

/**
 * Get file icon based on type
 */
export function getFileIcon(mimeType: string): string {
  const category = getFileCategory(mimeType);
  
  switch (category) {
    case 'image': return '🖼️';
    case 'document': return '📄';
    case 'archive': return '📦';
    case 'code': return '💻';
    default: return '📁';
  }
}

/**
 * Compress image if needed
 */
export function compressImage(
  file: File, 
  options: MediaUploadOptions = {}
): Promise<{ file: File | Blob; url: string }> {
  const opts = { ...defaultOptions, ...options };
  
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      // Not an image, return as-is
      resolve({ file, url: URL.createObjectURL(file) });
      return;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      // Calculate new dimensions
      let { width, height } = img;
      
      if (width > opts.maxWidth || height > opts.maxHeight) {
        const ratio = Math.min(opts.maxWidth / width, opts.maxHeight / height);
        width *= ratio;
        height *= ratio;
      }

      canvas.width = width;
      canvas.height = height;

      // Draw and compress
      ctx?.drawImage(img, 0, 0, width, height);
      
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            resolve({ file: blob, url });
          } else {
            reject(new Error('Failed to compress image'));
          }
        },
        file.type,
        opts.quality
      );
    };

    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Upload file to server (mock implementation - you'd replace with real upload)
 */
export async function uploadFile(file: File | Blob, originalName: string): Promise<UploadedFile> {
  // Mock upload - in real implementation, this would upload to your server/cloud storage
  const id = generateFileId();
  const url = URL.createObjectURL(file);
  
  // Simulate upload delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  return {
    id,
    filename: `${id}-${originalName}`,
    originalName,
    mimeType: file.type,
    size: file.size,
    url,
    uploadedAt: new Date()
  };
}

/**
 * Generate unique file ID
 */
function generateFileId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * Create thumbnail for image files
 */
export function createThumbnail(file: File, maxSize: number = 150): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('File is not an image'));
      return;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      const { width, height } = img;
      const ratio = Math.min(maxSize / width, maxSize / height);
      
      canvas.width = width * ratio;
      canvas.height = height * ratio;

      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(URL.createObjectURL(blob));
          } else {
            reject(new Error('Failed to create thumbnail'));
          }
        },
        'image/jpeg',
        0.7
      );
    };

    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Get supported file types for display
 */
export function getSupportedFileTypes(): { category: string; types: string[]; extensions: string[] }[] {
  return [
    {
      category: 'Images',
      types: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      extensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp']
    },
    {
      category: 'Documents',
      types: ['application/pdf', 'text/plain', 'text/markdown'],
      extensions: ['.pdf', '.txt', '.md']
    },
    {
      category: 'Archives',
      types: ['application/zip'],
      extensions: ['.zip']
    },
    {
      category: 'Code',
      types: ['text/javascript', 'text/css', 'application/json'],
      extensions: ['.js', '.css', '.json']
    }
  ];
}

/**
 * Extract text content from files (for search indexing)
 */
export async function extractTextContent(file: File): Promise<string> {
  if (file.type === 'text/plain' || file.type === 'text/markdown') {
    return await file.text();
  }
  
  if (file.type === 'application/json') {
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      return JSON.stringify(json, null, 2);
    } catch {
      return await file.text();
    }
  }
  
  // For other file types, return empty string
  // In a real implementation, you might use libraries to extract text from PDFs, etc.
  return '';
}