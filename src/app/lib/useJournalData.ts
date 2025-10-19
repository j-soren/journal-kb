'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Entry, Tag } from '@/app/types';

const STORAGE_KEYS = {
  ENTRIES: 'journal-kb-entries',
  TAGS: 'journal-kb-tags',
} as const;

// Generate unique IDs
let idCounter = Date.now();
const generateId = () => (++idCounter).toString();

export function useJournalData() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load data from localStorage on mount
  useEffect(() => {
    try {
      const storedEntries = localStorage.getItem(STORAGE_KEYS.ENTRIES);
      const storedTags = localStorage.getItem(STORAGE_KEYS.TAGS);

      if (storedEntries) {
        const parsedEntries = JSON.parse(storedEntries);
        // Convert date strings back to Date objects
        const entriesWithDates = parsedEntries.map((entry: any) => ({
          ...entry,
          created_at: new Date(entry.created_at),
          updated_at: new Date(entry.updated_at),
        }));
        setEntries(entriesWithDates);
      }

      if (storedTags) {
        setTags(JSON.parse(storedTags));
      }
    } catch (error) {
      console.error('Error loading data from localStorage:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Save entries to localStorage whenever entries change
  useEffect(() => {
    if (!isLoading && entries.length >= 0) {
      try {
        localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
      } catch (error) {
        console.error('Error saving entries to localStorage:', error);
      }
    }
  }, [entries, isLoading]);

  // Save tags to localStorage whenever tags change
  useEffect(() => {
    if (!isLoading && tags.length >= 0) {
      try {
        localStorage.setItem(STORAGE_KEYS.TAGS, JSON.stringify(tags));
      } catch (error) {
        console.error('Error saving tags to localStorage:', error);
      }
    }
  }, [tags, isLoading]);

  // Create a new entry
  const createEntry = useCallback((entryData: Omit<Entry, 'id' | 'created_at' | 'updated_at'>) => {
    const newEntry: Entry = {
      id: generateId(),
      created_at: new Date(),
      updated_at: new Date(),
      ...entryData,
    };

    setEntries(prev => [newEntry, ...prev]);
    return newEntry;
  }, []);

  // Update an existing entry
  const updateEntry = useCallback((id: string, updates: Partial<Entry>) => {
    setEntries(prev => 
      prev.map(entry => 
        entry.id === id 
          ? { ...entry, ...updates, updated_at: new Date() }
          : entry
      )
    );
  }, []);

  // Delete an entry
  const deleteEntry = useCallback((id: string) => {
    setEntries(prev => prev.filter(entry => entry.id !== id));
  }, []);

  // Get entry by ID
  const getEntryById = useCallback((id: string) => {
    return entries.find(entry => entry.id === id);
  }, [entries]);

  // Search entries
  const searchEntries = useCallback((query: string) => {
    if (!query.trim()) return entries;
    
    const lowercaseQuery = query.toLowerCase();
    return entries.filter(entry => 
      entry.title.toLowerCase().includes(lowercaseQuery) ||
      entry.content.toLowerCase().includes(lowercaseQuery) ||
      entry.tags.some(tag => tag.name.toLowerCase().includes(lowercaseQuery))
    );
  }, [entries]);

  // Tag management
  const createTag = useCallback((name: string, color?: string) => {
    const existingTag = tags.find(tag => tag.name.toLowerCase() === name.toLowerCase());
    if (existingTag) return existingTag;

    const newTag: Tag = {
      id: generateId(),
      name: name.trim(),
      color: color || `#${Math.floor(Math.random()*16777215).toString(16)}`, // Random color
      entry_count: 0,
    };

    setTags(prev => [...prev, newTag]);
    return newTag;
  }, [tags]);

  // Parse tag string and return tag objects
  const parseTagString = useCallback((tagString: string): Tag[] => {
    if (!tagString.trim()) return [];
    
    return tagString
      .split(',')
      .map(name => name.trim())
      .filter(name => name.length > 0)
      .map(name => {
        const existingTag = tags.find(tag => tag.name.toLowerCase() === name.toLowerCase());
        return existingTag || createTag(name);
      });
  }, [tags, createTag]);

  // Update tag counts based on current entries
  const updateTagCounts = useCallback(() => {
    const tagCounts = new Map<string, number>();
    
    entries.forEach(entry => {
      entry.tags.forEach(tag => {
        tagCounts.set(tag.id, (tagCounts.get(tag.id) || 0) + 1);
      });
    });

    setTags(prev => 
      prev.map(tag => ({
        ...tag,
        entry_count: tagCounts.get(tag.id) || 0
      }))
    );
  }, [entries]);

  // Update tag counts whenever entries change
  useEffect(() => {
    updateTagCounts();
  }, [updateTagCounts]);

  return {
    // Data
    entries,
    tags,
    isLoading,
    
    // Entry operations
    createEntry,
    updateEntry,
    deleteEntry,
    getEntryById,
    searchEntries,
    
    // Tag operations
    createTag,
    parseTagString,
    
    // Computed values
    entryCount: entries.length,
    tagCount: tags.length,
  };
}