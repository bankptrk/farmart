import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(request: NextRequest) {
  let body: { email?: string; password?: string; confirmPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const confirmPassword = body.confirmPassword ?? "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "INVALID_EMAIL", message: "Please provide a valid email address." },
      { status: 400 }
    );
  }

  if (password.length < 6) {
    return NextResponse.json(
      {
        error: "WEAK_PASSWORD",
        message: "Password must be at least 6 characters long.",
      },
      { status: 400 }
    );
  }

  if (password !== confirmPassword) {
    return NextResponse.json(
      {
        error: "PASSWORD_MISMATCH",
        message: "Passwords do not match.",
      },
      { status: 400 }
    );
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM users WHERE email = ? LIMIT 1")
    .get(email) as { id: string } | undefined;

  if (existing) {
    return NextResponse.json(
      {
        error: "EMAIL_EXISTS",
        message: "This email is already registered.",
      },
      { status: 409 }
    );
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  const passwordHash = `${salt}:${derivedKey}`;
  const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
  const voucherCode = "WELCOME15";
  const createdAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO users (id, email, password_hash, voucher_code, created_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, email, passwordHash, voucherCode, createdAt);

  return NextResponse.json(
    {
      user: { id, email, createdAt },
      voucherCode,
      message: `15% discount voucher (${voucherCode}) sent to ${email}.`,
    },
    { status: 201 }
  );
}
