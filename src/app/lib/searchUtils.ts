import type { Entry } from '@/app/types';

export interface SearchResult extends Entry {
  relevanceScore: number;
  highlightedTitle: string;
  highlightedContent: string;
  contentPreview: string;
  matchType: 'title' | 'content' | 'tag' | 'multiple';
  matchedTerms: string[];
}

export interface SearchOptions {
  highlightClassName?: string;
  previewLength?: number;
  contextWords?: number;
  caseSensitive?: boolean;
  wholeWords?: boolean;
}

const defaultOptions: Required<SearchOptions> = {
  highlightClassName: 'bg-yellow-200 dark:bg-yellow-700 px-1 rounded',
  previewLength: 200,
  contextWords: 15,
  caseSensitive: false,
  wholeWords: false,
};

/**
 * Escape HTML entities in text
 */
function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Strip HTML tags from content
 */
function stripHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body.textContent || '';
}

/**
 * Tokenize search query into terms
 */
function tokenizeQuery(query: string): string[] {
  // Handle quoted phrases and individual words
  const quotedPhrases = query.match(/"([^"]+)"/g) || [];
  const remainingQuery = query.replace(/"[^"]+"/g, '').trim();
  const words = remainingQuery.split(/\s+/).filter(word => word.length > 0);
  
  const phrases = quotedPhrases.map(phrase => phrase.slice(1, -1));
  return [...phrases, ...words];
}

/**
 * Create regex pattern from search terms
 */
function createSearchPattern(terms: string[], options: Required<SearchOptions>): RegExp {
  const escapedTerms = terms.map(term => 
    term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );
  
  const pattern = escapedTerms.join('|');
  const flags = options.caseSensitive ? 'g' : 'gi';
  const wordBoundary = options.wholeWords ? '\\b' : '';
  
  return new RegExp(`${wordBoundary}(${pattern})${wordBoundary}`, flags);
}

/**
 * Highlight matched terms in text
 */
function highlightMatches(
  text: string, 
  terms: string[], 
  className: string,
  options: Required<SearchOptions>
): string {
  if (!terms.length || !text) return escapeHtml(text);
  
  const pattern = createSearchPattern(terms, options);
  const escapedText = escapeHtml(text);
  
  return escapedText.replace(pattern, `<mark class="${className}">$1</mark>`);
}

/**
 * Generate content preview with highlighted context
 */
function generatePreview(
  content: string,
  terms: string[],
  options: Required<SearchOptions>
): { preview: string; highlighted: string } {
  const plainContent = stripHtml(content);
  
  if (!terms.length) {
    const preview = plainContent.slice(0, options.previewLength);
    return {
      preview: preview + (plainContent.length > options.previewLength ? '...' : ''),
      highlighted: escapeHtml(preview)
    };
  }

  const pattern = createSearchPattern(terms, options);
  const matches = Array.from(plainContent.matchAll(pattern));
  
  if (matches.length === 0) {
    const preview = plainContent.slice(0, options.previewLength);
    return {
      preview: preview + (plainContent.length > options.previewLength ? '...' : ''),
      highlighted: escapeHtml(preview)
    };
  }

  // Find the best match position (first match or most central)
  const firstMatch = matches[0];
  const matchStart = firstMatch.index || 0;
  
  // Calculate context window
  const words = plainContent.split(/\s+/);
  const matchWordIndex = plainContent.slice(0, matchStart).split(/\s+/).length - 1;
  
  const startWordIndex = Math.max(0, matchWordIndex - options.contextWords);
  const endWordIndex = Math.min(words.length, matchWordIndex + options.contextWords);
  
  const contextWords = words.slice(startWordIndex, endWordIndex);
  const preview = contextWords.join(' ');
  
  const prefix = startWordIndex > 0 ? '...' : '';
  const suffix = endWordIndex < words.length ? '...' : '';
  
  const fullPreview = prefix + preview + suffix;
  const highlighted = highlightMatches(preview, terms, options.highlightClassName, options);
  
  return {
    preview: fullPreview,
    highlighted: prefix + highlighted + suffix
  };
}

/**
 * Calculate relevance score for search results
 */
