import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import EntryLinkComponent from './EntryLinkComponent';

export interface EntryLinkOptions {
  HTMLAttributes: Record<string, any>;
  onLinkClick?: (entryId: string, entryTitle: string) => void;
  entries: Array<{ id: string; title: string }>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    entryLink: {
      setEntryLink: (options: { entryId: string; entryTitle: string }) => ReturnType;
    };
  }
}

export const EntryLink = Node.create<EntryLinkOptions>({
  name: 'entryLink',

  priority: 1000,

  addOptions() {
    return {
      HTMLAttributes: {},
      onLinkClick: undefined,
      entries: [],
    };
  },

  group: 'inline',

  inline: true,

  selectable: false,

  atom: true,

  addAttributes() {
    return {
      entryId: {
        default: null,
        parseHTML: element => element.getAttribute('data-entry-id'),
        renderHTML: attributes => {
          if (!attributes.entryId) {
            return {};
          }
          return {
            'data-entry-id': attributes.entryId,
          };
        },
      },
      entryTitle: {
        default: null,
        parseHTML: element => element.getAttribute('data-entry-title'),
        renderHTML: attributes => {
          if (!attributes.entryTitle) {
            return {};
          }
          return {
            'data-entry-title': attributes.entryTitle,
          };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-entry-id]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: 'entry-link',
      }),
      `[[${HTMLAttributes['data-entry-title'] || 'Unknown Entry'}]]`,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(EntryLinkComponent);
  },

  addCommands() {
    return {
      setEntryLink:
        (options: { entryId: string; entryTitle: string }) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: options,
          });
        },
    };
  },

  addInputRules() {
    return [
      {
        find: /\[\[([^\]]+)\]\]/g,
        handler: ({ state, range, match }) => {
          const entryTitle = match[1];
          
          // Find matching entry
          const matchingEntry = this.options.entries.find(
            entry => entry.title.toLowerCase() === entryTitle.toLowerCase()
          );

          if (matchingEntry) {
            const { tr } = state;
            const start = range.from;
            const end = range.to;

            tr.replaceWith(start, end, this.type.create({
              entryId: matchingEntry.id,
              entryTitle: matchingEntry.title,
            }));

            return tr;
          }
        },
      },
    ];
  },
});