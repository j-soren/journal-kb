# Journal KB - Personal Knowledge Management System

A modern personal knowledge management system that combines the natural flow of journaling with the organizational power of a knowledge base. **Write like a journal, browse like a knowledge base.**

## 🌟 Features

### ✅ Core Features
- **Rich Text Editing** - TipTap editor with advanced formatting, code blocks, tables, and task lists
- **Smart Tagging System** - AI-powered tag suggestions based on content analysis
- **Full-Text Search** - Find entries quickly with intelligent search functionality
- **Export Capabilities** - Export entries in Markdown, JSON, or PDF formats
- **Entry Templates** - 8+ pre-built templates for common note types
- **User Authentication** - Secure login system with PostgreSQL backend
- **Dark/Light Mode** - Beautiful interface that adapts to your preference

### 📝 Entry Templates
- **Daily Notes** - Structured daily reflection and planning
- **Meeting Notes** - Professional meeting documentation
- **Learning Notes** - Capture new concepts and knowledge
- **Project Planning** - Track project progress and milestones
- **Problem Solving** - Structured analysis and solution framework
- **Brainstorming** - Capture and organize creative ideas
- **Retrospectives** - Reflect on progress and improvements
- **Research Notes** - Document findings and sources

### 🏷️ Smart Tag System
- **Content Analysis** - Automatically suggests relevant tags based on entry content
- **Similar Tag Matching** - Finds existing tags similar to what you're typing
- **Technical Term Recognition** - Identifies programming languages, frameworks, and concepts
- **Tag Filtering** - Browse entries by tags with usage statistics

### 📤 Export Options
- **Markdown Export** - Clean markdown with frontmatter metadata
- **JSON Export** - Full data structure preservation
- **PDF Export** - Print-ready documents with professional formatting
- **Single or Bulk Export** - Export individual entries or entire collections

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- PostgreSQL 12+
- npm or yarn

### Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up the database**
   ```bash
   # Create PostgreSQL database
   createdb journal_kb
   
   # Run database initialization
   npm run init-db
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   ```
   
   Edit `.env.local` with your database credentials:
   ```env
   DATABASE_URL=postgresql://username:password@localhost:5432/journal_kb
   JWT_SECRET=your-secure-jwt-secret
   NEXTAUTH_SECRET=your-nextauth-secret
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🏗️ Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL
- **Rich Text Editor**: TipTap
- **Authentication**: Custom JWT implementation
- **Code Highlighting**: Highlight.js with Lowlight

## 🎯 Recent Updates

### ✅ Completed Features
- **Export Functionality**: Multi-format export (Markdown, JSON, PDF) with smart HTML-to-Markdown conversion
- **Smart Tag Suggestions**: AI-powered tag recommendations based on content analysis  
- **Entry Templates**: 8 structured templates for common note types with dynamic variables

### 🚀 Next Up
- Enhanced search with highlighting
- Rich media support (images, files)
- Knowledge graph visualization
- Analytics dashboard
- PWA/offline capabilities

---

**Write like a journal, browse like a knowledge base.** 📖✨
