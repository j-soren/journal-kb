'use client';

import { useState } from 'react';
import type { SearchResult } from '@/app/lib/searchUtils';

interface SearchResultsProps {
  results: SearchResult[];
  query: string;
  onSelectEntry: (entry: SearchResult) => void;
  isLoading?: boolean;
}

const matchTypeIcons = {
  title: '📝',
  content: '📄',
  tag: '🏷️',
  multiple: '🎯'
};

const matchTypeLabels = {
  title: 'Title match',
  content: 'Content match',
  tag: 'Tag match',
  multiple: 'Multiple matches'
};

export default function SearchResults({ 
  results, 
  query, 
  onSelectEntry, 
  isLoading = false 
}: SearchResultsProps) {
  const [expandedResults, setExpandedResults] = useState<Set<string>>(new Set());

  const toggleExpanded = (entryId: string) => {
    const newExpanded = new Set(expandedResults);
    if (newExpanded.has(entryId)) {
      newExpanded.delete(entryId);
    } else {
      newExpanded.add(entryId);
    }
    setExpandedResults(newExpanded);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 dark:text-green-400';
    if (score >= 50) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-slate-600 dark:text-slate-400';
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="bg-slate-200 dark:bg-slate-700 h-4 w-3/4 rounded mb-2"></div>
            <div className="bg-slate-200 dark:bg-slate-700 h-3 w-full rounded mb-1"></div>
            <div className="bg-slate-200 dark:bg-slate-700 h-3 w-2/3 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  if (!query.trim()) {
    return (
      <div className="text-center py-8 text-slate-500 dark:text-slate-400">
        <svg className="w-12 h-12 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <p>Enter a search term to find entries</p>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500 dark:text-slate-400">
        <svg className="w-12 h-12 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p className="text-lg font-medium mb-2">No results found</p>
        <p className="text-sm">Try different keywords or check your spelling</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-sm text-slate-600 dark:text-slate-400 mb-4">
        Found {results.length} result{results.length !== 1 ? 's' : ''} for &quot;{query}&quot;
      </div>

      {results.map((result) => {
        const isExpanded = expandedResults.has(result.id);
        const previewText = result.contentPreview || '';
        const shouldShowExpand = previewText.length > 150;

        return (
          <div
            key={result.id}
            className="border rounded-lg p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
            onClick={() => onSelectEntry(result)}
          >
            {/* Header with title and match info */}
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1 min-w-0">
                <h3 
                  className="text-lg font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 line-clamp-1"
                  dangerouslySetInnerHTML={{ __html: result.highlightedTitle }}
                />
                <div className="flex items-center gap-2 mt-1 text-sm text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <span>{matchTypeIcons[result.matchType]}</span>
                    {matchTypeLabels[result.matchType]}
                  </span>
                  <span>•</span>
                  <span>{result.created_at.toLocaleDateString()}</span>
                  {result.relevanceScore > 0 && (
                    <>
                      <span>•</span>
                      <span className={`font-medium ${getScoreColor(result.relevanceScore)}`}>
                        {Math.round(result.relevanceScore)}% match
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Tags */}
            {result.tags.length > 0 && (
              <div className="flex gap-1 mb-3 flex-wrap">
                {result.tags.slice(0, 5).map((tag) => (
                  <span
                    key={tag.id}
                    className="text-xs px-2 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                  >
                    #{tag.name}
                  </span>
                ))}
                {result.tags.length > 5 && (
                  <span className="text-xs text-slate-400">+{result.tags.length - 5}</span>
                )}
              </div>
            )}

            {/* Content Preview */}
            {result.contentPreview && (
              <div className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <div 
                  className={`${!isExpanded && shouldShowExpand ? 'line-clamp-3' : ''}`}
                  dangerouslySetInnerHTML={{ 
                    __html: result.highlightedContent || result.contentPreview 
                  }}
                />
                
                {shouldShowExpand && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleExpanded(result.id);
                    }}
                    className="text-blue-600 dark:text-blue-400 hover:underline text-xs mt-1 font-medium"
                  >
                    {isExpanded ? 'Show less' : 'Show more'}
                  </button>
                )}
              </div>
            )}

            {/* Matched Terms */}
            {result.matchedTerms.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Matched terms: {result.matchedTerms.map((term, index) => (
                    <span key={term}>
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {term}
                      </span>
                      {index < result.matchedTerms.length - 1 && ', '}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Hover indicator */}
            <div className="opacity-0 group-hover:opacity-100 transition-opacity mt-2">
              <div className="text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1">
                <span>Click to open</span>
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}