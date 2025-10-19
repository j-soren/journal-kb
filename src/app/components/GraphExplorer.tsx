'use client';

import { useState, useCallback } from 'react';
import KnowledgeGraph from './KnowledgeGraph';
import type { Entry, Tag } from '@/app/types';
import type { GraphNode, GraphFilters } from '@/app/lib/graphUtils';

interface GraphExplorerProps {
  entries: Entry[];
  tags: Tag[];
  onEntrySelect?: (entry: Entry) => void;
  onTagSelect?: (tag: Tag) => void;
  className?: string;
}

export default function GraphExplorer({ 
  entries, 
  tags, 
  onEntrySelect,
  onTagSelect,
  className = ''
}: GraphExplorerProps) {
  const [filters, setFilters] = useState<GraphFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [selectedDateRange, setSelectedDateRange] = useState<{ start: string; end: string }>({
    start: '',
    end: ''
  });
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [minConnections, setMinConnections] = useState<number>(1);
  const [nodeTypes, setNodeTypes] = useState<('entry' | 'tag')[]>(['entry', 'tag']);
  const [searchQuery, setSearchQuery] = useState('');

  // Apply filters
  const applyFilters = useCallback(() => {
    const newFilters: GraphFilters = {
      minConnections: minConnections > 1 ? minConnections : undefined,
      selectedTags: selectedTagIds.length > 0 ? selectedTagIds : undefined,
      nodeTypes: nodeTypes.length < 2 ? nodeTypes : undefined,
      searchQuery: searchQuery.trim() || undefined,
    };

    if (selectedDateRange.start && selectedDateRange.end) {
      newFilters.dateRange = {
        start: new Date(selectedDateRange.start),
        end: new Date(selectedDateRange.end)
      };
    }

    setFilters(newFilters);
  }, [minConnections, selectedTagIds, nodeTypes, searchQuery, selectedDateRange]);

  const resetFilters = useCallback(() => {
    setSelectedDateRange({ start: '', end: '' });
    setSelectedTagIds([]);
    setMinConnections(1);
    setNodeTypes(['entry', 'tag']);
    setSearchQuery('');
    setFilters({});
  }, []);

  const handleNodeClick = useCallback((node: GraphNode) => {
    if (node.type === 'entry') {
      onEntrySelect?.(node.data as Entry);
    } else if (node.type === 'tag') {
      onTagSelect?.(node.data as Tag);
    }
  }, [onEntrySelect, onTagSelect]);

  const handleTagToggle = (tagId: string) => {
    setSelectedTagIds(prev => 
      prev.includes(tagId) 
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    );
  };

  const handleNodeTypeToggle = (type: 'entry' | 'tag') => {
    setNodeTypes(prev => {
      if (prev.includes(type)) {
        const newTypes = prev.filter(t => t !== type);
        return newTypes.length > 0 ? newTypes : prev; // Prevent empty array
      } else {
        return [...prev, type];
      }
    });
  };

  const getDateRangeBounds = () => {
    if (entries.length === 0) return { min: '', max: '' };
    
    const dates = entries.map(e => new Date(e.created_at));
    const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
    const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));
    
    return {
      min: minDate.toISOString().split('T')[0],
      max: maxDate.toISOString().split('T')[0]
    };
  };

  const dateRangeBounds = getDateRangeBounds();

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Controls Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Knowledge Graph
          </h2>
          <span className="text-sm text-slate-500 dark:text-slate-400">
            {entries.length} entries • {tags.length} tags
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Quick Search */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
              placeholder="Filter by content..."
              className="w-48 px-3 py-1 text-sm border rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              showFilters 
                ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' 
                : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
            }`}
          >
            <svg className="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
            </svg>
            Filters
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-slate-50 dark:bg-slate-800 border rounded-lg p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Node Types */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Show Nodes
              </label>
              <div className="space-y-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={nodeTypes.includes('entry')}
                    onChange={() => handleNodeTypeToggle('entry')}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-slate-700 dark:text-slate-300">Entries</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={nodeTypes.includes('tag')}
                    onChange={() => handleNodeTypeToggle('tag')}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-slate-700 dark:text-slate-300">Tags</span>
                </label>
              </div>
            </div>

            {/* Min Connections */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Min Connections: {minConnections}
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={minConnections}
                onChange={(e) => setMinConnections(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer slider"
              />
            </div>

            {/* Date Range */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Date Range
              </label>
              <div className="space-y-2">
                <input
                  type="date"
                  value={selectedDateRange.start}
                  onChange={(e) => setSelectedDateRange(prev => ({ ...prev, start: e.target.value }))}
                  min={dateRangeBounds.min}
                  max={dateRangeBounds.max}
                  className="w-full px-2 py-1 text-xs border rounded bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                />
                <input
                  type="date"
                  value={selectedDateRange.end}
                  onChange={(e) => setSelectedDateRange(prev => ({ ...prev, end: e.target.value }))}
                  min={dateRangeBounds.min}
                  max={dateRangeBounds.max}
                  className="w-full px-2 py-1 text-xs border rounded bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Tag Filter */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Filter by Tags
              </label>
              <div className="max-h-24 overflow-y-auto space-y-1">
                {tags.slice(0, 8).map(tag => (
                  <label key={tag.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedTagIds.includes(tag.id)}
                      onChange={() => handleTagToggle(tag.id)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-xs text-slate-700 dark:text-slate-300 truncate">
                      #{tag.name} ({tag.entry_count || 0})
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Filter Actions */}
          <div className="flex items-center gap-2 pt-3 border-t">
            <button
              onClick={applyFilters}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
            >
              Apply Filters
            </button>
            <button
              onClick={resetFilters}
              className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm rounded-lg transition-colors"
            >
              Reset
            </button>
            <div className="ml-auto text-xs text-slate-500 dark:text-slate-400">
              {Object.keys(filters).length > 0 && `${Object.keys(filters).length} filter(s) active`}
            </div>
          </div>
        </div>
      )}

      {/* Graph Container */}
      <div className="border rounded-lg overflow-hidden">
        <KnowledgeGraph
          entries={entries}
          tags={tags}
          onNodeClick={handleNodeClick}
          className="w-full"
          width={800}
          height={600}
        />
      </div>

      {/* Legend */}
      <div className="bg-slate-50 dark:bg-slate-800 border rounded-lg p-4">
        <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">Legend</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-500 rounded-full border-2 border-white"></div>
            <span className="text-slate-600 dark:text-slate-300">Journal Entries</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
            <span className="text-slate-600 dark:text-slate-300">Tags</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-0.5 bg-slate-500"></div>
            <span className="text-slate-600 dark:text-slate-300">Entry-Tag Links</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-0.5 bg-slate-400" style={{ opacity: 0.6 }}></div>
            <span className="text-slate-600 dark:text-slate-300">Entry-Entry Links</span>
          </div>
        </div>
        
        <div className="mt-3 pt-3 border-t text-xs text-slate-500 dark:text-slate-400">
          <p><strong>Tip:</strong> Hover over nodes to highlight connections. Click and drag to move nodes. Use mouse wheel to zoom.</p>
        </div>
      </div>
    </div>
  );
}