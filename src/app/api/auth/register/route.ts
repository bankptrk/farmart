import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { hashPassword, validateRegistrationInput } from "@/lib/auth";

export async function POST(request: NextRequest) {
  let body: { email?: unknown; password?: unknown; confirmPassword?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const validated = validateRegistrationInput(body);
  if (!validated.ok) {
    return NextResponse.json(
      { error: validated.error, message: validated.message },
      { status: 400 }
    );
  }

  const { email, password } = validated;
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

  const passwordHash = hashPassword(password);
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
