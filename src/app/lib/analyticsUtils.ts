import type { Entry, Tag } from '@/app/types';

export interface WritingMetrics {
  totalEntries: number;
  totalWords: number;
  averageWordsPerEntry: number;
  currentStreak: number;
  longestStreak: number;
  entriesThisWeek: number;
  entriesThisMonth: number;
  writingDays: number;
}

export interface TagMetrics {
  totalTags: number;
  averageTagsPerEntry: number;
  mostUsedTags: Array<{ tag: Tag; count: number }>;
  tagGrowthOverTime: Array<{ date: string; count: number }>;
}

export interface TimePatterns {
  writingByHour: Array<{ hour: number; count: number }>;
  writingByDayOfWeek: Array<{ day: string; count: number }>;
  writingByMonth: Array<{ month: string; count: number }>;
}

export interface GrowthMetrics {
  entriesOverTime: Array<{ date: string; count: number; cumulative: number }>;
  wordsOverTime: Array<{ date: string; words: number; cumulative: number }>;
  tagsOverTime: Array<{ date: string; tags: number; cumulative: number }>;
}

export interface ProductivityMetrics {
  averageSessionLength: number;
  peakWritingHour: number;
  peakWritingDay: string;
  mostProductiveMonth: string;
  averageTimeBetweenEntries: number;
}

/**
 * Extract text content from HTML
 */
