import { NextRequest } from 'next/server';
import { verifyJWT, type AuthSession } from '@/app/lib/database';

export function getAuthSession(request: NextRequest): AuthSession | null {
  const token = request.cookies.get('auth_token')?.value;
  if (!token) return null;
  
  return verifyJWT(token);
}

export function requireAuth(request: NextRequest): AuthSession {
  const session = getAuthSession(request);
  if (!session) {
    throw new Error('Authentication required');
  }
  return session;
}