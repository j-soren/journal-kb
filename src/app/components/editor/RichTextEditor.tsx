'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { useCallback, useEffect, useImperativeHandle, forwardRef, useState } from 'react';
import { Image } from './ImageExtension';
import { FileAttachment } from './FileAttachmentExtension';
import MediaUpload from '../MediaUpload';
import type { UploadedFile } from '@/app/lib/mediaUtils';

// Import some common languages for code highlighting
import js from 'highlight.js/lib/languages/javascript';
import ts from 'highlight.js/lib/languages/typescript';
import html from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import python from 'highlight.js/lib/languages/python';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import bash from 'highlight.js/lib/languages/bash';


interface RichTextEditorProps {
  content?: string;
  onChange?: (content: string) => void;
  placeholder?: string;
  editable?: boolean;
  className?: string;
  entries?: Array<{ id: string; title: string }>;
  onEntryLinkClick?: (entryId: string, entryTitle: string) => void;
}

export interface RichTextEditorRef {
  getContent: () => string;
  setContent: (content: string) => void;
  focus: () => void;
}

const RichTextEditor = forwardRef<RichTextEditorRef, RichTextEditorProps>((
  {
    content = '',
    onChange,
    placeholder = 'Start writing...',
    editable = true,
    className = '',
    entries = [],
    onEntryLinkClick,
  },
  ref
) => {
  const [showMediaUpload, setShowMediaUpload] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // Disable the default image extension to use our custom one
        image: false,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-blue-600 dark:text-blue-400 underline cursor-pointer',
        },
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Image,
      FileAttachment,
    ],
    content,
    editable,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-slate dark:prose-invert max-w-none focus:outline-none',
      },
    },
  });

  useImperativeHandle(ref, () => ({
    getContent: () => {
      try {
        return editor?.getHTML() || '';
      } catch (error) {
        console.error('Error getting content:', error);
        return '';
      }
    },
    setContent: (newContent: string) => {
      try {
        if (editor && editor.commands) {
          editor.commands.setContent(newContent || '');
        }
      } catch (error) {
        console.error('Error setting content:', error);
      }
    },
    focus: () => {
      try {
        editor?.commands.focus();
      } catch (error) {
        console.error('Error focusing editor:', error);
      }
    },
  }));

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  const setLink = useCallback(() => {
    const previousUrl = editor?.getAttributes('link').href;
    const url = window.prompt('URL', previousUrl);

    // cancelled
    if (url === null) {
      return;
    }

    // empty
    if (url === '') {
      editor?.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    // update link
    editor?.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }, [editor]);

  const addCodeBlock = useCallback(() => {
    const language = window.prompt('Language (e.g., javascript, python, etc.)', 'javascript');
    editor?.chain().focus().insertContent({
      type: 'codeBlock',
      attrs: { language },
    }).run();
  }, [editor]);

  const handleMediaUpload = useCallback((files: UploadedFile[]) => {
    files.forEach((file) => {
      if (file.mimeType.startsWith('image/')) {
        // Insert image
        editor?.chain().focus().setImage({
          src: file.url,
          alt: file.originalName,
          title: file.originalName,
        }).run();
      } else {
        // Insert file attachment
        editor?.chain().focus().setFileAttachment({
          url: file.url,
          filename: file.filename,
          size: file.size,
          mimeType: file.mimeType,
          title: file.originalName,
        }).run();
      }
    });
    setShowMediaUpload(false);
  }, [editor]);

  const handleMediaError = useCallback((error: string) => {
    console.error('Media upload error:', error);
    alert(`Upload failed: ${error}`);
  }, []);

  // const addEntryLink = useCallback(() => {
  //   const entryTitle = window.prompt('Enter entry title to link to:');
  //   if (!entryTitle) return;
  //   
  //   // Find matching entry
  //   const matchingEntry = entries.find(
  //     entry => entry.title.toLowerCase().includes(entryTitle.toLowerCase())
  //   );

  //   if (matchingEntry) {
  //     editor?.chain().focus().setEntryLink({
  //       entryId: matchingEntry.id,
  //       entryTitle: matchingEntry.title,
  //     }).run();
  //   } else {
  //     alert(`No entry found with title containing "${entryTitle}". Available entries: ${entries.map(e => e.title).join(', ')}`);
  //   }
  // }, [editor, entries]);

  if (!editor) {
    return <div className="h-64 bg-slate-100 dark:bg-slate-800 rounded-lg animate-pulse" />;
  }

  return (
    <div className={`border border-slate-300 dark:border-slate-600 rounded-lg overflow-hidden ${className}`}>
      {editable && (
        <div className="border-b border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 p-2 flex flex-wrap gap-1">
          {/* Text Formatting */}
          <div className="flex items-center gap-1 border-r border-slate-300 dark:border-slate-600 pr-2 mr-2">
            <button
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-700 ${
                editor.isActive('bold') ? 'bg-slate-200 dark:bg-slate-700' : ''
              }`}
              title="Bold"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 4a1 1 0 011-1h3a3 3 0 013 3v.5a3.5 3.5 0 01-3.5 3.5H6v2h3.5a1 1 0 110 2H6a1 1 0 01-1-1V4zm2 1v4h2a1 1 0 100-2H7V5z" clipRule="evenodd" />
              </svg>
            </button>
            <button
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-700 ${
                editor.isActive('italic') ? 'bg-slate-200 dark:bg-slate-700' : ''
              }`}
              title="Italic"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8 1a1 1 0 011 1v1h2a1 1 0 110 2H9.5l-1 8H10a1 1 0 110 2H7a1 1 0 01-1-1v-1H4a1 1 0 110-2h1.5l1-8H5a1 1 0 110-2h3V2a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
            </button>
            <button
              onClick={() => editor.chain().focus().toggleCode().run()}
              className={`p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-700 ${
                editor.isActive('code') ? 'bg-slate-200 dark:bg-slate-700' : ''
              }`}
              title="Inline Code"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </button>
          </div>

          {/* Headers */}
          <div className="flex items-center gap-1 border-r border-slate-300 dark:border-slate-600 pr-2 mr-2">
            <button
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              className={`px-2 py-1 rounded text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 ${
                editor.isActive('heading', { level: 1 }) ? 'bg-slate-200 dark:bg-slate-700' : ''
              }`}
              title="Heading 1"
            >
              H1
            </button>
            <button
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              className={`px-2 py-1 rounded text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 ${
                editor.isActive('heading', { level: 2 }) ? 'bg-slate-200 dark:bg-slate-700' : ''
              }`}
              title="Heading 2"
            >
              H2
            </button>
            <button
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              className={`px-2 py-1 rounded text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 ${
                editor.isActive('heading', { level: 3 }) ? 'bg-slate-200 dark:bg-slate-700' : ''
              }`}
              title="Heading 3"
            >
              H3
            </button>
          </div>

          {/* Lists */}
          <div className="flex items-center gap-1 border-r border-slate-300 dark:border-slate-600 pr-2 mr-2">
            <button
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={`p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-700 ${
                editor.isActive('bulletList') ? 'bg-slate-200 dark:bg-slate-700' : ''
              }`}
              title="Bullet List"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
              </svg>
            </button>
            <button
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={`p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-700 ${
                editor.isActive('orderedList') ? 'bg-slate-200 dark:bg-slate-700' : ''
              }`}
              title="Numbered List"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </button>
            <button
              onClick={() => editor.chain().focus().toggleTaskList().run()}
              className={`p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-700 ${
                editor.isActive('taskList') ? 'bg-slate-200 dark:bg-slate-700' : ''
              }`}
              title="Task List"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
          </div>

          {/* Advanced */}
          <div className="flex items-center gap-1">
            <button
              onClick={setLink}
              className={`p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-700 ${
                editor.isActive('link') ? 'bg-slate-200 dark:bg-slate-700' : ''
              }`}
              title="Add Link"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
            </button>
            <button
              onClick={addCodeBlock}
              className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
              title="Code Block"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </button>
            <button
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              className={`p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-700 ${
                editor.isActive('blockquote') ? 'bg-slate-200 dark:bg-slate-700' : ''
              }`}
              title="Quote"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
              </svg>
            </button>
            
            {/* Media Upload */}
            <button
              onClick={() => setShowMediaUpload(true)}
              className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
              title="Upload Image or File"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </button>
            {/* {entries.length > 0 && (
              <button
                onClick={addEntryLink}
                className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                title="Link to Entry"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 2 0 01-2 2z" />
                </svg>
              </button>
            )} */}
          </div>
        </div>
      )}
      
      <div className="p-4 min-h-64 max-h-96 overflow-y-auto bg-white dark:bg-slate-900">
        <EditorContent 
          editor={editor} 
          className="focus:outline-none"
          placeholder={placeholder}
        />
      </div>
      
      {/* Media Upload Modal */}
      {showMediaUpload && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="border-b dark:border-slate-700 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Upload Media
                </h3>
                <button
                  onClick={() => setShowMediaUpload(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="p-4">
              <MediaUpload
                onFilesUploaded={handleMediaUpload}
                onError={handleMediaError}
                multiple={true}
                className="w-full"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

RichTextEditor.displayName = 'RichTextEditor';

export default RichTextEditor;