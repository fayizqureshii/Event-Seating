import { NextRequest, NextResponse } from 'next/server';
import { userCache, rateLimiter } from '@/lib/apiState';

export async function DELETE(request: NextRequest) {
  // Get client identifier for rate limiting
  const clientId = request.headers.get('x-forwarded-for') || 'anonymous';

  // Check rate limit
  if (!rateLimiter.tryConsume(clientId)) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please try again later.' },
      { status: 429 }
    );
  }

  userCache.clear();

  return NextResponse.json({
    message: 'Cache cleared successfully.',
  });
}
