import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/app/lib/database';
import { requireAuth } from '@/app/lib/auth-middleware';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = requireAuth(request);
    const { title, content, tags } = await request.json();
    const { id: entryId } = await params;

    if (!title && !content) {
      return NextResponse.json(
        { success: false, error: 'Title or content required' },
        { status: 400 }
      );
    }

    // Generate excerpt from content
    const excerpt = content ? content.slice(0, 200).replace(/\n/g, ' ').trim() : '';

    // Update the entry
    const entry = await db.updateEntry(session.user_id, entryId, {
      title: title || 'Untitled',
      content: content || '',
      excerpt,
    });

    if (!entry) {
      return NextResponse.json(
        { success: false, error: 'Entry not found' },
        { status: 404 }
      );
    }

    // Handle tags if provided
    if (tags !== undefined) {
      const tagIds = [];
      if (tags && tags.length > 0) {
        for (const tagName of tags) {
          const tag = await db.createTag(session.user_id, tagName.trim());
          tagIds.push(tag.id);
        }
      }
      await db.setEntryTags(entryId, tagIds);
      
      // Get the entry with tags
      const entriesWithTags = await db.getEntries(session.user_id);
      const entryWithTags = entriesWithTags.find(e => e.id === entryId);
      return NextResponse.json({ success: true, entry: entryWithTags });
    }

    return NextResponse.json({ success: true, entry });
  } catch (error) {
    console.error('Update entry error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update entry' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = requireAuth(request);
    const { id: entryId } = await params;

    const success = await db.deleteEntry(session.user_id, entryId);
    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Entry not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete entry error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete entry' },
      { status: 500 }
    );
  }
}