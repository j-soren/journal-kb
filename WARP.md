# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

**Journal-KB** is a personal knowledge management system that combines the natural flow of journaling with the organizational power of a modern knowledge base.

**Core Concept**: Write like a journal, browse like a knowledge base.

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL (to be added)
- **Rich Text Editor**: TipTap (to be added)

## Development Commands

- `npm run dev` - Start development server (http://localhost:3000)
- `npm run build` - Build production application
- `npm start` - Start production server
- `npm run lint` - Run ESLint

## Project Structure

```
src/
├── app/
│   ├── api/                 # API routes for entries, tags, search
│   ├── components/          # Reusable components
│   │   ├── editor/         # Rich text editor components
│   │   ├── search/         # Search and discovery components
│   │   └── ui/             # Basic UI components
│   ├── lib/                # Utilities and database operations
│   ├── types/              # TypeScript type definitions
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Main journal interface
│   └── globals.css         # Global styles
public/                     # Static assets
```

## Development Phases

### Phase 1: MVP - Core Journal Experience (Current)
- Journal-style writing interface
- Rich text editor with basic formatting
- Entry creation, editing, deletion
- Simple tagging system
- Basic search functionality

### Future Phases
- Advanced search and discovery features
- Graph visualization of entry connections
- Rich media support (code, images, diagrams)
- Export and offline capabilities

## Key Features

### Entry System
- **Writing Flow**: Journal-style chronological entries
- **Content Types**: Rich text, code snippets, images, links, diagrams
- **Organization**: Tag-based categorization with cross-linking

### Search & Discovery
- Full-text search across all entries
- Tag-based filtering and browsing
- Related content suggestions
- Graph view of connections between entries

## Database Schema (Planned)

```sql
entries (id, title, content, created_at, updated_at, user_id)
tags (id, name, color, user_id)
entry_tags (entry_id, tag_id)
entry_links (from_entry_id, to_entry_id, link_text)
```

## Development Guidelines

- **User-Centric**: Focus on seamless writing and discovery experience
- **Performance**: Optimize for fast search and navigation
- **Extensibility**: Build modular components for future features
- **Data Ownership**: User controls their data completely