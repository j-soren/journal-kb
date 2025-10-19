'use client';

import { useState, useRef, useEffect } from 'react';
import { getSearchSuggestions } from '@/app/lib/searchUtils';
import type { Entry } from '@/app/types';

interface EnhancedSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSearch: (query: string) => void;
  entries: Entry[];
  placeholder?: string;
  className?: string;
  showSuggestions?: boolean;
  showSearchOptions?: boolean;
}

export default function EnhancedSearchInput({
  value,
  onChange,
  onSearch,
  entries,
  placeholder = "Search entries...",
  className = "",
  showSuggestions = true,
  showSearchOptions = false
}: EnhancedSearchInputProps) {
  const [showSuggestionsDropdown, setShowSuggestionsDropdown] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [showOptions, setShowOptions] = useState(false);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Search options state
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWords, setWholeWords] = useState(false);

  // Generate suggestions when input changes
  useEffect(() => {
    if (showSuggestions && value.length >= 2) {
      const newSuggestions = getSearchSuggestions(entries, value, 5);
      setSuggestions(newSuggestions);
      setShowSuggestionsDropdown(newSuggestions.length > 0);
    } else {
      setSuggestions([]);
      setShowSuggestionsDropdown(false);
    }
    setActiveSuggestionIndex(-1);
  }, [value, entries, showSuggestions]);

  // Handle click outside to close suggestions
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        !inputRef.current?.contains(event.target as Node)
      ) {
        setShowSuggestionsDropdown(false);
        setShowOptions(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    
    // Trigger search on every change (debounced in parent component)
    onSearch(newValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestionsDropdown || suggestions.length === 0) {
      if (e.key === 'Enter') {
        onSearch(value);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveSuggestionIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
        break;
      
      case 'ArrowUp':
        e.preventDefault();
        setActiveSuggestionIndex(prev => 
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
        break;
      
      case 'Enter':
        e.preventDefault();
        if (activeSuggestionIndex >= 0 && suggestions[activeSuggestionIndex]) {
          const selectedSuggestion = suggestions[activeSuggestionIndex];
          onChange(selectedSuggestion);
          onSearch(selectedSuggestion);
          setShowSuggestionsDropdown(false);
        } else {
          onSearch(value);
        }
        break;
      
      case 'Escape':
        setShowSuggestionsDropdown(false);
        setActiveSuggestionIndex(-1);
        inputRef.current?.blur();
        break;
      
      case 'Tab':
        if (activeSuggestionIndex >= 0 && suggestions[activeSuggestionIndex]) {
          e.preventDefault();
          const selectedSuggestion = suggestions[activeSuggestionIndex];
          onChange(selectedSuggestion);
          setShowSuggestionsDropdown(false);
        }
        break;
    }
  };

  const selectSuggestion = (suggestion: string) => {
    onChange(suggestion);
    onSearch(suggestion);
    setShowSuggestionsDropdown(false);
    inputRef.current?.focus();
  };

  const clearSearch = () => {
    onChange('');
    onSearch('');
    inputRef.current?.focus();
  };

  return (
    <div className={`relative ${className}`}>
      <div className="relative flex items-center">
        {/* Search input */}
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              if (suggestions.length > 0) {
                setShowSuggestionsDropdown(true);
              }
            }}
            placeholder={placeholder}
            className="w-full px-4 py-2 pl-10 pr-20 border rounded-lg bg-white/70 dark:bg-slate-700/70 text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          
          {/* Search icon */}
          <svg 
            className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>

          {/* Action buttons */}
          <div className="absolute right-2 top-1.5 flex items-center gap-1">
            {value && (
              <button
                onClick={clearSearch}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded"
                title="Clear search"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
            
            {showSearchOptions && (
              <button
                onClick={() => setShowOptions(!showOptions)}
                className={`p-1 rounded transition-colors ${
                  showOptions || caseSensitive || wholeWords
                    ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                }`}
                title="Search options"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Search Options Dropdown */}
      {showOptions && showSearchOptions && (
        <div
          ref={suggestionsRef}
          className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-lg shadow-lg p-3 z-50"
        >
          <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
            Search Options
          </div>
          
          <div className="space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(e) => setCaseSensitive(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-600 dark:text-slate-300">
                Case sensitive
              </span>
            </label>
            
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={wholeWords}
                onChange={(e) => setWholeWords(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-600 dark:text-slate-300">
                Whole words only
              </span>
            </label>
          </div>
          
          <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Use quotes for exact phrases: &quot;machine learning&quot;
            </div>
          </div>
        </div>
      )}

      {/* Suggestions Dropdown */}
      {showSuggestionsDropdown && suggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-lg shadow-lg max-h-60 overflow-y-auto z-50"
        >
          <div className="p-2 border-b dark:border-slate-700">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Suggestions
            </div>
          </div>
          
          {suggestions.map((suggestion, index) => (
            <button
              key={suggestion}
              onClick={() => selectSuggestion(suggestion)}
              className={`w-full text-left px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 ${
                activeSuggestionIndex === index ? 'bg-blue-100 dark:bg-blue-900/30' : ''
              }`}
            >
              <svg className="w-4 h-4 text-slate-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span className="text-slate-700 dark:text-slate-300 truncate">
                {suggestion}
              </span>
            </button>
          ))}
          
          <div className="p-2 border-t dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center justify-between">
              <span>↑↓ Navigate • Enter Select • Esc Close</span>
              <span>{suggestions.length} suggestion{suggestions.length !== 1 ? 's' : ''}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}