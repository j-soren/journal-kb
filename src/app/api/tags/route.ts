import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/app/lib/database';
import { requireAuth } from '@/app/lib/auth-middleware';

export async function GET(request: NextRequest) {
  try {
    const session = requireAuth(request);
    const tags = await db.getTags(session.user_id);
    return NextResponse.json({ success: true, tags });
  } catch (error) {
    console.error('Get tags error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch tags' },
      { status: 500 }
    );
  }
}