function extractTextFromHTML(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Count words in text
 */
function countWords(text: string): number {
  return text ? text.split(/\s+/).filter(word => word.length > 0).length : 0;
}

/**
 * Calculate writing streak
 */
function calculateStreaks(entries: Entry[]): { current: number; longest: number } {
  if (entries.length === 0) return { current: 0, longest: 0 };

  // Sort entries by date (newest first)
  const sortedEntries = [...entries].sort((a, b) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Get unique writing days
  const writingDays = new Set(
    sortedEntries.map(entry => 
      new Date(entry.created_at).toDateString()
    )
  );

  const writingDaysArray = Array.from(writingDays).sort((a, b) => 
    new Date(b).getTime() - new Date(a).getTime()
  );

  // Calculate current streak
  let currentStreak = 0;
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();

  // Check if we wrote today or yesterday
  if (writingDaysArray[0] === today || writingDaysArray[0] === yesterday) {
    for (let i = 0; i < writingDaysArray.length; i++) {
      const expectedDate = new Date(Date.now() - i * 86400000).toDateString();
      if (writingDaysArray[i] === expectedDate) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  // Calculate longest streak
  let longestStreak = 0;
  let tempStreak = 1;

  for (let i = 1; i < writingDaysArray.length; i++) {
    const prevDate = new Date(writingDaysArray[i - 1]);
    const currDate = new Date(writingDaysArray[i]);
    const daysDiff = Math.abs(prevDate.getTime() - currDate.getTime()) / (1000 * 60 * 60 * 24);

    if (daysDiff === 1) {
      tempStreak++;
    } else {
      longestStreak = Math.max(longestStreak, tempStreak);
      tempStreak = 1;
    }
  }
  longestStreak = Math.max(longestStreak, tempStreak);

  return { current: currentStreak, longest: longestStreak };
}

/**
 * Calculate writing metrics
 */
export function calculateWritingMetrics(entries: Entry[]): WritingMetrics {
  const totalEntries = entries.length;
  const totalWords = entries.reduce((sum, entry) => {
    const text = extractTextFromHTML(entry.content || '');
    return sum + countWords(text);
  }, 0);

  const averageWordsPerEntry = totalEntries > 0 ? Math.round(totalWords / totalEntries) : 0;
  
  const streaks = calculateStreaks(entries);
  
  // Entries this week/month
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now.getFullYear(), now.getMonth(), 1);

  const entriesThisWeek = entries.filter(entry => 
    new Date(entry.created_at) >= weekAgo
  ).length;

  const entriesThisMonth = entries.filter(entry => 
    new Date(entry.created_at) >= monthAgo
  ).length;

  // Unique writing days
  const writingDays = new Set(
    entries.map(entry => new Date(entry.created_at).toDateString())
  ).size;

  return {
    totalEntries,
    totalWords,
    averageWordsPerEntry,
    currentStreak: streaks.current,
    longestStreak: streaks.longest,
    entriesThisWeek,
    entriesThisMonth,
    writingDays
  };
}

/**
 * Calculate tag metrics
 */
export function calculateTagMetrics(entries: Entry[], tags: Tag[]): TagMetrics {
  const totalTags = tags.length;
  const averageTagsPerEntry = entries.length > 0 
    ? entries.reduce((sum, entry) => sum + entry.tags.length, 0) / entries.length 
    : 0;

  // Most used tags
  const tagCounts = new Map<string, number>();
  entries.forEach(entry => {
    entry.tags.forEach(tag => {
      tagCounts.set(tag.id, (tagCounts.get(tag.id) || 0) + 1);
    });
  });

  const mostUsedTags = Array.from(tagCounts.entries())
    .map(([tagId, count]) => {
      const tag = tags.find(t => t.id === tagId);
      return tag ? { tag, count } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b!.count - a!.count)
    .slice(0, 10) as Array<{ tag: Tag; count: number }>;

  // Tag growth over time (monthly)
  const tagGrowthOverTime = calculateTagGrowthOverTime(entries, tags);

  return {
    totalTags,
    averageTagsPerEntry: Math.round(averageTagsPerEntry * 10) / 10,
    mostUsedTags,
    tagGrowthOverTime
  };
}

/**
 * Calculate time patterns
 */
export function calculateTimePatterns(entries: Entry[]): TimePatterns {
  // Writing by hour
  const hourCounts = new Array(24).fill(0);
  entries.forEach(entry => {
    const hour = new Date(entry.created_at).getHours();
    hourCounts[hour]++;
  });

  const writingByHour = hourCounts.map((count, hour) => ({ hour, count }));

  // Writing by day of week
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayCounts = new Array(7).fill(0);
  entries.forEach(entry => {
    const day = new Date(entry.created_at).getDay();
    dayCounts[day]++;
  });

  const writingByDayOfWeek = dayCounts.map((count, index) => ({
    day: dayNames[index],
    count
  }));

  // Writing by month (last 12 months)
  const monthlyData = new Map<string, number>();
  const now = new Date();
  
  entries.forEach(entry => {
    const date = new Date(entry.created_at);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    monthlyData.set(monthKey, (monthlyData.get(monthKey) || 0) + 1);
  });

  const writingByMonth = [];
  for (let i = 11; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const monthName = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    
    writingByMonth.push({
      month: monthName,
      count: monthlyData.get(monthKey) || 0
    });
  }

  return {
    writingByHour,
    writingByDayOfWeek,
    writingByMonth
  };
}

/**
 * Calculate growth metrics
 */
export function calculateGrowthMetrics(entries: Entry[], tags: Tag[]): GrowthMetrics {
  // Sort entries by date
  const sortedEntries = [...entries].sort((a, b) => 
    new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  // Group by day for entries
  const dailyEntries = new Map<string, Entry[]>();
  sortedEntries.forEach(entry => {
    const dateKey = new Date(entry.created_at).toDateString();
    if (!dailyEntries.has(dateKey)) {
      dailyEntries.set(dateKey, []);
    }
    dailyEntries.get(dateKey)!.push(entry);
  });

  // Calculate cumulative metrics
  const entriesOverTime = [];
  const wordsOverTime = [];
  let cumulativeEntries = 0;
  let cumulativeWords = 0;

  Array.from(dailyEntries.entries()).forEach(([date, dayEntries]) => {
    const dayWords = dayEntries.reduce((sum, entry) => {
      const text = extractTextFromHTML(entry.content || '');
      return sum + countWords(text);
    }, 0);

    cumulativeEntries += dayEntries.length;
    cumulativeWords += dayWords;

    entriesOverTime.push({
      date,
      count: dayEntries.length,
      cumulative: cumulativeEntries
    });

    wordsOverTime.push({
      date,
      words: dayWords,
      cumulative: cumulativeWords
    });
  });

  // Tags over time (simplified - just unique tags per day)
  const tagsOverTime = entriesOverTime.map(({ date, count, cumulative }) => {
    const uniqueTags = new Set<string>();
    sortedEntries.slice(0, cumulative).forEach(entry => {
      entry.tags.forEach(tag => uniqueTags.add(tag.id));
    });

    return {
      date,
      tags: uniqueTags.size,
      cumulative: uniqueTags.size
    };
  });

  return {
    entriesOverTime,
    wordsOverTime,
    tagsOverTime
  };
}

/**
 * Calculate tag growth over time
 */
function calculateTagGrowthOverTime(entries: Entry[], tags: Tag[]): Array<{ date: string; count: number }> {
  const monthlyTagCounts = new Map<string, Set<string>>();
  
  entries.forEach(entry => {
    const date = new Date(entry.created_at);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    
    if (!monthlyTagCounts.has(monthKey)) {
      monthlyTagCounts.set(monthKey, new Set());
    }
    
    entry.tags.forEach(tag => {
      monthlyTagCounts.get(monthKey)!.add(tag.id);
    });
  });

  const now = new Date();
  const result = [];
  
  for (let i = 11; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const monthName = date.toLocaleDateString('en-US', { month: 'short' });
    
    result.push({
      date: monthName,
      count: monthlyTagCounts.get(monthKey)?.size || 0
    });
  }

  return result;
}

/**
 * Calculate productivity metrics
 */
export function calculateProductivityMetrics(entries: Entry[]): ProductivityMetrics {
  if (entries.length === 0) {
    return {
      averageSessionLength: 0,
      peakWritingHour: 9,
      peakWritingDay: 'Monday',
      mostProductiveMonth: 'N/A',
      averageTimeBetweenEntries: 0
    };
  }

  // Average session length (estimate based on word count)
  const totalWords = entries.reduce((sum, entry) => {
    const text = extractTextFromHTML(entry.content || '');
    return sum + countWords(text);
  }, 0);
  const averageWordsPerMinute = 30; // Rough estimate
  const averageSessionLength = Math.round(totalWords / entries.length / averageWordsPerMinute);

  // Peak writing hour
  const hourCounts = new Array(24).fill(0);
  entries.forEach(entry => {
    const hour = new Date(entry.created_at).getHours();
    hourCounts[hour]++;
  });
  const peakWritingHour = hourCounts.indexOf(Math.max(...hourCounts));

  // Peak writing day
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayCounts = new Array(7).fill(0);
  entries.forEach(entry => {
    const day = new Date(entry.created_at).getDay();
    dayCounts[day]++;
  });
  const peakWritingDay = dayNames[dayCounts.indexOf(Math.max(...dayCounts))];

  // Most productive month (last 12 months)
  const monthCounts = new Map<string, number>();
  entries.forEach(entry => {
    const date = new Date(entry.created_at);
    const monthName = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    monthCounts.set(monthName, (monthCounts.get(monthName) || 0) + 1);
  });
  
  const mostProductiveMonth = Array.from(monthCounts.entries())
    .sort(([,a], [,b]) => b - a)[0]?.[0] || 'N/A';

  // Average time between entries
  const sortedEntries = [...entries].sort((a, b) => 
    new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
  
  let totalTimeBetween = 0;
  for (let i = 1; i < sortedEntries.length; i++) {
    const timeDiff = new Date(sortedEntries[i].created_at).getTime() - 
                     new Date(sortedEntries[i - 1].created_at).getTime();
    totalTimeBetween += timeDiff;
  }
  
  const averageTimeBetweenEntries = sortedEntries.length > 1 
    ? Math.round(totalTimeBetween / (sortedEntries.length - 1) / (1000 * 60 * 60 * 24)) 
    : 0;

  return {
    averageSessionLength,
    peakWritingHour,
    peakWritingDay,
    mostProductiveMonth,
    averageTimeBetweenEntries
  };
}