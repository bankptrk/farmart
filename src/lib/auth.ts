import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { getDb } from "@/lib/db";

const DEFAULT_JWT_SECRET = "farmart-dev-jwt-secret-change-in-prod";
const DEFAULT_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AccessTokenPayload {
  sub: string;
  email: string;
  iat: number;
  exp: number;
}

export interface UserProfile {
  id: string;
  email: string;
  createdAt: string;
}

function getJwtSecret(): string {
  return process.env.FARMART_JWT_SECRET || DEFAULT_JWT_SECRET;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + padding, "base64").toString("utf8");
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const expected = Buffer.from(keyHex, "hex");
  if (expected.length === 0) return false;

  const derived = crypto.scryptSync(password, salt, expected.length);
  if (derived.length !== expected.length) return false;

  return crypto.timingSafeEqual(derived, expected);
}

export function signAccessToken(
  user: { id: string; email: string },
  expiresInSeconds = DEFAULT_TOKEN_TTL_SECONDS
): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      iat: now,
      exp: now + expiresInSeconds,
    })
  );
  const signingInput = `${header}.${payload}`;
  const signature = base64UrlEncode(
    crypto.createHmac("sha256", getJwtSecret()).update(signingInput).digest()
  );
  return `${signingInput}.${signature}`;
}

export function verifyAccessToken(token: string): AccessTokenPayload | null {
  const segments = token.split(".");
  if (segments.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = segments;
  if (!headerB64 || !payloadB64 || !signatureB64) return null;

  const signingInput = `${headerB64}.${payloadB64}`;
  const expectedSig = base64UrlEncode(
    crypto.createHmac("sha256", getJwtSecret()).update(signingInput).digest()
  );

  const actualBuf = Buffer.from(signatureB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const header = JSON.parse(base64UrlDecode(headerB64)) as { alg?: string };
    if (header.alg !== "HS256") return null;

    const payload = JSON.parse(base64UrlDecode(payloadB64)) as Partial<AccessTokenPayload>;
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.iat !== "number" ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp <= now) {
      return null;
    }

    return payload as AccessTokenPayload;
  } catch {
    return null;
  }
}

export function normalizeEmail(input: unknown): string {
  return typeof input === "string" ? input.trim().toLowerCase() : "";
}

export function isValidEmail(email: string): boolean {
  return Boolean(email) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export type ValidateRegistrationResult =
  | {
      ok: true;
      email: string;
      password: string;
    }
  | {
      ok: false;
      error: "INVALID_EMAIL" | "WEAK_PASSWORD" | "PASSWORD_MISMATCH";
      message: string;
    };

export function validateRegistrationInput(body: {
  email?: unknown;
  password?: unknown;
  confirmPassword?: unknown;
}): ValidateRegistrationResult {
  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  if (!isValidEmail(email)) {
    return {
      ok: false,
      error: "INVALID_EMAIL",
      message: "Please provide a valid email address.",
    };
  }

  if (password.length < 6) {
    return {
      ok: false,
      error: "WEAK_PASSWORD",
      message: "Password must be at least 6 characters long.",
    };
  }

  if (password !== confirmPassword) {
    return {
      ok: false,
      error: "PASSWORD_MISMATCH",
      message: "Passwords do not match.",
    };
  }

  return { ok: true, email, password };
}

export function extractBearerTokenFromHeader(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export function getBearerToken(request: NextRequest): string | null {
  return extractBearerTokenFromHeader(request.headers.get("authorization"));
}

export function getAuthenticatedUser(request: NextRequest): UserProfile | null {
  const token = getBearerToken(request);
  if (!token) return null;

  const payload = verifyAccessToken(token);
  if (!payload) return null;

  const db = getDb();
  const row = db
    .prepare("SELECT id, email, created_at FROM users WHERE id = ? LIMIT 1")
    .get(payload.sub) as { id: string; email: string; created_at: string } | undefined;

  if (!row) return null;

  return {
    id: row.id,
    email: row.email,
    createdAt: row.created_at,
  };
}

export function resolveOwnerKeyFromInputs(
  userId: string | null,
  headerSession?: string | null,
  cookieSession?: string | null
): string {
  if (userId) {
    return userId;
  }

  const trimmedHeader = headerSession?.trim();
  if (trimmedHeader) {
    return `session:${trimmedHeader.slice(0, 64)}`;
  }

  const trimmedCookie = cookieSession?.trim();
  if (trimmedCookie) {
    return `session:${trimmedCookie.slice(0, 64)}`;
  }

  return "guest";
}

export function resolveOwnerKey(request: NextRequest): string {
  const user = getAuthenticatedUser(request);
  return resolveOwnerKeyFromInputs(
    user?.id ?? null,
    request.headers.get("x-session-id"),
    request.cookies.get("farmart_session")?.value
  );
}
