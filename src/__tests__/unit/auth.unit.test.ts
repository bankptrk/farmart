import { describe, it, expect } from "vitest";
import {
  hashPassword,
  verifyPassword,
  signAccessToken,
  verifyAccessToken,
  extractBearerTokenFromHeader,
  resolveOwnerKeyFromInputs,
  normalizeEmail,
  isValidEmail,
  validateRegistrationInput,
} from "@/lib/auth";

describe("Auth & Validation Unit Tests (Pure Functions)", () => {
  describe("hashPassword() & verifyPassword()", () => {
    it("hashes password with random salt and verifies correctly", () => {
      const hash1 = hashPassword("StrongPass123!");
      const hash2 = hashPassword("StrongPass123!");

      expect(hash1).not.toBe(hash2);
      expect(hash1.split(":")).toHaveLength(2);
      expect(verifyPassword("StrongPass123!", hash1)).toBe(true);
      expect(verifyPassword("WrongPass!", hash1)).toBe(false);
      expect(verifyPassword("StrongPass123!", "malformed-hash")).toBe(false);
    });
  });

  describe("signAccessToken() & verifyAccessToken()", () => {
    it("signs and verifies a valid HS256 JWT offline", () => {
      const token = signAccessToken({
        id: "usr-12345678",
        email: "member@example.com",
      });

      const payload = verifyAccessToken(token);
      expect(payload).not.toBeNull();
      expect(payload?.sub).toBe("usr-12345678");
      expect(payload?.email).toBe("member@example.com");
      expect(payload!.exp).toBeGreaterThan(payload!.iat);
    });

    it("rejects tampered, malformed, and expired tokens", () => {
      const token = signAccessToken({
        id: "usr-12345678",
        email: "member@example.com",
      });
      const parts = token.split(".");
      const tampered = `${parts[0]}.${parts[1]}.invalid_signature`;

      expect(verifyAccessToken(tampered)).toBeNull();
      expect(verifyAccessToken("not.a.valid.jwt.token")).toBeNull();
      expect(verifyAccessToken("")).toBeNull();

      const expired = signAccessToken(
        { id: "usr-12345678", email: "member@example.com" },
        -10
      );
      expect(verifyAccessToken(expired)).toBeNull();
    });
  });

  describe("extractBearerTokenFromHeader()", () => {
    it("extracts token from valid Bearer headers case-insensitively", () => {
      expect(extractBearerTokenFromHeader("Bearer abc.def.ghi")).toBe("abc.def.ghi");
      expect(extractBearerTokenFromHeader("bearer   my-token  ")).toBe("my-token");
    });

    it("returns null for missing or non-Bearer headers", () => {
      expect(extractBearerTokenFromHeader(null)).toBeNull();
      expect(extractBearerTokenFromHeader("")).toBeNull();
      expect(extractBearerTokenFromHeader("Basic dXNlcjpwYXNz")).toBeNull();
    });
  });

  describe("resolveOwnerKeyFromInputs()", () => {
    it("prioritizes authenticated userId over session header, cookie, and guest fallback", () => {
      expect(resolveOwnerKeyFromInputs("usr-1", "hdr-1", "ck-1")).toBe("usr-1");
      expect(resolveOwnerKeyFromInputs(null, "hdr-1", "ck-1")).toBe("session:hdr-1");
      expect(resolveOwnerKeyFromInputs(null, "   ", "ck-1")).toBe("session:ck-1");
      expect(resolveOwnerKeyFromInputs(null, null, null)).toBe("guest");
    });

    it("truncates overly long session identifiers to 64 chars", () => {
      const longId = "a".repeat(100);
      expect(resolveOwnerKeyFromInputs(null, longId, null)).toBe(
        `session:${"a".repeat(64)}`
      );
    });
  });

  describe("normalizeEmail(), isValidEmail(), & validateRegistrationInput()", () => {
    it("normalizes and validates email addresses", () => {
      expect(normalizeEmail("  Shopper@Farmart.COM ")).toBe("shopper@farmart.com");
      expect(normalizeEmail(12345)).toBe("");
      expect(isValidEmail("shopper@farmart.com")).toBe(true);
      expect(isValidEmail("invalid-email")).toBe(false);
      expect(isValidEmail("")).toBe(false);
    });

    it("validates registration payloads for email, password strength, and confirmation", () => {
      expect(
        validateRegistrationInput({
          email: "User@Example.com",
          password: "Password123",
          confirmPassword: "Password123",
        })
      ).toEqual({
        ok: true,
        email: "user@example.com",
        password: "Password123",
      });

      expect(
        validateRegistrationInput({
          email: "bad",
          password: "Password123",
          confirmPassword: "Password123",
        })
      ).toMatchObject({ ok: false, error: "INVALID_EMAIL" });

      expect(
        validateRegistrationInput({
          email: "user@example.com",
          password: "123",
          confirmPassword: "123",
        })
      ).toMatchObject({ ok: false, error: "WEAK_PASSWORD" });

      expect(
        validateRegistrationInput({
          email: "user@example.com",
          password: "Password123",
          confirmPassword: "Different123",
        })
      ).toMatchObject({ ok: false, error: "PASSWORD_MISMATCH" });
    });
  });
});
