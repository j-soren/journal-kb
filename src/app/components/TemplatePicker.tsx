'use client';

import { useState, useRef, useEffect } from 'react';
import type { EntryTemplate } from '@/app/lib/entryTemplates';
import { defaultTemplates, searchTemplates, getTemplatesByCategory } from '@/app/lib/entryTemplates';

interface TemplatePickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (template: EntryTemplate, customVariables?: Record<string, string>) => void;
}

export default function TemplatePicker({ isOpen, onClose, onSelectTemplate }: TemplatePickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [customVariables, setCustomVariables] = useState<Record<string, string>>({});
  const [selectedTemplate, setSelectedTemplate] = useState<EntryTemplate | null>(null);
  const [showVariables, setShowVariables] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  const categories = [
    { id: 'all', name: 'All Templates', icon: '📝' },
    { id: 'work', name: 'Work', icon: '💼' },
    { id: 'personal', name: 'Personal', icon: '👤' },
    { id: 'learning', name: 'Learning', icon: '📚' },
    { id: 'planning', name: 'Planning', icon: '📋' },
    { id: 'other', name: 'Other', icon: '📄' }
  ];

  // Get filtered templates
  const getFilteredTemplates = () => {
    let templates = defaultTemplates;
    
    if (selectedCategory !== 'all') {
      templates = getTemplatesByCategory(selectedCategory, templates);
    }
    
    if (searchQuery) {
      templates = searchTemplates(searchQuery, templates);
    }
    
    return templates;
  };

  const filteredTemplates = getFilteredTemplates();

  // Handle escape key and click outside
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.addEventListener('mousedown', handleClickOutside);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('mousedown', handleClickOutside);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setSelectedCategory('all');
      setCustomVariables({});
      setSelectedTemplate(null);
      setShowVariables(false);
    }
  }, [isOpen]);

  const handleTemplateClick = (template: EntryTemplate) => {
    // Check if template has variables that need custom values
    const templateText = template.titleTemplate + ' ' + template.contentTemplate;
    const hasCustomVariables = templateText.includes('{title}') || 
                              templateText.includes('{topic}') || 
                              templateText.includes('{project}') ||
                              templateText.includes('{issue}') ||
                              templateText.includes('{period}');

    if (hasCustomVariables) {
      setSelectedTemplate(template);
      setShowVariables(true);
    } else {
      onSelectTemplate(template);
      onClose();
    }
  };

  const handleUseTemplate = () => {
    if (selectedTemplate) {
      onSelectTemplate(selectedTemplate, customVariables);
      onClose();
    }
  };

  const handleVariableChange = (key: string, value: string) => {
    setCustomVariables(prev => ({ ...prev, [key]: value }));
  };

  const getTemplateVariables = (template: EntryTemplate): string[] => {
    const templateText = template.titleTemplate + ' ' + template.contentTemplate;
    const matches = templateText.match(/\{(\w+)\}/g);
    if (!matches) return [];
    
    return [...new Set(matches.map(match => match.slice(1, -1)))]
      .filter(variable => !['date', 'shortDate', 'time', 'year', 'month', 'day', 'weekday'].includes(variable));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div 
        ref={modalRef}
        className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="border-b dark:border-slate-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Choose a Template
            </h2>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          {/* Search */}
          <div className="relative mb-4">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search templates..."
              className="w-full px-4 py-2 pl-10 border rounded-lg bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <svg className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          
          {/* Categories */}
          <div className="flex gap-2 overflow-x-auto">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === category.id
                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <span>{category.icon}</span>
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {showVariables && selectedTemplate ? (
          /* Variable Input Form */
          <div className="p-6 flex-1 overflow-y-auto">
            <div className="max-w-md mx-auto">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
                Customize Template: {selectedTemplate.name}
              </h3>
              
              {getTemplateVariables(selectedTemplate).map((variable) => (
                <div key={variable} className="mb-4">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 capitalize">
                    {variable}:
                  </label>
                  <input
                    type="text"
                    value={customVariables[variable] || ''}
                    onChange={(e) => handleVariableChange(variable, e.target.value)}
                    placeholder={`Enter ${variable}...`}
                    className="w-full px-3 py-2 border rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}
              
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowVariables(false)}
                  className="flex-1 px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleUseTemplate}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                >
                  Create Entry
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Template Grid */
          <div className="flex-1 overflow-y-auto p-6">
            {filteredTemplates.length === 0 ? (
              <div className="text-center py-12">
                <svg className="w-16 h-16 mx-auto mb-4 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-slate-500 dark:text-slate-400 text-lg">No templates found</p>
                <p className="text-slate-400 dark:text-slate-500 text-sm">Try adjusting your search or category filter</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTemplates.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => handleTemplateClick(template)}
                    className="p-4 text-left border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors group"
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-2xl flex-shrink-0">{template.icon}</span>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                          {template.name}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                          {template.description}
                        </p>
                        <div className="flex gap-1 mt-2">
                          {template.suggestedTags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="text-xs px-2 py-1 rounded-full bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-300"
                            >
                              #{tag}
                            </span>
                          ))}
                          {template.suggestedTags.length > 3 && (
                            <span className="text-xs text-slate-400">+{template.suggestedTags.length - 3}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}