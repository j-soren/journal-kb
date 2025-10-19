export interface EntryTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'work' | 'personal' | 'learning' | 'planning' | 'other';
  titleTemplate: string;
  contentTemplate: string;
  suggestedTags: string[];
}

/**
 * Pre-defined entry templates
 */
export const defaultTemplates: EntryTemplate[] = [
  {
    id: 'daily-note',
    name: 'Daily Note',
    description: 'Structured daily reflection and planning',
    icon: '📅',
    category: 'planning',
    titleTemplate: 'Daily Note - {date}',
    contentTemplate: `<h2>Today's Focus</h2>
<p>What are my main priorities for today?</p>
<ul>
  <li></li>
  <li></li>
  <li></li>
</ul>

<h2>Accomplishments</h2>
<p>What did I complete today?</p>
<ul>
  <li></li>
</ul>

<h2>Challenges</h2>
<p>What obstacles did I encounter?</p>
<p></p>

<h2>Learnings</h2>
<p>What did I learn today?</p>
<p></p>

<h2>Tomorrow</h2>
<p>What should I focus on tomorrow?</p>
<ul>
  <li></li>
</ul>`,
    suggestedTags: ['daily', 'reflection', 'planning']
  },
  {
    id: 'meeting-notes',
    name: 'Meeting Notes',
    description: 'Structured meeting documentation',
    icon: '🤝',
    category: 'work',
    titleTemplate: 'Meeting: {title}',
    contentTemplate: `<h2>Meeting Details</h2>
<p><strong>Date:</strong> {date}<br>
<strong>Attendees:</strong> <br>
<strong>Duration:</strong> </p>

<h2>Agenda</h2>
<ul>
  <li></li>
  <li></li>
</ul>

<h2>Key Discussion Points</h2>
<ul>
  <li></li>
</ul>

<h2>Decisions Made</h2>
<ul>
  <li></li>
</ul>

<h2>Action Items</h2>
<ul>
  <li><strong>Who:</strong> What - <em>Due:</em></li>
</ul>

<h2>Next Steps</h2>
<p></p>`,
    suggestedTags: ['meeting', 'work', 'action-items']
  },
  {
    id: 'learning-note',
    name: 'Learning Note',
    description: 'Document new concepts and knowledge',
    icon: '📚',
    category: 'learning',
    titleTemplate: 'Learning: {topic}',
    contentTemplate: `<h2>Topic Overview</h2>
<p>What am I learning about?</p>
<p></p>

<h2>Key Concepts</h2>
<ul>
  <li><strong>Concept:</strong> Explanation</li>
</ul>

<h2>Examples</h2>
<pre><code>// Code example or practical application
</code></pre>

<h2>Resources</h2>
<ul>
  <li><a href="">Resource title</a></li>
</ul>

<h2>Questions & Next Steps</h2>
<ul>
  <li>What should I explore next?</li>
</ul>

<h2>Summary</h2>
<p>Key takeaways:</p>
<ul>
  <li></li>
</ul>`,
    suggestedTags: ['learning', 'notes', 'study']
  },
  {
    id: 'project-planning',
    name: 'Project Planning',
    description: 'Plan and track project progress',
    icon: '🎯',
    category: 'planning',
    titleTemplate: 'Project: {project}',
    contentTemplate: `<h2>Project Overview</h2>
<p><strong>Goal:</strong> <br>
<strong>Deadline:</strong> <br>
<strong>Status:</strong> Planning</p>

<h2>Requirements</h2>
<ul>
  <li></li>
</ul>

<h2>Milestones</h2>
<ul>
  <li><strong>Phase 1:</strong> Description - <em>Target:</em></li>
</ul>

<h2>Resources Needed</h2>
<ul>
  <li></li>
</ul>

<h2>Risks & Mitigation</h2>
<ul>
  <li><strong>Risk:</strong> Description - <em>Mitigation:</em></li>
</ul>

<h2>Progress Log</h2>
<p><strong>{date}:</strong> Project initiated</p>`,
    suggestedTags: ['project', 'planning', 'goals']
  },
  {
    id: 'problem-solving',
    name: 'Problem Solving',
    description: 'Structured problem analysis and solution',
    icon: '🔧',
    category: 'work',
    titleTemplate: 'Problem: {issue}',
    contentTemplate: `<h2>Problem Statement</h2>
<p>What exactly is the problem?</p>
<p></p>

<h2>Context</h2>
<p>When does this occur? What are the circumstances?</p>
<p></p>

<h2>Analysis</h2>
<p><strong>Root Cause:</strong> <br>
<strong>Impact:</strong> <br>
<strong>Urgency:</strong> </p>

<h2>Possible Solutions</h2>
<ol>
  <li><strong>Option 1:</strong> Description - <em>Pros/Cons:</em></li>
</ol>

<h2>Chosen Solution</h2>
<p>Why this approach?</p>
<p></p>

<h2>Implementation Steps</h2>
<ol>
  <li></li>
</ol>

<h2>Results</h2>
<p>What was the outcome?</p>
<p></p>`,
    suggestedTags: ['problem-solving', 'analysis', 'solution']
  },
  {
    id: 'brainstorm',
    name: 'Brainstorming',
    description: 'Capture and organize ideas',
    icon: '💡',
    category: 'personal',
    titleTemplate: 'Brainstorm: {topic}',
    contentTemplate: `<h2>Topic</h2>
<p>What are we brainstorming about?</p>
<p></p>

<h2>Goal</h2>
<p>What outcome are we looking for?</p>
<p></p>

<h2>Ideas</h2>
<ul>
  <li>💡 </li>
  <li>💡 </li>
  <li>💡 </li>
</ul>

<h2>Promising Directions</h2>
<ul>
  <li><strong>Idea:</strong> Why it's promising</li>
</ul>

<h2>Next Actions</h2>
<ul>
  <li>Research: </li>
  <li>Validate: </li>
  <li>Prototype: </li>
</ul>`,
    suggestedTags: ['brainstorm', 'ideas', 'creativity']
  },
  {
    id: 'retrospective',
    name: 'Retrospective',
    description: 'Reflect on what went well and what to improve',
    icon: '🔄',
    category: 'personal',
    titleTemplate: 'Retrospective: {period}',
    contentTemplate: `<h2>Period</h2>
<p><strong>Timeframe:</strong> <br>
<strong>Context:</strong> </p>

<h2>What Went Well</h2>
<ul>
  <li>✅ </li>
</ul>

<h2>What Could Be Improved</h2>
<ul>
  <li>⚠️ </li>
</ul>

<h2>Lessons Learned</h2>
<ul>
  <li>📚 </li>
</ul>

<h2>Action Items</h2>
<ul>
  <li>🎯 </li>
</ul>

<h2>Goals for Next Period</h2>
<ul>
  <li>🚀 </li>
</ul>`,
    suggestedTags: ['retrospective', 'reflection', 'improvement']
  },
  {
    id: 'research-note',
    name: 'Research Note',
    description: 'Document research findings and sources',
    icon: '🔍',
    category: 'learning',
    titleTemplate: 'Research: {topic}',
    contentTemplate: `<h2>Research Question</h2>
<p>What am I trying to find out?</p>
<p></p>

<h2>Key Findings</h2>
<ul>
  <li><strong>Finding 1:</strong> Description <em>(Source: )</em></li>
</ul>

<h2>Sources</h2>
<ol>
  <li><a href="">Source Title</a> - Notes</li>
</ol>

<h2>Quotes & Evidence</h2>
<blockquote>
  <p>"Important quote here"</p>
  <cite>— Source</cite>
</blockquote>

<h2>Analysis</h2>
<p>What patterns or insights emerge?</p>
<p></p>

<h2>Further Research</h2>
<ul>
  <li>Question to explore: </li>
</ul>`,
    suggestedTags: ['research', 'sources', 'analysis']
  }
];

