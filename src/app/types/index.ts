// Core types for the Journal Knowledge Base

export interface Entry {
  id: string;
  title: string;
  content: string; // Rich text content (JSON or Markdown)
  excerpt?: string; // Auto-generated summary for search/preview
  tags: Tag[];
  created_at: Date;
  updated_at: Date;
  user_id?: string; // For future multi-user support
}

export interface Tag {
  id: string;
  name: string;
  color?: string;
  description?: string;
  entry_count?: number;
}

export interface EntryLink {
  id: string;
  from_entry_id: string;
  to_entry_id: string;
  link_text?: string;
  created_at: Date;
}

// Search and filtering types
export interface SearchFilters {
  query?: string;
  tags?: string[];
  date_from?: Date;
  date_to?: Date;
  content_type?: 'all' | 'text' | 'code' | 'links';
}

export interface SearchResult {
  entry: Entry;
  score: number;
  highlights?: string[];
}

// Editor types
export interface EditorContent {
  type: 'doc';
  content: EditorNode[];
}

export interface EditorNode {
  type: string;
  attrs?: Record<string, any>;
  content?: EditorNode[];
  marks?: EditorMark[];
  text?: string;
}

export interface EditorMark {
  type: string;
  attrs?: Record<string, any>;
}

// UI State types
export interface ViewMode {
  type: 'journal' | 'grid' | 'list' | 'graph';
  sort_by: 'created_at' | 'updated_at' | 'title' | 'relevance';
  sort_order: 'asc' | 'desc';
}

export interface AppState {
  current_entry?: Entry;
  is_editing: boolean;
  view_mode: ViewMode;
  search_filters: SearchFilters;
  selected_tags: Tag[];
}

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
  has_next: boolean;
  has_prev: boolean;
}