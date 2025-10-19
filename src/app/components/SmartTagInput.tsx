'use client';

import { useState, useRef, useEffect } from 'react';
import type { Tag } from '@/app/types';
import { generateTagSuggestions, findSimilarTags } from '@/app/lib/tagSuggestions';

interface SmartTagInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  existingTags: Tag[];
  contentForSuggestions?: string;
  titleForSuggestions?: string;
  currentTags?: string[];
}

export default function SmartTagInput({
  value,
  onChange,
  placeholder = "Add tags (comma separated)...",
  className = "",
  existingTags,
  contentForSuggestions = "",
  titleForSuggestions = "",
  currentTags = []
}: SmartTagInputProps) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [similarTags, setSimilarTags] = useState<Tag[]>([]);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Parse current tags from input
  const currentTagList = value.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
  const lastTag = currentTagList[currentTagList.length - 1] || '';

  // Generate content-based suggestions when content changes
  useEffect(() => {
    if (contentForSuggestions || titleForSuggestions) {
      const contentSuggestions = generateTagSuggestions(
        contentForSuggestions,
        titleForSuggestions,
        existingTags,
        [...currentTags, ...currentTagList]
      );
      setSuggestions(contentSuggestions);
    }
  }, [contentForSuggestions, titleForSuggestions, existingTags, currentTags, value, currentTagList]);

  // Find similar tags based on current typing
  useEffect(() => {
    if (lastTag && lastTag.length >= 2) {
      const similar = findSimilarTags(lastTag, existingTags);
      setSimilarTags(similar);
    } else {
      setSimilarTags([]);
    }
  }, [lastTag, existingTags]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    setShowSuggestions(true);
    setActiveSuggestionIndex(-1);
  };

  const handleInputFocus = () => {
    setShowSuggestions(true);
  };

  const handleInputBlur = () => {
    // Delay hiding suggestions to allow clicking on them
    setTimeout(() => {
      setShowSuggestions(false);
      setActiveSuggestionIndex(-1);
    }, 200);
  };

  const addTag = (tagName: string) => {
    const currentTags = value.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
    
    // Remove the last incomplete tag and add the selected one
    if (lastTag) {
      currentTags.pop();
    }
    
    // Add new tag if not already present
    if (!currentTags.includes(tagName)) {
      currentTags.push(tagName);
    }
    
    const newValue = currentTags.join(', ');
    onChange(newValue + (newValue ? ', ' : ''));
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const allSuggestions = [...similarTags.map(t => t.name), ...suggestions];
    
    if (allSuggestions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveSuggestionIndex(prev => 
          prev < allSuggestions.length - 1 ? prev + 1 : 0
        );
        break;
      
      case 'ArrowUp':
        e.preventDefault();
        setActiveSuggestionIndex(prev => 
          prev > 0 ? prev - 1 : allSuggestions.length - 1
        );
        break;
      
      case 'Enter':
      case 'Tab':
        e.preventDefault();
        if (activeSuggestionIndex >= 0 && allSuggestions[activeSuggestionIndex]) {
          addTag(allSuggestions[activeSuggestionIndex]);
        }
        break;
      
      case 'Escape':
        setShowSuggestions(false);
        setActiveSuggestionIndex(-1);
        break;
    }
  };

  const allSuggestions = [...similarTags.map(t => t.name), ...suggestions];
  const shouldShowSuggestions = showSuggestions && allSuggestions.length > 0;

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={handleInputChange}
        onFocus={handleInputFocus}
        onBlur={handleInputBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={`w-full px-3 py-2 text-sm border rounded-lg bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 ${className}`}
      />
      
      {shouldShowSuggestions && (
        <div 
          ref={suggestionsRef}
          className="absolute z-50 w-full mt-1 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-lg shadow-lg max-h-60 overflow-y-auto"
        >
          {/* Similar existing tags */}
          {similarTags.length > 0 && (
            <div className="p-2 border-b dark:border-slate-700">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Similar Tags
              </div>
              {similarTags.map((tag, index) => (
                <button
                  key={`similar-${tag.id}`}
                  onClick={() => addTag(tag.name)}
                  className={`w-full text-left px-2 py-1 text-sm rounded hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-between ${
                    activeSuggestionIndex === index ? 'bg-blue-100 dark:bg-blue-900/30' : ''
                  }`}
                >
                  <span className="text-slate-700 dark:text-slate-300">#{tag.name}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {tag.entry_count} {tag.entry_count === 1 ? 'entry' : 'entries'}
                  </span>
                </button>
              ))}
            </div>
          )}
          
          {/* Content-based suggestions */}
          {suggestions.length > 0 && (
            <div className="p-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Suggested Tags
              </div>
              {suggestions.map((suggestion, index) => {
                const adjustedIndex = index + similarTags.length;
                return (
                  <button
                    key={`suggestion-${suggestion}`}
                    onClick={() => addTag(suggestion)}
                    className={`w-full text-left px-2 py-1 text-sm rounded hover:bg-slate-100 dark:hover:bg-slate-700 ${
                      activeSuggestionIndex === adjustedIndex ? 'bg-blue-100 dark:bg-blue-900/30' : ''
                    }`}
                  >
                    <span className="text-blue-600 dark:text-blue-400">#{suggestion}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">(new)</span>
                  </button>
                );
              })}
            </div>
          )}
          
          {/* Help text */}
          <div className="p-2 border-t dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-4">
              <span>↑↓ Navigate</span>
              <span>Enter/Tab Select</span>
              <span>Esc Close</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}