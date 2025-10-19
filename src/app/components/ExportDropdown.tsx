'use client';

import { useState, useRef, useEffect } from 'react';
import type { Entry } from '@/app/types';
import { 
  exportEntryAsMarkdown, 
  exportEntriesAsMarkdown,
  exportEntriesAsJSON, 
  exportAsPDF,
  downloadAsFile,
  generateFilename
} from '@/app/lib/exportUtils';

interface ExportDropdownProps {
  entry?: Entry;
  entries?: Entry[];
  className?: string;
}

export default function ExportDropdown({ entry, entries = [], className = '' }: ExportDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const exportItems = entry ? [entry] : entries;
  const isMultiple = exportItems.length > 1;
  const prefix = entry ? entry.title || 'entry' : 'journal-kb-entries';

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExportMarkdown = () => {
    if (entry) {
      // Single entry export
      const content = exportEntryAsMarkdown(entry);
      const filename = generateFilename(entry.title || 'entry', 'md');
      downloadAsFile(content, filename, 'text/markdown');
    } else {
      // Multiple entries export
      const content = exportEntriesAsMarkdown(exportItems);
      const filename = generateFilename('journal-kb-export', 'md');
      downloadAsFile(content, filename, 'text/markdown');
    }
    setIsOpen(false);
  };

  const handleExportJSON = () => {
    const content = exportEntriesAsJSON(exportItems);
    const filename = generateFilename(prefix, 'json');
    downloadAsFile(content, filename, 'application/json');
    setIsOpen(false);
  };

  const handleExportPDF = () => {
    exportAsPDF(exportItems);
    setIsOpen(false);
  };

  if (exportItems.length === 0) {
    return null;
  }

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="px-3 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-2"
        title="Export"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        Export
        <svg className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-lg border dark:border-slate-700 py-1 z-[999]">
          <div className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400 border-b dark:border-slate-700">
            {isMultiple ? `Export ${exportItems.length} entries` : 'Export entry'}
          </div>
          
          <button
            onClick={handleExportMarkdown}
            className="w-full text-left px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Markdown (.md)
          </button>
          
          <button
            onClick={handleExportJSON}
            className="w-full text-left px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            JSON (.json)
          </button>
          
          <button
            onClick={handleExportPDF}
            className="w-full text-left px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            PDF (Print)
          </button>
        </div>
      )}
    </div>
  );
}