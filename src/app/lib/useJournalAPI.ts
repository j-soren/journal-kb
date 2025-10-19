'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Entry, Tag } from '@/app/types';

export interface AuthUser {
  username: string;
  is_admin: boolean;
}

export function useJournalAPI() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check authentication status on mount
  useEffect(() => {
    checkAuthStatus();
  }, []);

  // Load data when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadData();
    } else {
      setEntries([]);
      setTags([]);
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  const checkAuthStatus = async () => {
    try {
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setUser(data.user);
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          setIsLoading(false);
        }
      } else {
        setIsAuthenticated(false);
        setIsLoading(false);
      }
    } catch (error) {
      console.error('Auth check error:', error);
      setIsAuthenticated(false);
      setIsLoading(false);
    }
  };

  const loadData = async () => {
    try {
      setIsLoading(true);
      
      // Load entries and tags in parallel
      const [entriesResponse, tagsResponse] = await Promise.all([
        fetch('/api/entries'),
        fetch('/api/tags')
      ]);

      if (entriesResponse.ok) {
        const entriesData = await entriesResponse.json();
        if (entriesData.success) {
          // Convert date strings to Date objects
          const entriesWithDates = entriesData.entries.map((entry: any) => ({
            ...entry,
            created_at: new Date(entry.created_at),
            updated_at: new Date(entry.updated_at),
          }));
          setEntries(entriesWithDates);
        }
      }

      if (tagsResponse.ok) {
        const tagsData = await tagsResponse.json();
        if (tagsData.success) {
          setTags(tagsData.tags);
        }
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Authentication functions
  const login = async (username: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();
      
      if (data.success) {
        setUser(data.user);
        setIsAuthenticated(true);
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Login failed' };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Network error occurred' };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      setEntries([]);
      setTags([]);
    }
  };

  // Entry operations
  const createEntry = useCallback(async (entryData: { title: string; content: string; tags: string[] }): Promise<Entry | null> => {
    try {
      const response = await fetch('/api/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entryData),
      });

      const data = await response.json();
      if (data.success && data.entry) {
        const newEntry = {
          ...data.entry,
          created_at: new Date(data.entry.created_at),
          updated_at: new Date(data.entry.updated_at),
        };
        
        // Update local state
        setEntries(prev => [newEntry, ...prev.filter(e => e.id !== newEntry.id)]);
        
        // Refresh tags to get updated counts
        loadTags();
        
        return newEntry;
      }
      return null;
    } catch (error) {
      console.error('Error creating entry:', error);
      return null;
    }
  }, []);

  const updateEntry = useCallback(async (id: string, updates: { title: string; content: string; tags: string[] }): Promise<Entry | null> => {
    try {
      const response = await fetch(`/api/entries/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      const data = await response.json();
      if (data.success && data.entry) {
        const updatedEntry = {
          ...data.entry,
          created_at: new Date(data.entry.created_at),
          updated_at: new Date(data.entry.updated_at),
        };
        
        // Update local state
        setEntries(prev => 
          prev.map(entry => entry.id === id ? updatedEntry : entry)
        );
        
        // Refresh tags to get updated counts
        loadTags();
        
        return updatedEntry;
      }
      return null;
    } catch (error) {
      console.error('Error updating entry:', error);
      return null;
    }
  }, []);

  const deleteEntry = useCallback(async (id: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/entries/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        // Update local state
        setEntries(prev => prev.filter(entry => entry.id !== id));
        
        // Refresh tags to get updated counts
        loadTags();
        
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error deleting entry:', error);
      return false;
    }
  }, []);

  const searchEntries = useCallback(async (query: string): Promise<Entry[]> => {
    try {
      const response = await fetch(`/api/entries?q=${encodeURIComponent(query)}`);
      const data = await response.json();
      
      if (data.success) {
        return data.entries.map((entry: any) => ({
          ...entry,
          created_at: new Date(entry.created_at),
          updated_at: new Date(entry.updated_at),
        }));
      }
      return [];
    } catch (error) {
      console.error('Error searching entries:', error);
      return [];
    }
  }, []);

  const loadTags = async () => {
    try {
      const response = await fetch('/api/tags');
      const data = await response.json();
      if (data.success) {
        setTags(data.tags);
      }
    } catch (error) {
      console.error('Error loading tags:', error);
    }
  };

  return {
    // Auth data
    user,
    isAuthenticated,
    
    // Data
    entries,
    tags,
    isLoading,
    
    // Auth operations
    login,
    logout,
    
    // Entry operations
    createEntry,
    updateEntry,
    deleteEntry,
    searchEntries,
    
    // Utility
    refresh: loadData,
    
    // Computed values
    entryCount: entries.length,
    tagCount: tags.length,
  };
}