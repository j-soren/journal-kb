import { NextRequest, NextResponse } from 'next/server';
import { getAuthSession } from '@/app/lib/auth-middleware';

export async function GET(request: NextRequest) {
  try {
    const session = getAuthSession(request);
    
    if (session) {
      return NextResponse.json({
        success: true,
        user: {
          username: session.username,
          is_admin: session.is_admin,
        },
      });
    } else {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error('Auth check error:', error);
    return NextResponse.json(
      { success: false, error: 'Authentication check failed' },
      { status: 500 }
    );
  }
}