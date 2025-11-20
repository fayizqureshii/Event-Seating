import { NextRequest, NextResponse } from "next/server";

import {
  userCache,
  rateLimiter,
  requestQueue,
  fetchUserFromDB,
  addResponseTime,
} from "@/lib/apiState";

export async function GET(
  request: NextRequest,
  {
    params,
  }: {
    params: Promise<{
      id: string;
    }>;
  }
) {
  const startTime = Date.now();
  const { id } = await params;
  const userId = parseInt(id, 10);

  // Get client identifier for rate limiting
  const clientId = request.headers.get("x-forwarded-for") || "anonymous";

  // Check rate limit
  if (!rateLimiter.tryConsume(clientId)) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded. Please try again later.",
      },
      {
        status: 429,
      }
    );
  }

  // Validate user ID
  if (isNaN(userId)) {
    return NextResponse.json(
      {
        error: "Invalid user ID. Must be a number.",
      },
      {
        status: 400,
      }
    );
  }

  try {
    // Check cache first
    const cachedUser = userCache.get(`user:${userId}`);

    if (cachedUser) {
      const responseTime = Date.now() - startTime;

      addResponseTime(responseTime);

      return NextResponse.json({
        user: cachedUser,
        cached: true,
        responseTime: `${responseTime}ms`,
      });
    }

    // Use queue to handle concurrent requests for the same user
    const user = await requestQueue.enqueue(`user:${userId}`, () =>
      fetchUserFromDB(userId)
    );

    if (!user) {
      return NextResponse.json(
        {
          error: `User with ID ${userId} not found.`,
        },
        {
          status: 404,
        }
      );
    }

    // Cache the result
    userCache.set(`user:${userId}`, user);

    const responseTime = Date.now() - startTime;
    addResponseTime(responseTime);

    return NextResponse.json({
      user,
      cached: false,
      responseTime: `${responseTime}ms`,
    });
  } catch (error) {
    console.error(`Failed to fetch user ${userId} from database`, error);

    return NextResponse.json(
      {
        error: "Internal server error occurred.",
      },
      {
        status: 500,
      }
    );
  }
}
