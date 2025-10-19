'use client';

import { useState, useRef, useCallback, useMemo } from 'react';
import type { Entry, Tag } from '@/app/types';
import { useJournalAPI } from '@/app/lib/useJournalAPI';
import LoginForm from '@/app/components/LoginForm';
import RichTextEditor, { type RichTextEditorRef } from '@/app/components/editor/RichTextEditor';
import ExportDropdown from '@/app/components/ExportDropdown';
import SmartTagInput from '@/app/components/SmartTagInput';
import TemplatePicker from '@/app/components/TemplatePicker';
import type { EntryTemplate } from '@/app/lib/entryTemplates';
import { generateFromTemplate } from '@/app/lib/entryTemplates';
import EnhancedSearchInput from '@/app/components/EnhancedSearchInput';
import SearchResults from '@/app/components/SearchResults';
import { enhancedSearch, type SearchResult } from '@/app/lib/searchUtils';
import GraphExplorer from '@/app/components/GraphExplorer';
import AnalyticsDashboard from '@/app/components/AnalyticsDashboard';
import PWABanner from '@/app/components/PWABanner';

export default function Journal() {
  const {
    user,
    isAuthenticated,
    entries,
    tags,
    isLoading,
    login,
    logout,
    createEntry,
    updateEntry,
    deleteEntry,
  } = useJournalAPI();

  const [currentEntry, setCurrentEntry] = useState<Entry | null>(null);
  const [isWriting, setIsWriting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
  const [tagInputValue, setTagInputValue] = useState('');
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [currentView, setCurrentView] = useState<'entries' | 'graph' | 'analytics'>('entries');
  
  // Form refs for controlled inputs
  const titleRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<RichTextEditorRef>(null);
  const tagsRef = useRef<HTMLInputElement>(null);

  // Get filtered entries based on search and tags  
  const getFilteredEntries = () => {
    let filteredEntries = entries;
    
    if (selectedTags.length > 0) {
      filteredEntries = filteredEntries.filter(entry => 
        selectedTags.every(selectedTag => 
          entry.tags.some(entryTag => entryTag.id === selectedTag.id)
        )
      );
    }
    
    return filteredEntries;
  };
  
  // Enhanced search with debouncing
  const handleEnhancedSearch = useCallback((query: string) => {
    setSearchQuery(query);
    
    if (query.trim()) {
      setIsSearching(true);
      setShowSearchResults(true);
      
      // Debounce search to avoid excessive API calls
      const timeoutId = setTimeout(() => {
        const results = enhancedSearch(entries, query);
        setSearchResults(results);
        setIsSearching(false);
      }, 300);
      
      return () => clearTimeout(timeoutId);
    } else {
      setSearchResults([]);
      setShowSearchResults(false);
      setIsSearching(false);
    }
  }, [entries]);
  
  // Handle search result selection
  const handleSearchResultSelect = (result: SearchResult) => {
    setCurrentEntry(result);
    setIsWriting(false);
    setIsEditing(false);
    setShowSearchResults(false);
  };
  
  const displayedEntries = useMemo(() => {
    if (showSearchResults && searchQuery) {
      return searchResults;
    }
    return getFilteredEntries();
  }, [showSearchResults, searchQuery, searchResults, selectedTags, entries, getFilteredEntries]);

  const handleNewEntry = () => {
    setCurrentEntry(null);
    setIsWriting(true);
    setIsEditing(false);
    setTagInputValue('');
    // Clear form
    setTimeout(() => {
      if (titleRef.current) titleRef.current.value = '';
      if (editorRef.current) editorRef.current.setContent('');
      if (tagsRef.current) tagsRef.current.value = '';
    }, 0);
  };

  const handleEditEntry = (entry: Entry) => {
    setCurrentEntry(entry);
    setIsWriting(true);
    setIsEditing(true);
    setTagInputValue(entry.tags.map(t => t.name).join(', '));
    // Populate form
    setTimeout(() => {
      if (titleRef.current) titleRef.current.value = entry.title;
      if (editorRef.current) editorRef.current.setContent(entry.content);
      if (tagsRef.current) tagsRef.current.value = entry.tags.map(t => t.name).join(', ');
    }, 0);
  };

  const handleSave = async () => {
    const title = titleRef.current?.value.trim() || '';
    const content = editorRef.current?.getContent() || '';
    const tagString = tagInputValue.trim();
    
    if (!title && !content) {
      alert('Please enter a title or content for your entry.');
      return;
    }

    const tagNames = tagString ? tagString.split(',').map(t => t.trim()).filter(t => t.length > 0) : [];
    const entryData = {
      title: title || 'Untitled',
      content,
      tags: tagNames,
    };

    let result;
    if (isEditing && currentEntry) {
      // Update existing entry
      result = await updateEntry(currentEntry.id, entryData);
    } else {
      // Create new entry
      result = await createEntry(entryData);
    }

    if (result) {
      setCurrentEntry(result);
      setIsWriting(false);
      setIsEditing(false);
    } else {
      alert('Failed to save entry. Please try again.');
    }
  };

  const handleCancel = () => {
    setIsWriting(false);
    setIsEditing(false);
    if (!isEditing) {
      setCurrentEntry(null);
    }
  };

  const handleDeleteEntry = async (entry: Entry) => {
    if (confirm(`Are you sure you want to delete "${entry.title || 'Untitled'}"?`)) {
      const success = await deleteEntry(entry.id);
      if (success && currentEntry?.id === entry.id) {
        setCurrentEntry(null);
        setIsWriting(false);
      }
    }
  };

  const handleTagClick = (tag: Tag) => {
    setSelectedTags(prev => {
      const isSelected = prev.some(t => t.id === tag.id);
      if (isSelected) {
        return prev.filter(t => t.id !== tag.id);
      } else {
        return [...prev, tag];
      }
    });
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedTags([]);
  };

  const handleEntryLinkClick = (entryId: string, entryTitle: string) => {
    const linkedEntry = entries.find(e => e.id === entryId);
    if (linkedEntry) {
      setCurrentEntry(linkedEntry);
      setIsWriting(false);
      setIsEditing(false);
    }
  };

  const handleTemplateSelect = (template: EntryTemplate, customVariables?: Record<string, string>) => {
    const generated = generateFromTemplate(template, customVariables);
    
    setCurrentEntry(null);
    setIsWriting(true);
    setIsEditing(false);
    setTagInputValue(generated.tags.join(', '));
    
    // Populate form with template content
    setTimeout(() => {
      if (titleRef.current) titleRef.current.value = generated.title;
      if (editorRef.current) editorRef.current.setContent(generated.content);
    }, 0);
  };

  // Show login form if not authenticated
  if (!isAuthenticated) {
    return <LoginForm onLogin={login} isLoading={isLoading} />;
  }
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-300">Loading your journal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800">
      {/* Header */}
      <header className="relative border-b bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm overflow-visible z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 overflow-visible">
          <div className="flex items-center justify-between overflow-visible">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                📖 Journal KB
              </h1>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                Your personal knowledge base • {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>
            
            <div className="flex items-center gap-4 overflow-visible">
              {/* Enhanced Search */}
              <EnhancedSearchInput
                value={searchQuery}
                onChange={(query) => setSearchQuery(query)}
                onSearch={handleEnhancedSearch}
                entries={entries}
                className="w-80"
                showSuggestions={true}
                showSearchOptions={true}
              />
              
              {/* User Info and Actions */}
              <div className="flex items-center gap-3">
                <div className="flex items-center">
                  <button
                    onClick={handleNewEntry}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    New Entry
                  </button>
                  <button
                    onClick={() => setShowTemplatePicker(true)}
                    className="ml-2 px-3 py-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors flex items-center gap-2"
                    title="Use Template"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Template
                  </button>
                </div>
                
                {/* View Toggle Buttons */}
                <div className="flex items-center gap-1 p-1 bg-white/50 dark:bg-slate-700/50 rounded-lg">
                  <button
                    onClick={() => setCurrentView('graph')}
                    className={`px-3 py-2 rounded-md text-xs font-medium transition-colors flex items-center gap-1 ${
                      currentView === 'graph'
                        ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                    title="Knowledge Graph"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14-7l2 2-2 2m2-2H9m8 14l2-2-2-2m2 2H9" />
                    </svg>
                    Graph
                  </button>
                  <button
                    onClick={() => setCurrentView('analytics')}
                    className={`px-3 py-2 rounded-md text-xs font-medium transition-colors flex items-center gap-1 ${
                      currentView === 'analytics'
                        ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                    title="Analytics"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    Analytics
                  </button>
                </div>
                
                {/* Export All Entries */}
                {entries.length > 0 && (
                  <ExportDropdown entries={entries} />
                )}
                
                <div className="flex items-center gap-2 px-3 py-2 bg-white/50 dark:bg-slate-700/50 rounded-lg">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm text-slate-700 dark:text-slate-300">{user?.username}</span>
                  {user?.is_admin && (
                    <span className="text-xs bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-full">
                      Admin
                    </span>
                  )}
                </div>
                
                <button
                  onClick={logout}
                  className="p-2 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  title="Logout"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-12 gap-8">
          {/* Sidebar */}
          <aside className="col-span-3">
            <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-6 border mb-6">
              {/* Active Filters */}
              {(searchQuery || selectedTags.length > 0) && (
                <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Active Filters</span>
                    <button
                      onClick={clearFilters}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Clear All
                    </button>
                  </div>
                  {searchQuery && (
                    <div className="mb-2">
                      <span className="text-xs text-blue-600 dark:text-blue-400">Search: &quot;{searchQuery}&quot;</span>
                    </div>
                  )}
                  {selectedTags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {selectedTags.map(tag => (
                        <span
                          key={tag.id}
                          className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-200 rounded-full cursor-pointer hover:bg-blue-200 dark:hover:bg-blue-700"
                          onClick={() => handleTagClick(tag)}
                        >
                          #{tag.name} ×
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
              
              {showSearchResults && searchQuery ? (
                <>  
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
                    Search Results
                  </h2>
                  <SearchResults
                    results={searchResults}
                    query={searchQuery}
                    onSelectEntry={handleSearchResultSelect}
                    isLoading={isSearching}
                  />
                </>
              ) : (
                <>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
                    Recent Entries ({displayedEntries.length})
                  </h2>
                  
                  {displayedEntries.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                      <svg className="w-12 h-12 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="text-sm">{searchQuery ? 'No matching entries' : 'No entries yet'}</p>
                      <p className="text-xs mt-1">{searchQuery ? 'Try a different search term' : 'Click "New Entry" to start writing'}</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {displayedEntries.slice(0, 10).map((entry) => (
                        <div
                          key={entry.id}
                          className={`p-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer transition-colors group ${
                            currentEntry?.id === entry.id ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800' : ''
                          }`}
                          onClick={() => setCurrentEntry(entry)}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-medium text-slate-900 dark:text-white truncate">
                                {entry.title || 'Untitled'}
                              </h3>
                              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                {entry.created_at.toLocaleDateString()}
                              </p>
                              {entry.tags.length > 0 && (
                                <div className="flex gap-1 mt-2">
                                  {entry.tags.slice(0, 2).map((tag) => (
                                    <span
                                      key={tag.id}
                                      className="text-xs px-2 py-1 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleTagClick(tag);
                                      }}
                                      title={`Filter by #${tag.name}`}
                                    >
                                      #{tag.name}
                                    </span>
                                  ))}
                                  {entry.tags.length > 2 && (
                                    <span className="text-xs px-2 py-1 text-slate-400">+{entry.tags.length - 2}</span>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditEntry(entry);
                                }}
                                className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                                title="Edit"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteEntry(entry);
                                }}
                                className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                                title="Delete"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
            
            {/* All Tags */}
            {tags.length > 0 && (
              <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-6 border">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
                  All Tags ({tags.length})
                </h2>
                <div className="flex flex-wrap gap-2">
                  {tags
                    .filter(tag => tag.entry_count > 0)
                    .sort((a, b) => (b.entry_count || 0) - (a.entry_count || 0))
                    .map((tag) => {
                      const isSelected = selectedTags.some(t => t.id === tag.id);
                      return (
                        <span
                          key={tag.id}
                          className={`text-sm px-3 py-1 rounded-full cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-blue-500 text-white'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                          }`}
                          onClick={() => handleTagClick(tag)}
                          title={`${tag.entry_count} ${tag.entry_count === 1 ? 'entry' : 'entries'}`}
                        >
                          #{tag.name} ({tag.entry_count})
                        </span>
                      );
                    })}
                </div>
              </div>
            )}
          </aside>

          {/* Main Content */}
          <section className="col-span-9">
            {/* View Navigation */}
            <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl border mb-6 p-1">
              <div className="flex">
                <button
                  onClick={() => setCurrentView('entries')}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                    currentView === 'entries'
                      ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Entries
                </button>
                <button
                  onClick={() => setCurrentView('graph')}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                    currentView === 'graph'
                      ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14-7l2 2-2 2m2-2H9m8 14l2-2-2-2m2 2H9" />
                  </svg>
                  Knowledge Graph
                </button>
                <button
                  onClick={() => setCurrentView('analytics')}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                    currentView === 'analytics'
                      ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  Analytics
                </button>
              </div>
            </div>
            {currentView === 'entries' ? (
              // Entries View
              isWriting ? (
              /* Writing/Editing View */
              <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-8 border min-h-[600px]">
                <div className="flex items-center justify-between mb-6">
                  <input
                    ref={titleRef}
                    type="text"
                    placeholder="Entry title..."
                    className="text-2xl font-bold bg-transparent border-none outline-none text-slate-900 dark:text-white placeholder-slate-400 flex-1"
                  />
                  <div className="flex gap-2">
                    <button 
                      onClick={handleCancel}
                      className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleSave}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
                    >
                      {isEditing ? 'Update' : 'Save'}
                    </button>
                  </div>
                </div>
                
                <div className="mb-4">
                  <SmartTagInput
                    value={tagInputValue}
                    onChange={setTagInputValue}
                    existingTags={tags}
                    contentForSuggestions={editorRef.current?.getContent() || ''}
                    titleForSuggestions={titleRef.current?.value || ''}
                    currentTags={currentEntry?.tags.map(t => t.name) || []}
                  />
                </div>
                
                <RichTextEditor
                  ref={editorRef}
                  placeholder="Start writing your thoughts..."
                  className="w-full"
                  entries={entries.map(e => ({ id: e.id, title: e.title }))}
                  onEntryLinkClick={handleEntryLinkClick}
                />
              </div>
            ) : currentEntry ? (
              /* Entry Reading View */
              <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-8 border min-h-[600px]">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex-1">
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-3">
                      {currentEntry.title || 'Untitled'}
                    </h1>
                    <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400 mb-4">
                      <span>Created: {currentEntry.created_at.toLocaleDateString()}</span>
                      <span>•</span>
                      <span>Updated: {currentEntry.updated_at.toLocaleDateString()}</span>
                    </div>
                    {currentEntry.tags.length > 0 && (
                      <div className="flex gap-2 mb-6">
                        {currentEntry.tags.map((tag) => (
                          <span
                            key={tag.id}
                            className="text-sm px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 cursor-pointer hover:bg-blue-200 dark:hover:bg-blue-800/50 transition-colors"
                            onClick={() => handleTagClick(tag)}
                            title={`Filter by #${tag.name}`}
                          >
                            #{tag.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <ExportDropdown entry={currentEntry} />
                    <button
                      onClick={() => handleEditEntry(currentEntry)}
                      className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteEntry(currentEntry)}
                      className="px-4 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Delete
                    </button>
                  </div>
                </div>
                
                <div className="prose prose-slate dark:prose-invert max-w-none">
                  <div 
                    className="text-slate-700 dark:text-slate-300 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: currentEntry.content || '<p class="text-slate-500 dark:text-slate-400">No content</p>' }}
                  />
                </div>
              </div>
            ) : (
              /* Welcome/Empty State */
              <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-12 border text-center">
                <svg className="w-16 h-16 mx-auto mb-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
                  Welcome to Your Knowledge Journal
                </h2>
                <p className="text-slate-600 dark:text-slate-300 mb-8 max-w-md mx-auto">
                  Start documenting your learning journey. Write like a journal, browse like a knowledge base.
                </p>
                <div className="flex gap-3 justify-center">
                  <button
                    onClick={handleNewEntry}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors inline-flex items-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Write Your First Entry
                  </button>
                  <button
                    onClick={() => setShowTemplatePicker(true)}
                    className="px-6 py-3 border border-blue-600 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg font-medium transition-colors inline-flex items-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Use a Template
                  </button>
                </div>
              </div>
            )
            ) : currentView === 'graph' ? (
              // Graph View
              <GraphExplorer
                entries={entries}
                tags={tags}
                onEntrySelect={(entry) => {
                  setCurrentEntry(entry);
                  setCurrentView('entries');
                  setIsWriting(false);
                  setIsEditing(false);
                }}
              />
            ) : (
              // Analytics View
              <AnalyticsDashboard
                entries={entries}
                tags={tags}
                onEntrySelect={(entry) => {
                  setCurrentEntry(entry);
                  setCurrentView('entries');
                  setIsWriting(false);
                  setIsEditing(false);
                }}
              />
            )}
          </section>
        </div>
      </main>
      
      {/* Template Picker Modal */}
      <TemplatePicker
        isOpen={showTemplatePicker}
        onClose={() => setShowTemplatePicker(false)}
        onSelectTemplate={handleTemplateSelect}
      />
      
      {/* PWA Banner */}
      <PWABanner />
    </div>
  );
}
