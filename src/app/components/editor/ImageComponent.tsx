'use client';

import { NodeViewWrapper, NodeViewProps } from '@tiptap/react';
import { useState, useRef, useCallback } from 'react';
import Image from 'next/image';

type ImageComponentProps = NodeViewProps;

export default function ImageComponent({ node, updateAttributes, selected, editor }: ImageComponentProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const startSize = useRef({ width: 0, height: 0 });
  const startMouse = useRef({ x: 0, y: 0 });

  const { src, alt, title, width, height } = node.attrs;

  const handleImageLoad = useCallback(() => {
    setIsLoading(false);
    setHasError(false);
    
    // If no width/height set, use natural dimensions with max width
    if (imageRef.current && !width && !height) {
      const { naturalWidth, naturalHeight } = imageRef.current;
      const maxWidth = 800;
      
      if (naturalWidth > maxWidth) {
        const ratio = maxWidth / naturalWidth;
        updateAttributes({
          width: maxWidth,
          height: naturalHeight * ratio,
        });
      }
    }
  }, [width, height, updateAttributes]);

  const handleImageError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent, handle: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!imageRef.current) return;

    setIsResizing(true);
    startMouse.current = { x: e.clientX, y: e.clientY };
    startSize.current = {
      width: imageRef.current.offsetWidth,
      height: imageRef.current.offsetHeight,
    };

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!imageRef.current) return;

      const deltaX = moveEvent.clientX - startMouse.current.x;
      const deltaY = moveEvent.clientY - startMouse.current.y;

      let newWidth = startSize.current.width;
      let newHeight = startSize.current.height;

      const aspectRatio = startSize.current.width / startSize.current.height;

      switch (handle) {
        case 'se': // Bottom-right
          newWidth = Math.max(100, startSize.current.width + deltaX);
          newHeight = newWidth / aspectRatio;
          break;
        case 'sw': // Bottom-left
          newWidth = Math.max(100, startSize.current.width - deltaX);
          newHeight = newWidth / aspectRatio;
          break;
        case 'ne': // Top-right
          newWidth = Math.max(100, startSize.current.width + deltaX);
          newHeight = newWidth / aspectRatio;
          break;
        case 'nw': // Top-left
          newWidth = Math.max(100, startSize.current.width - deltaX);
          newHeight = newWidth / aspectRatio;
          break;
      }

      updateAttributes({ width: Math.round(newWidth), height: Math.round(newHeight) });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [updateAttributes]);

  const handleDelete = () => {
    const { from } = editor.state.selection;
    editor.chain().focus().deleteRange({ from, to: from + node.nodeSize }).run();
  };

  const handleAltChange = (newAlt: string) => {
    updateAttributes({ alt: newAlt });
  };

  if (hasError) {
    return (
      <NodeViewWrapper className="react-component">
        <div className="flex items-center justify-center w-full h-32 bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg">
          <div className="text-center text-slate-500 dark:text-slate-400">
            <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm">Failed to load image</p>
            <p className="text-xs mt-1">{src}</p>
          </div>
        </div>
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper 
      className={`react-component relative inline-block ${selected ? 'ProseMirror-selectednode' : ''}`}
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => !isResizing && setShowControls(false)}
    >
      <div className="relative group">
        {/* Loading indicator */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-100 dark:bg-slate-800 rounded-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        )}

        {/* Image */}
        <img
          ref={imageRef}
          src={src}
          alt={alt || 'Image'}
          title={title}
          width={width}
          height={height}
          onLoad={handleImageLoad}
          onError={handleImageError}
          className={`max-w-full h-auto rounded-lg transition-opacity ${
            isLoading ? 'opacity-0' : 'opacity-100'
          } ${selected || showControls ? 'ring-2 ring-blue-500 ring-opacity-50' : ''}`}
          draggable={false}
        />

        {/* Resize handles */}
        {(selected || showControls) && !isLoading && (
          <>
            <div
              className="absolute -bottom-1 -right-1 w-3 h-3 bg-blue-500 border border-white rounded-full cursor-se-resize"
              onMouseDown={(e) => handleMouseDown(e, 'se')}
            />
            <div
              className="absolute -bottom-1 -left-1 w-3 h-3 bg-blue-500 border border-white rounded-full cursor-sw-resize"
              onMouseDown={(e) => handleMouseDown(e, 'sw')}
            />
            <div
              className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 border border-white rounded-full cursor-ne-resize"
              onMouseDown={(e) => handleMouseDown(e, 'ne')}
            />
            <div
              className="absolute -top-1 -left-1 w-3 h-3 bg-blue-500 border border-white rounded-full cursor-nw-resize"
              onMouseDown={(e) => handleMouseDown(e, 'nw')}
            />
          </>
        )}

        {/* Control toolbar */}
        {(selected || showControls) && !isLoading && (
          <div className="absolute -top-8 left-0 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg px-2 py-1 flex items-center gap-2 text-sm">
            <input
              type="text"
              placeholder="Alt text..."
              value={alt || ''}
              onChange={(e) => handleAltChange(e.target.value)}
              className="px-2 py-1 text-xs border rounded bg-transparent min-w-0 w-24 focus:outline-none focus:ring-1 focus:ring-blue-500"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              onClick={handleDelete}
              className="text-red-500 hover:text-red-700 p-1 rounded transition-colors"
              title="Delete image"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        )}

        {/* Dimensions display */}
        {(selected || showControls) && !isLoading && width && height && (
          <div className="absolute -bottom-6 right-0 text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 px-1 py-0.5 rounded border">
            {Math.round(width)} × {Math.round(height)}
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}