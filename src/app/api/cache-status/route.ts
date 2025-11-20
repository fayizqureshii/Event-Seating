import { NextRequest, NextResponse } from 'next/server';
import { userCache, rateLimiter, getAverageResponseTime } from '@/lib/apiState';

export async function GET(request: NextRequest) {
  // Get client identifier for rate limiting
  const clientId = request.headers.get('x-forwarded-for') || 'anonymous';

  // Check rate limit
  if (!rateLimiter.tryConsume(clientId)) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please try again later.' },
      { status: 429 }
    );
  }

  const stats = userCache.getStats();
  const avgResponseTime = getAverageResponseTime();

  return NextResponse.json({
    cacheSize: stats.size,
    cacheHits: stats.hits,
    cacheMisses: stats.misses,
    totalRequests: stats.totalRequests,
    hitRate: stats.totalRequests > 0 
      ? `${((stats.hits / stats.totalRequests) * 100).toFixed(2)}%`
      : '0%',
    averageResponseTime: `${avgResponseTime}ms`,
  });
}
