import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const user = getAuthenticatedUser(request);

  if (!user) {
    return NextResponse.json(
      {
        error: "UNAUTHORIZED",
        message: "Missing or invalid bearer token.",
      },
      { status: 401 }
    );
  }

  return NextResponse.json(user);
}
