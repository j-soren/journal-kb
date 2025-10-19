'use client';

import { useState, useRef, useCallback } from 'react';
import { 
  validateFile, 
  compressImage, 
  uploadFile, 
  createThumbnail,
  formatFileSize,
  getFileIcon,
  getFileCategory,
  getSupportedFileTypes,
  type UploadedFile,
  type MediaUploadOptions
} from '@/app/lib/mediaUtils';

interface MediaUploadProps {
  onFilesUploaded: (files: UploadedFile[]) => void;
  onError: (error: string) => void;
  options?: MediaUploadOptions;
  multiple?: boolean;
  className?: string;
  accept?: string;
}

interface UploadingFile {
  file: File;
  progress: number;
  status: 'uploading' | 'completed' | 'error';
  error?: string;
  thumbnail?: string;
  uploadedFile?: UploadedFile;
}

export default function MediaUpload({
  onFilesUploaded,
  onError,
  options = {},
  multiple = true,
  className = '',
  accept
}: MediaUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const [showSupportedTypes, setShowSupportedTypes] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const validFiles: File[] = [];
    
    // Validate all files first
    for (const file of fileArray) {
      const validation = validateFile(file, options);
      if (!validation.valid) {
        onError(`${file.name}: ${validation.error}`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    // Initialize uploading files state
    const initialUploadingFiles: UploadingFile[] = validFiles.map(file => ({
      file,
      progress: 0,
      status: 'uploading' as const
    }));

    setUploadingFiles(initialUploadingFiles);

    // Generate thumbnails for images
    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];
      if (file.type.startsWith('image/')) {
        try {
          const thumbnail = await createThumbnail(file);
          setUploadingFiles(prev => 
            prev.map((item, index) => 
              index === i ? { ...item, thumbnail } : item
            )
          );
        } catch (error) {
          console.warn('Failed to create thumbnail:', error);
        }
      }
    }

    // Upload files
    const uploadedFiles: UploadedFile[] = [];
    
    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];
      
      try {
        // Update progress to show compression/processing
        setUploadingFiles(prev => 
          prev.map((item, index) => 
            index === i ? { ...item, progress: 20 } : item
          )
        );

        // Compress images if needed
        const { file: processedFile } = file.type.startsWith('image/') 
          ? await compressImage(file, options)
          : { file };

        // Update progress to show upload starting
        setUploadingFiles(prev => 
          prev.map((item, index) => 
            index === i ? { ...item, progress: 40 } : item
          )
        );

        // Upload file
        const uploadedFile = await uploadFile(processedFile, file.name);
        uploadedFiles.push(uploadedFile);

        // Update progress to completed
        setUploadingFiles(prev => 
          prev.map((item, index) => 
            index === i ? { 
              ...item, 
              progress: 100, 
              status: 'completed',
              uploadedFile 
            } : item
          )
        );

      } catch (error) {
        console.error('Upload failed:', error);
        setUploadingFiles(prev => 
          prev.map((item, index) => 
            index === i ? { 
              ...item, 
              status: 'error',
              error: error instanceof Error ? error.message : 'Upload failed'
            } : item
          )
        );
      }
    }

    // Notify parent component
    if (uploadedFiles.length > 0) {
      onFilesUploaded(uploadedFiles);
    }

    // Clear uploading files after a delay
    setTimeout(() => {
      setUploadingFiles([]);
    }, 3000);

  }, [options, onFilesUploaded, onError]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFiles(files);
    }
  }, [handleFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFiles(files);
    }
    // Reset input value to allow re-uploading the same file
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [handleFiles]);

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  const removeUploadingFile = (index: number) => {
    setUploadingFiles(prev => prev.filter((_, i) => i !== index));
  };

  const supportedTypes = getSupportedFileTypes();

  return (
    <div className={className}>
      {/* File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple={multiple}
        accept={accept}
        onChange={handleFileInput}
        className="hidden"
      />

      {/* Drop Zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={openFileDialog}
        className={`
          relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
          ${isDragOver 
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/10' 
            : 'border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500'
          }
        `}
      >
        <div className="space-y-2">
          <div className="flex justify-center">
            <svg className="w-12 h-12 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <div>
            <p className="text-lg font-medium text-slate-700 dark:text-slate-300">
              {isDragOver ? 'Drop files here' : 'Upload files'}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Drag and drop files here, or click to select files
            </p>
          </div>
          
          <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
            <span>Max {formatFileSize(options.maxSize || 10 * 1024 * 1024)}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowSupportedTypes(!showSupportedTypes);
              }}
              className="text-blue-500 hover:text-blue-700 underline"
            >
              Supported formats
            </button>
          </div>
        </div>
      </div>

      {/* Supported File Types */}
      {showSupportedTypes && (
        <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
          <h4 className="font-medium text-slate-700 dark:text-slate-300 mb-2">Supported File Types</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {supportedTypes.map((category) => (
              <div key={category.category}>
                <div className="font-medium text-sm text-slate-600 dark:text-slate-400 mb-1">
                  {category.category}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-500">
                  {category.extensions.join(', ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Uploading Files Progress */}
      {uploadingFiles.length > 0 && (
        <div className="mt-4 space-y-2">
          {uploadingFiles.map((uploadingFile, index) => (
            <div key={index} className="bg-white dark:bg-slate-800 rounded-lg p-3 border">
              <div className="flex items-center gap-3">
                {/* Thumbnail or Icon */}
                <div className="flex-shrink-0">
                  {uploadingFile.thumbnail ? (
                    <img 
                      src={uploadingFile.thumbnail} 
                      alt={uploadingFile.file.name}
                      className="w-12 h-12 object-cover rounded"
                    />
                  ) : (
                    <div className="w-12 h-12 bg-slate-100 dark:bg-slate-700 rounded flex items-center justify-center text-xl">
                      {getFileIcon(uploadingFile.file.type)}
                    </div>
                  )}
                </div>

                {/* File Info */}
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-slate-700 dark:text-slate-300 truncate">
                    {uploadingFile.file.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {formatFileSize(uploadingFile.file.size)} • {getFileCategory(uploadingFile.file.type)}
                  </div>
                  
                  {/* Progress Bar */}
                  {uploadingFile.status === 'uploading' && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span>Uploading...</span>
                        <span>{uploadingFile.progress}%</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1">
                        <div 
                          className="bg-blue-500 h-1 rounded-full transition-all duration-300"
                          style={{ width: `${uploadingFile.progress}%` }}
                        />
                      </div>
                    </div>
                  )}
                  
                  {/* Status Messages */}
                  {uploadingFile.status === 'completed' && (
                    <div className="text-xs text-green-600 dark:text-green-400 mt-1">
                      ✓ Upload completed
                    </div>
                  )}
                  
                  {uploadingFile.status === 'error' && (
                    <div className="text-xs text-red-600 dark:text-red-400 mt-1">
                      ✗ {uploadingFile.error || 'Upload failed'}
                    </div>
                  )}
                </div>

                {/* Remove Button */}
                <button
                  onClick={() => removeUploadingFile(index)}
                  className="flex-shrink-0 text-slate-400 hover:text-red-500 transition-colors"
                  title="Remove"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}