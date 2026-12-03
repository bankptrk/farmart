import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { signAccessToken, verifyPassword } from "@/lib/auth";

export async function POST(request: NextRequest) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json(
      {
        error: "INVALID_CREDENTIALS",
        message: "Email and password are required.",
      },
      { status: 401 }
    );
  }

  const db = getDb();
  const user = db
    .prepare(
      "SELECT id, email, password_hash, created_at FROM users WHERE email = ? LIMIT 1"
    )
    .get(email) as
    | { id: string; email: string; password_hash: string; created_at: string }
    | undefined;

  if (!user || !verifyPassword(password, user.password_hash)) {
    return NextResponse.json(
      {
        error: "INVALID_CREDENTIALS",
        message: "Invalid email or password.",
      },
      { status: 401 }
    );
  }

  const accessToken = signAccessToken({ id: user.id, email: user.email });

  return NextResponse.json({
    accessToken,
    user: {
      id: user.id,
      email: user.email,
      createdAt: user.created_at,
    },
  });
}