function calculateRelevanceScore(
  entry: Entry,
  terms: string[],
  _options: Required<SearchOptions>
): { score: number; matchType: SearchResult['matchType']; matchedTerms: string[] } {
  let score = 0;
  let matchType: SearchResult['matchType'] = 'content';
  const matchedTerms: string[] = [];
  const matchTypes: SearchResult['matchType'][] = [];

  const title = entry.title?.toLowerCase() || '';
  const content = stripHtml(entry.content || '').toLowerCase();
  const tags = entry.tags.map(tag => tag.name.toLowerCase());

  for (const term of terms) {
    const lowerTerm = term.toLowerCase();
    let termScore = 0;
    let termMatched = false;

    // Title matches (highest weight)
    if (title.includes(lowerTerm)) {
      if (title === lowerTerm) {
        termScore += 100; // Exact title match
      } else if (title.startsWith(lowerTerm)) {
        termScore += 50; // Title starts with term
      } else {
        termScore += 25; // Title contains term
      }
      matchTypes.push('title');
      termMatched = true;
    }

    // Tag matches (high weight)
    const exactTagMatch = tags.find(tag => tag === lowerTerm);
    if (exactTagMatch) {
      termScore += 75; // Exact tag match
      matchTypes.push('tag');
      termMatched = true;
    } else {
      const partialTagMatch = tags.find(tag => tag.includes(lowerTerm));
      if (partialTagMatch) {
        termScore += 35; // Partial tag match
        matchTypes.push('tag');
        termMatched = true;
      }
    }

    // Content matches (lower weight, but frequency matters)
    const contentMatches = content.match(new RegExp(lowerTerm, 'gi'));
    if (contentMatches) {
      termScore += Math.min(contentMatches.length * 5, 30); // Max 30 points for content
      matchTypes.push('content');
      termMatched = true;
    }

    if (termMatched) {
      matchedTerms.push(term);
      score += termScore;
    }
  }

  // Determine primary match type
  if (matchTypes.includes('title') && matchTypes.includes('tag')) {
    matchType = 'multiple';
  } else if (matchTypes.includes('title')) {
    matchType = 'title';
  } else if (matchTypes.includes('tag')) {
    matchType = 'tag';
  } else {
    matchType = 'content';
  }

  // Bonus for multiple term matches
  if (matchedTerms.length > 1) {
    score *= 1.2;
  }

  // Recency bonus (newer entries get slight boost)
  const daysSinceCreation = (Date.now() - new Date(entry.created_at).getTime()) / (1000 * 60 * 60 * 24);
  const recencyBonus = Math.max(0, (30 - daysSinceCreation) / 30) * 5; // Max 5 point bonus for entries < 30 days
  score += recencyBonus;

  return { score, matchType, matchedTerms };
}

/**
 * Enhanced search function with highlighting and ranking
 */
export function enhancedSearch(
  entries: Entry[],
  query: string,
  options: SearchOptions = {}
): SearchResult[] {
  const opts = { ...defaultOptions, ...options };
  
  if (!query.trim()) {
    return [];
  }

  const terms = tokenizeQuery(query.trim());
  if (terms.length === 0) {
    return [];
  }

  const results: SearchResult[] = [];

  for (const entry of entries) {
    const { score, matchType, matchedTerms } = calculateRelevanceScore(entry, terms, opts);
    
    if (score > 0) {
      const { preview, highlighted } = generatePreview(entry.content || '', terms, opts);
      
      const result: SearchResult = {
        ...entry,
        relevanceScore: score,
        highlightedTitle: highlightMatches(entry.title || 'Untitled', terms, opts.highlightClassName, opts),
        highlightedContent: highlighted,
        contentPreview: preview,
        matchType,
        matchedTerms
      };
      
      results.push(result);
    }
  }

  // Sort by relevance score (descending)
  return results.sort((a, b) => b.relevanceScore - a.relevanceScore);
}

/**
 * Get search suggestions based on existing content
 */
export function getSearchSuggestions(
  entries: Entry[],
  query: string,
  maxSuggestions: number = 5
): string[] {
  if (!query.trim() || query.length < 2) {
    return [];
  }

  const lowerQuery = query.toLowerCase();
  const suggestions = new Set<string>();

  // Collect potential suggestions from titles and tags
  for (const entry of entries) {
    // From titles
    const title = entry.title?.toLowerCase() || '';
    if (title.includes(lowerQuery) && title !== lowerQuery) {
      suggestions.add(entry.title || '');
    }

    // From tags
    for (const tag of entry.tags) {
      const tagName = tag.name.toLowerCase();
      if (tagName.includes(lowerQuery) && tagName !== lowerQuery) {
        suggestions.add(tag.name);
      }
    }

    // From content (extract relevant phrases)
    const content = stripHtml(entry.content || '').toLowerCase();
    const sentences = content.split(/[.!?]+/);
    
    for (const sentence of sentences) {
      if (sentence.includes(lowerQuery)) {
        const words = sentence.trim().split(/\s+/);
        const queryIndex = words.findIndex(word => word.includes(lowerQuery));
        
        if (queryIndex !== -1) {
          // Extract phrase around the query
          const start = Math.max(0, queryIndex - 2);
          const end = Math.min(words.length, queryIndex + 3);
          const phrase = words.slice(start, end).join(' ');
          
          if (phrase.length > query.length && phrase.length < 50) {
            suggestions.add(phrase);
          }
        }
      }
    }

    if (suggestions.size >= maxSuggestions * 2) break;
  }

  return Array.from(suggestions)
    .slice(0, maxSuggestions)
    .sort((a, b) => a.length - b.length); // Prefer shorter suggestions
}

/**
 * Search within date range
 */
export function searchByDateRange(
  entries: Entry[],
  startDate: Date,
  endDate: Date
): Entry[] {
  return entries.filter(entry => {
    const entryDate = new Date(entry.created_at);
    return entryDate >= startDate && entryDate <= endDate;
  });
}

/**
 * Search by tags
 */
export function searchByTags(
  entries: Entry[],
  tagNames: string[],
  matchAll: boolean = false
): Entry[] {
  if (tagNames.length === 0) return entries;

  const lowerTagNames = tagNames.map(name => name.toLowerCase());

  return entries.filter(entry => {
    const entryTagNames = entry.tags.map(tag => tag.name.toLowerCase());
    
    if (matchAll) {
      return lowerTagNames.every(tagName => entryTagNames.includes(tagName));
    } else {
      return lowerTagNames.some(tagName => entryTagNames.includes(tagName));
    }
  });
}