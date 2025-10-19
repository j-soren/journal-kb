'use client';

import { NodeViewWrapper } from '@tiptap/react';
import { useCallback } from 'react';

interface EntryLinkComponentProps {
  node: {
    attrs: {
      entryId: string;
      entryTitle: string;
    };
  };
  extension: {
    options: {
      onLinkClick?: (entryId: string, entryTitle: string) => void;
    };
  };
}

export default function EntryLinkComponent({ node, extension }: EntryLinkComponentProps) {
  const { entryId, entryTitle } = node.attrs;
  const { onLinkClick } = extension.options;

  const handleClick = useCallback(() => {
    if (onLinkClick) {
      onLinkClick(entryId, entryTitle);
    }
  }, [entryId, entryTitle, onLinkClick]);

  return (
    <NodeViewWrapper as="span" className="entry-link-wrapper">
      <span
        className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-md border border-blue-200 dark:border-blue-700 cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-800/40 transition-colors text-sm"
        onClick={handleClick}
        title={`Link to: ${entryTitle}`}
      >
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
        <span>[[{entryTitle}]]</span>
      </span>
    </NodeViewWrapper>
  );
}