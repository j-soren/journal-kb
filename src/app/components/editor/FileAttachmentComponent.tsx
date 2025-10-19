'use client';

import { NodeViewWrapper, NodeViewProps } from '@tiptap/react';
import { useState } from 'react';
import { formatFileSize, getFileIcon, getFileCategory } from '@/app/lib/mediaUtils';

type FileAttachmentComponentProps = NodeViewProps;

export default function FileAttachmentComponent({ node, selected, editor }: FileAttachmentComponentProps) {
  const [showControls, setShowControls] = useState(false);
  const { url, filename, size, mimeType, title } = node.attrs;

  const handleDelete = () => {
    const { from } = editor.state.selection;
    editor.chain().focus().deleteRange({ from, to: from + node.nodeSize }).run();
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const category = getFileCategory(mimeType);
  const icon = getFileIcon(mimeType);

  return (
    <NodeViewWrapper 
      className={`react-component ${selected ? 'ProseMirror-selectednode' : ''}`}
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(false)}
    >
      <div className={`
        border rounded-lg p-4 bg-slate-50 dark:bg-slate-800 transition-all
        ${selected || showControls ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/10' : 'border-slate-200 dark:border-slate-700'}
      `}>
        <div className="flex items-center gap-4">
          {/* File Icon */}
          <div className="flex-shrink-0">
            <div className="w-12 h-12 bg-white dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600 flex items-center justify-center text-2xl">
              {icon}
            </div>
          </div>

          {/* File Info */}
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-slate-900 dark:text-white truncate">
              {title || filename}
            </h4>
            <div className="flex items-center gap-2 mt-1 text-sm text-slate-500 dark:text-slate-400">
              <span className="capitalize">{category}</span>
              <span>•</span>
              <span>{formatFileSize(size)}</span>
              <span>•</span>
              <span className="truncate">{filename}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="px-3 py-2 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/20 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
              title="Download file"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download
            </button>

            {(selected || showControls) && (
              <button
                onClick={handleDelete}
                className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                title="Delete attachment"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Additional Info */}
        {mimeType && (
          <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-600">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              MIME Type: <span className="font-mono">{mimeType}</span>
            </div>
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}