import type { Entry } from '@/app/types';

/**
 * Convert HTML content to Markdown
 */
export function htmlToMarkdown(html: string): string {
  // Basic HTML to Markdown conversion
  return html
    .replace(/<h([1-6])>(.*?)<\/h[1-6]>/g, (match, level, text) => {
      const hashes = '#'.repeat(parseInt(level));
      return `${hashes} ${text}\n\n`;
    })
    .replace(/<strong>(.*?)<\/strong>/g, '**$1**')
    .replace(/<em>(.*?)<\/em>/g, '*$1*')
    .replace(/<code>(.*?)<\/code>/g, '`$1`')
    .replace(/<pre><code class="language-(\w+)">(.*?)<\/code><\/pre>/gs, '```$1\n$2\n```\n\n')
    .replace(/<pre><code>(.*?)<\/code><\/pre>/gs, '```\n$1\n```\n\n')
    .replace(/<ul>/g, '\n')
    .replace(/<\/ul>/g, '\n')
    .replace(/<ol>/g, '\n')
    .replace(/<\/ol>/g, '\n')
    .replace(/<li>(.*?)<\/li>/g, '- $1\n')
    .replace(/<a href="(.*?)">(.*?)<\/a>/g, '[$2]($1)')
    .replace(/<p>(.*?)<\/p>/g, '$1\n\n')
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<[^>]+>/g, '') // Remove remaining HTML tags
    .replace(/\n\n\n+/g, '\n\n') // Clean up excessive newlines
    .trim();
}

/**
 * Export a single entry as Markdown
 */
export function exportEntryAsMarkdown(entry: Entry): string {
  const frontMatter = [
    '---',
    `title: "${entry.title || 'Untitled'}"`,
    `created: ${entry.created_at.toISOString()}`,
    `updated: ${entry.updated_at.toISOString()}`,
    `tags: [${entry.tags.map(tag => `"${tag.name}"`).join(', ')}]`,
    '---',
    ''
  ].join('\n');

  const content = htmlToMarkdown(entry.content || '');
  
  return frontMatter + content;
}

/**
 * Export multiple entries as a single Markdown file
 */
export function exportEntriesAsMarkdown(entries: Entry[]): string {
  const header = [
    '# Journal KB Export',
    '',
    `Exported on: ${new Date().toISOString()}`,
    `Total entries: ${entries.length}`,
    '',
    '---',
    ''
  ].join('\n');

  const entriesContent = entries
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map(entry => {
      const entryHeader = [
        `## ${entry.title || 'Untitled'}`,
        '',
        `**Created:** ${entry.created_at.toLocaleDateString()}`,
        `**Updated:** ${entry.updated_at.toLocaleDateString()}`,
        `**Tags:** ${entry.tags.map(tag => `#${tag.name}`).join(', ') || 'None'}`,
        '',
        '---',
        ''
      ].join('\n');

      const content = htmlToMarkdown(entry.content || '');
      
      return entryHeader + content + '\n\n';
    })
    .join('\n');

  return header + entriesContent;
}

/**
 * Export entries as JSON
 */
export function exportEntriesAsJSON(entries: Entry[]): string {
  const exportData = {
    export_date: new Date().toISOString(),
    version: '1.0',
    total_entries: entries.length,
    entries: entries.map(entry => ({
      id: entry.id,
      title: entry.title,
      content: entry.content,
      created_at: entry.created_at.toISOString(),
      updated_at: entry.updated_at.toISOString(),
      tags: entry.tags.map(tag => ({
        id: tag.id,
        name: tag.name
      }))
    }))
  };

  return JSON.stringify(exportData, null, 2);
}

/**
 * Download content as a file
 */
export function downloadAsFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generate filename with timestamp
 */
export function generateFilename(prefix: string, extension: string): string {
  const timestamp = new Date().toISOString().split('T')[0];
  return `${prefix}-${timestamp}.${extension}`;
}

/**
 * Export entries as PDF (using browser's print functionality)
 */
export function exportAsPDF(entries: Entry[]): void {
  // Create a new window with the content
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to export as PDF');
    return;
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Journal KB Export</title>
      <style>
        body { 
          font-family: system-ui, -apple-system, sans-serif; 
          line-height: 1.6; 
          max-width: 800px; 
          margin: 0 auto; 
          padding: 20px; 
        }
        h1 { color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
        h2 { color: #374151; margin-top: 30px; }
        .entry { margin-bottom: 40px; page-break-inside: avoid; }
        .entry-meta { 
          color: #6b7280; 
          font-size: 0.9em; 
          margin-bottom: 15px;
          border-left: 3px solid #e2e8f0;
          padding-left: 15px;
        }
        .tags { margin: 10px 0; }
        .tag { 
          background: #e0e7ff; 
          color: #3730a3; 
          padding: 2px 8px; 
          border-radius: 12px; 
          font-size: 0.8em;
          margin-right: 5px;
        }
        pre { background: #f8fafc; padding: 15px; border-radius: 6px; overflow-x: auto; }
        code { background: #f1f5f9; padding: 2px 4px; border-radius: 3px; }
      </style>
    </head>
    <body>
      <h1>Journal KB Export</h1>
      <p><strong>Exported on:</strong> ${new Date().toLocaleDateString()}</p>
      <p><strong>Total entries:</strong> ${entries.length}</p>
      <hr>
      
      ${entries
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .map(entry => `
          <div class="entry">
            <h2>${entry.title || 'Untitled'}</h2>
            <div class="entry-meta">
              <strong>Created:</strong> ${entry.created_at.toLocaleDateString()}<br>
              <strong>Updated:</strong> ${entry.updated_at.toLocaleDateString()}
              ${entry.tags.length > 0 ? `<br><div class="tags">${entry.tags.map(tag => `<span class="tag">#${tag.name}</span>`).join('')}</div>` : ''}
            </div>
            <div class="content">${entry.content || '<p>No content</p>'}</div>
          </div>
        `).join('')}
    </body>
    </html>
  `;

  printWindow.document.write(htmlContent);
  printWindow.document.close();
  
  // Wait for content to load, then print
  printWindow.onload = () => {
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  };
}