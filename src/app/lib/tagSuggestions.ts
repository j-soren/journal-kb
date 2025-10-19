import type { Tag } from '@/app/types';

/**
 * Extract keywords from text content
 */
export function extractKeywords(text: string, minLength: number = 3): string[] {
  if (!text) return [];

  // Remove HTML tags and normalize text
  const cleanText = text
    .replace(/<[^>]*>/g, ' ')
    .replace(/[^\w\s]/g, ' ')
    .toLowerCase()
    .trim();

  // Common stop words to exclude
  const stopWords = new Set([
    'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
    'from', 'up', 'about', 'into', 'through', 'during', 'before', 'after', 'above',
    'below', 'between', 'among', 'around', 'since', 'without', 'within', 'this',
    'that', 'these', 'those', 'they', 'them', 'their', 'there', 'then', 'than',
    'when', 'where', 'why', 'how', 'what', 'who', 'which', 'will', 'would', 'could',
    'should', 'may', 'might', 'must', 'can', 'have', 'has', 'had', 'been', 'being',
    'was', 'were', 'are', 'is', 'am', 'be', 'do', 'does', 'did', 'done', 'get',
    'got', 'go', 'goes', 'went', 'gone', 'come', 'came', 'make', 'made', 'take',
    'took', 'taken', 'see', 'saw', 'seen', 'know', 'knew', 'known', 'think', 'thought',
    'say', 'said', 'tell', 'told', 'use', 'used', 'work', 'worked', 'way', 'ways',
    'time', 'times', 'year', 'years', 'day', 'days', 'just', 'like', 'now', 'also',
    'well', 'back', 'only', 'still', 'even', 'good', 'great', 'much', 'more', 'most',
    'very', 'really', 'quite', 'rather', 'pretty', 'too', 'so', 'such', 'all', 'any',
    'some', 'many', 'few', 'little', 'big', 'small', 'long', 'short', 'high', 'low',
    'new', 'old', 'first', 'last', 'next', 'other', 'another', 'same', 'different',
    'each', 'every', 'both', 'either', 'neither', 'here', 'there', 'everywhere',
    'somewhere', 'nowhere', 'anywhere', 'today', 'yesterday', 'tomorrow', 'always',
    'never', 'sometimes', 'often', 'usually', 'maybe', 'perhaps', 'probably'
  ]);

  // Extract words and filter
  const words = cleanText
    .split(/\s+/)
    .filter(word => 
      word.length >= minLength && 
      !stopWords.has(word) &&
      isNaN(Number(word)) // Exclude pure numbers
    );

  // Count word frequency
  const wordCounts = new Map<string, number>();
  words.forEach(word => {
    wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
  });

  // Return most frequent words
  return Array.from(wordCounts.entries())
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10)
    .map(([word]) => word);
}

/**
 * Extract technical terms and proper nouns
 */
export function extractTechnicalTerms(text: string): string[] {
  if (!text) return [];

  const technicalPatterns = [
    // Programming languages and frameworks
    /\b(javascript|typescript|python|java|react|angular|vue|node|express|django|flask|laravel|rails|spring|docker|kubernetes|aws|azure|gcp|git|github|gitlab|sql|mongodb|redis|postgresql|mysql)\b/gi,
    
    // Technical concepts
    /\b(api|rest|graphql|microservices|database|frontend|backend|fullstack|devops|ci\/cd|testing|deployment|architecture|scalability|performance|security|authentication|authorization)\b/gi,
    
    // Capitalized words (potential proper nouns)
    /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g,
    
    // Acronyms
    /\b[A-Z]{2,}\b/g,
    
    // Hashtags and mentions
    /[#@]\w+/g
  ];

  const terms = new Set<string>();
  
  technicalPatterns.forEach(pattern => {
    const matches = text.match(pattern);
    if (matches) {
      matches.forEach(match => {
        const cleaned = match.replace(/[#@]/g, '').toLowerCase();
        if (cleaned.length >= 2) {
          terms.add(cleaned);
        }
      });
    }
  });

  return Array.from(terms);
}

/**
 * Generate tag suggestions based on content and existing tags
 */
export function generateTagSuggestions(
  content: string,
  title: string = '',
  existingTags: Tag[] = [],
  currentEntryTags: string[] = []
): string[] {
  const allText = `${title} ${content}`;
  
  // Extract different types of keywords
  const keywords = extractKeywords(allText);
  const technicalTerms = extractTechnicalTerms(allText);
  
  // Get existing tag names for matching
  const existingTagNames = existingTags.map(tag => tag.name.toLowerCase());
  const currentTagNames = currentEntryTags.map(tag => tag.toLowerCase());
  
  // Combine and prioritize suggestions
  const suggestions = new Set<string>();
  
  // Add exact matches with existing tags (highest priority)
  [...keywords, ...technicalTerms].forEach(term => {
    const matchingTag = existingTagNames.find(tagName => 
      tagName.includes(term) || term.includes(tagName)
    );
    if (matchingTag && !currentTagNames.includes(matchingTag)) {
      suggestions.add(matchingTag);
    }
  });
  
  // Add new suggestions from keywords
  keywords.slice(0, 5).forEach(keyword => {
    if (!currentTagNames.includes(keyword) && !existingTagNames.includes(keyword)) {
      suggestions.add(keyword);
    }
  });
  
  // Add new suggestions from technical terms
  technicalTerms.slice(0, 3).forEach(term => {
    if (!currentTagNames.includes(term) && !existingTagNames.includes(term)) {
      suggestions.add(term);
    }
  });

  return Array.from(suggestions).slice(0, 8);
}

/**
 * Find similar tags based on text similarity
 */
export function findSimilarTags(input: string, existingTags: Tag[]): Tag[] {
  if (!input || input.length < 2) return [];
  
  const inputLower = input.toLowerCase();
  
  return existingTags
    .filter(tag => {
      const tagName = tag.name.toLowerCase();
      return tagName.includes(inputLower) || 
             inputLower.includes(tagName) ||
             levenshteinDistance(inputLower, tagName) <= 2;
    })
    .sort((a, b) => {
      const aName = a.name.toLowerCase();
      const bName = b.name.toLowerCase();
      
      // Exact match first
      if (aName === inputLower) return -1;
      if (bName === inputLower) return 1;
      
      // Starts with input
      if (aName.startsWith(inputLower) && !bName.startsWith(inputLower)) return -1;
      if (bName.startsWith(inputLower) && !aName.startsWith(inputLower)) return 1;
      
      // Contains input
      if (aName.includes(inputLower) && !bName.includes(inputLower)) return -1;
      if (bName.includes(inputLower) && !aName.includes(inputLower)) return 1;
      
      // By usage frequency
      return (b.entry_count || 0) - (a.entry_count || 0);
    })
    .slice(0, 5);
}

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(str1: string, str2: string): number {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));

  for (let i = 0; i <= str1.length; i += 1) {
    matrix[0][i] = i;
  }

  for (let j = 0; j <= str2.length; j += 1) {
    matrix[j][0] = j;
  }

  for (let j = 1; j <= str2.length; j += 1) {
    for (let i = 1; i <= str1.length; i += 1) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1, // deletion
        matrix[j - 1][i] + 1, // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }

  return matrix[str2.length][str1.length];
}