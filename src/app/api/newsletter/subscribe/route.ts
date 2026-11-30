import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(request: NextRequest) {
  let body: { email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const email = (body.email ?? "").trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "INVALID_EMAIL", message: "Please provide a valid email address." },
      { status: 400 }
    );
  }

  const db = getDb();
  const couponCode = "NEWSLETTER10";
  const createdAt = new Date().toISOString();

  db.prepare(
    `INSERT OR IGNORE INTO newsletter_subscribers (email, coupon_code, created_at)
     VALUES (?, ?, ?)`
  ).run(email, couponCode, createdAt);

  return NextResponse.json(
    {
      subscribed: true,
      email,
      couponCode,
    },
    { status: 201 }
  );
}
