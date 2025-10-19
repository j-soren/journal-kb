import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/app/lib/database';
import { requireAuth } from '@/app/lib/auth-middleware';

export async function GET(request: NextRequest) {
  try {
    const session = requireAuth(request);
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');

    let entries;
    if (query) {
      entries = await db.searchEntries(session.user_id, query);
    } else {
      entries = await db.getEntries(session.user_id);
    }

    return NextResponse.json({ success: true, entries });
  } catch (error) {
    console.error('Get entries error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch entries' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = requireAuth(request);
    const { title, content, tags } = await request.json();

    if (!title && !content) {
      return NextResponse.json(
        { success: false, error: 'Title or content required' },
        { status: 400 }
      );
    }

    // Generate excerpt from content
    const excerpt = content.slice(0, 200).replace(/\n/g, ' ').trim();

    // Create the entry
    const entry = await db.createEntry(session.user_id, {
      title: title || 'Untitled',
      content: content || '',
      excerpt,
    });

    // Handle tags if provided
    if (tags && tags.length > 0) {
      const tagIds = [];
      for (const tagName of tags) {
        const tag = await db.createTag(session.user_id, tagName.trim());
        tagIds.push(tag.id);
      }
      await db.setEntryTags(entry.id, tagIds);
      
      // Get the entry with tags
      const entriesWithTags = await db.getEntries(session.user_id);
      const entryWithTags = entriesWithTags.find(e => e.id === entry.id);
      return NextResponse.json({ success: true, entry: entryWithTags });
    }

    return NextResponse.json({ success: true, entry });
  } catch (error) {
    console.error('Create entry error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create entry' },
      { status: 500 }
    );
  }
}