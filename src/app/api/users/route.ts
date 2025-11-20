import { NextRequest, NextResponse } from "next/server";
import { mockUsers, userCache, rateLimiter } from "@/lib/apiState";

export async function POST(request: NextRequest) {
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

  try {
    const body = await request.json();
    const { name, email } = body;

    // Validate input
    if (!name || !email) {
      return NextResponse.json(
        {
          error: "Name and email are required.",
        },
        {
          status: 400,
        }
      );
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return NextResponse.json(
        {
          error: "Invalid email format.",
        },
        {
          status: 400,
        }
      );
    }

    // Generate new user ID
    const existingIds = Object.keys(mockUsers).map(Number);
    const newId = existingIds.length > 0 ? Math.max(...existingIds) + 1 : 1;

    // Create new user
    const newUser = {
      id: newId,
      name,
      email,
    };

    // Add to mock database
    mockUsers[newId] = newUser;

    // Cache the new user
    userCache.set(`user:${newId}`, newUser);

    return NextResponse.json(
      {
        message: "User created successfully.",
        user: newUser,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error("Failed to handle /api/users POST request", error);
    return NextResponse.json(
      {
        error: "Invalid request body. Expected JSON with name and email.",
      },
      {
        status: 400,
      }
    );
  }
}