/**
 * Format template with dynamic values
 */
export function formatTemplate(template: string, variables: Record<string, string>): string {
  let formatted = template;
  
  // Replace template variables
  Object.entries(variables).forEach(([key, value]) => {
    const placeholder = `{${key}}`;
    formatted = formatted.replace(new RegExp(placeholder, 'g'), value);
  });
  
  return formatted;
}

/**
 * Get template variables from content
 */
export function getTemplateVariables(): Record<string, string> {
  const now = new Date();
  return {
    date: now.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }),
    shortDate: now.toLocaleDateString(),
    time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    year: now.getFullYear().toString(),
    month: now.toLocaleDateString('en-US', { month: 'long' }),
    day: now.getDate().toString(),
    weekday: now.toLocaleDateString('en-US', { weekday: 'long' })
  };
}

/**
 * Generate title and content from template
 */
export function generateFromTemplate(
  template: EntryTemplate, 
  customVariables: Record<string, string> = {}
): { title: string; content: string; tags: string[] } {
  const variables = { ...getTemplateVariables(), ...customVariables };
  
  return {
    title: formatTemplate(template.titleTemplate, variables),
    content: formatTemplate(template.contentTemplate, variables),
    tags: template.suggestedTags
  };
}

/**
 * Search templates by name or category
 */
export function searchTemplates(query: string, templates: EntryTemplate[] = defaultTemplates): EntryTemplate[] {
  if (!query) return templates;
  
  const lowerQuery = query.toLowerCase();
  return templates.filter(template => 
    template.name.toLowerCase().includes(lowerQuery) ||
    template.description.toLowerCase().includes(lowerQuery) ||
    template.category.includes(lowerQuery) ||
    template.suggestedTags.some(tag => tag.includes(lowerQuery))
  );
}

/**
 * Get templates by category
 */
export function getTemplatesByCategory(category: string, templates: EntryTemplate[] = defaultTemplates): EntryTemplate[] {
  return templates.filter(template => template.category === category);
}