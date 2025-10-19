'use client';

import { useMemo } from 'react';
import type { Entry, Tag } from '@/app/types';
import {
  calculateWritingMetrics,
  calculateTagMetrics,
  calculateTimePatterns,
  calculateGrowthMetrics,
  calculateProductivityMetrics,
  type WritingMetrics,
  type TagMetrics,
  type TimePatterns,
  type GrowthMetrics,
  type ProductivityMetrics
} from '@/app/lib/analyticsUtils';

interface AnalyticsDashboardProps {
  entries: Entry[];
  tags: Tag[];
  onEntrySelect?: (entry: Entry) => void;
}

// Simple chart components using SVG
interface BarChartProps {
  data: Array<{ label: string; value: number }>;
  height?: number;
  color?: string;
}

function BarChart({ data, height = 200, color = '#3B82F6' }: BarChartProps) {
  const maxValue = Math.max(...data.map(d => d.value));
  
  if (maxValue === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-slate-400">
        No data available
      </div>
    );
  }

  return (
    <div className="flex items-end justify-between gap-1 px-4 py-2" style={{ height }}>
      {data.map((item, index) => (
        <div key={index} className="flex flex-col items-center flex-1">
          <div
            className="w-full rounded-t transition-all hover:opacity-80"
            style={{
              height: `${(item.value / maxValue) * (height - 60)}px`,
              backgroundColor: color,
              minHeight: item.value > 0 ? '4px' : '1px'
            }}
            title={`${item.label}: ${item.value}`}
          />
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-2 truncate">
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}

interface LineChartProps {
  data: Array<{ label: string; value: number }>;
  height?: number;
  color?: string;
}

function LineChart({ data, height = 200, color = '#10B981' }: LineChartProps) {
  const maxValue = Math.max(...data.map(d => d.value));
  
  if (maxValue === 0 || data.length < 2) {
    return (
      <div className="flex items-center justify-center h-32 text-slate-400">
        Insufficient data for trend
      </div>
    );
  }

  const points = data.map((item, index) => {
    const x = (index / (data.length - 1)) * 100;
    const y = 100 - ((item.value / maxValue) * 80);
    return `${x},${y}`;
  }).join(' ');

  return (
    <div style={{ height }}>
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="0.5"
          points={points}
        />
        {data.map((item, index) => {
          const x = (index / (data.length - 1)) * 100;
          const y = 100 - ((item.value / maxValue) * 80);
          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="1"
              fill={color}
            >
              <title>{item.label}: {item.value}</title>
            </circle>
          );
        })}
      </svg>
    </div>
  );
}

function MetricCard({ 
  title, 
  value, 
  subtitle, 
  icon, 
  color = 'blue' 
}: { 
  title: string; 
  value: string | number; 
  subtitle?: string; 
  icon: React.ReactNode; 
  color?: string 
}) {
  const colorClasses = {
    blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
    green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
    orange: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400',
    red: 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400',
  };

  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-6 border">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-lg ${colorClasses[color as keyof typeof colorClasses] || colorClasses.blue}`}>
          {icon}
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{title}</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsDashboard({ entries, tags, onEntrySelect }: AnalyticsDashboardProps) {
  const analytics = useMemo(() => {
    const writingMetrics = calculateWritingMetrics(entries);
    const tagMetrics = calculateTagMetrics(entries, tags);
    const timePatterns = calculateTimePatterns(entries);
    const growthMetrics = calculateGrowthMetrics(entries, tags);
    const productivityMetrics = calculateProductivityMetrics(entries);

    return {
      writingMetrics,
      tagMetrics,
      timePatterns,
      growthMetrics,
      productivityMetrics
    };
  }, [entries, tags]);

  const { writingMetrics, tagMetrics, timePatterns, growthMetrics, productivityMetrics } = analytics;

  if (entries.length === 0) {
    return (
      <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-12 border text-center">
        <svg className="w-16 h-16 mx-auto mb-6 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
          No Analytics Available
        </h2>
        <p className="text-slate-600 dark:text-slate-300">
          Start writing entries to see your analytics and insights.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Entries"
          value={writingMetrics.totalEntries}
          subtitle={`${writingMetrics.entriesThisMonth} this month`}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          }
          color="blue"
        />
        
        <MetricCard
          title="Total Words"
          value={writingMetrics.totalWords.toLocaleString()}
          subtitle={`~${writingMetrics.averageWordsPerEntry} per entry`}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          }
          color="green"
        />
        
        <MetricCard
          title="Current Streak"
          value={`${writingMetrics.currentStreak} days`}
          subtitle={`Record: ${writingMetrics.longestStreak} days`}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
            </svg>
          }
          color="orange"
        />
        
        <MetricCard
          title="Active Tags"
          value={tagMetrics.totalTags}
          subtitle={`~${tagMetrics.averageTagsPerEntry.toFixed(1)} per entry`}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.99 1.99 0 013 12V7a4 4 0 014-4z" />
            </svg>
          }
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Writing Patterns */}
        <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-6 border">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">
            Writing by Hour
          </h3>
          <BarChart
            data={timePatterns.writingByHour.map(({ hour, count }) => ({
              label: `${hour}:00`,
              value: count
            }))}
            color="#8B5CF6"
          />
        </div>

        {/* Writing by Day */}
        <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-6 border">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">
            Writing by Day of Week
          </h3>
          <BarChart
            data={timePatterns.writingByDayOfWeek.map(({ day, count }) => ({
              label: day.substring(0, 3),
              value: count
            }))}
            color="#F59E0B"
          />
        </div>
      </div>

      {/* Growth Over Time */}
      <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-6 border">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">
          Knowledge Growth Over Time
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <h4 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-4">
              Cumulative Entries
            </h4>
            <LineChart
              data={growthMetrics.entriesOverTime.slice(-30).map(({ date, cumulative }) => ({
                label: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                value: cumulative
              }))}
              color="#3B82F6"
            />
          </div>
          <div>
            <h4 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-4">
              Cumulative Words
            </h4>
            <LineChart
              data={growthMetrics.wordsOverTime.slice(-30).map(({ date, cumulative }) => ({
                label: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                value: cumulative
              }))}
              color="#10B981"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Most Used Tags */}
        <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-6 border">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">
            Most Used Tags
          </h3>
          <div className="space-y-3">
            {tagMetrics.mostUsedTags.slice(0, 8).map(({ tag, count }, index) => (
              <div key={tag.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-slate-500 dark:text-slate-400 w-4">
                    {index + 1}
                  </span>
                  <span className="text-sm px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                    #{tag.name}
                  </span>
                </div>
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  {count} {count === 1 ? 'entry' : 'entries'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Productivity Insights */}
        <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-6 border">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">
            Productivity Insights
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-700">
              <span className="text-sm text-slate-600 dark:text-slate-300">Peak Writing Hour</span>
              <span className="font-medium text-slate-900 dark:text-white">
                {productivityMetrics.peakWritingHour}:00
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-700">
              <span className="text-sm text-slate-600 dark:text-slate-300">Peak Writing Day</span>
              <span className="font-medium text-slate-900 dark:text-white">
                {productivityMetrics.peakWritingDay}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-700">
              <span className="text-sm text-slate-600 dark:text-slate-300">Avg. Session Length</span>
              <span className="font-medium text-slate-900 dark:text-white">
                ~{productivityMetrics.averageSessionLength} min
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-700">
              <span className="text-sm text-slate-600 dark:text-slate-300">Writing Days</span>
              <span className="font-medium text-slate-900 dark:text-white">
                {writingMetrics.writingDays} days
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-slate-600 dark:text-slate-300">Avg. Days Between</span>
              <span className="font-medium text-slate-900 dark:text-white">
                {productivityMetrics.averageTimeBetweenEntries} days
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Writing Pattern */}
      <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-6 border">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">
          Writing Activity (Last 12 Months)
        </h3>
        <BarChart
          data={timePatterns.writingByMonth.map(({ month, count }) => ({
            label: month,
            value: count
          }))}
          height={240}
          color="#EC4899"
        />
      </div>
    </div>
  );
}