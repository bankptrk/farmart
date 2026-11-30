import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { getDb, resetDbForTesting } from "@/lib/db";
import { POST as registerMember } from "@/app/api/auth/register/route";
import { POST as subscribeNewsletter } from "@/app/api/newsletter/subscribe/route";

function makeJsonPost(url: string, body: unknown) {
  return new NextRequest(`http://localhost:3000${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("Auth & Newsletter API Integration Tests", () => {
  beforeEach(() => {
    process.env.FARMART_DB_PATH = ":memory:";
    resetDbForTesting();
  });

  afterEach(() => {
    resetDbForTesting();
    delete process.env.FARMART_DB_PATH;
  });

  describe("POST /api/auth/register", () => {
    it("creates user in SQLite with salted scrypt password hash and returns WELCOME15 voucher", async () => {
      const res = await registerMember(
        makeJsonPost("/api/auth/register", {
          email: "NewMember@Example.com",
          password: "secretPassword123",
          confirmPassword: "secretPassword123",
        })
      );

      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.user.email).toBe("newmember@example.com");
      expect(data.user.id).toMatch(/^usr-/);
      expect(data.voucherCode).toBe("WELCOME15");

      // Verify persisted row in SQLite and ensure password is NOT stored in plaintext
      const db = getDb();
      const row = db
        .prepare("SELECT email, password_hash, voucher_code FROM users WHERE email = ?")
        .get("newmember@example.com") as
        | { email: string; password_hash: string; voucher_code: string }
        | undefined;

      expect(row).toBeDefined();
      expect(row?.voucher_code).toBe("WELCOME15");
      expect(row?.password_hash).not.toContain("secretPassword123");
      expect(row?.password_hash.split(":")).toHaveLength(2);
    });

    it("returns 409 EMAIL_EXISTS on duplicate registration", async () => {
      const payload = {
        email: "dup@example.com",
        password: "password123",
        confirmPassword: "password123",
      };
      const first = await registerMember(makeJsonPost("/api/auth/register", payload));
      expect(first.status).toBe(201);

      const second = await registerMember(makeJsonPost("/api/auth/register", payload));
      expect(second.status).toBe(409);
      const err = await second.json();
      expect(err.error).toBe("EMAIL_EXISTS");
    });

    it("validates email format, password length, password match, and JSON syntax", async () => {
      const badEmail = await registerMember(
        makeJsonPost("/api/auth/register", {
          email: "not-an-email",
          password: "password123",
          confirmPassword: "password123",
        })
      );
      expect(badEmail.status).toBe(400);
      expect((await badEmail.json()).error).toBe("INVALID_EMAIL");

      const weakPass = await registerMember(
        makeJsonPost("/api/auth/register", {
          email: "a@b.com",
          password: "123",
          confirmPassword: "123",
        })
      );
      expect(weakPass.status).toBe(400);
      expect((await weakPass.json()).error).toBe("WEAK_PASSWORD");

      const mismatch = await registerMember(
        makeJsonPost("/api/auth/register", {
          email: "a@b.com",
          password: "password123",
          confirmPassword: "different123",
        })
      );
      expect(mismatch.status).toBe(400);
      expect((await mismatch.json()).error).toBe("PASSWORD_MISMATCH");

      const badJson = await registerMember(
        new NextRequest("http://localhost:3000/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{invalid-json",
        })
      );
      expect(badJson.status).toBe(400);
      expect((await badJson.json()).error).toBe("INVALID_JSON");
    });
  });

  describe("POST /api/newsletter/subscribe", () => {
    it("persists subscriber in SQLite and returns NEWSLETTER10 coupon", async () => {
      const res = await subscribeNewsletter(
        makeJsonPost("/api/newsletter/subscribe", {
          email: "Shopper@Farmart.com",
        })
      );

      expect(res.status).toBe(201);
      expect(await res.json()).toEqual({
        subscribed: true,
        email: "shopper@farmart.com",
        couponCode: "NEWSLETTER10",
      });

      const db = getDb();
      const row = db
        .prepare("SELECT email, coupon_code FROM newsletter_subscribers WHERE email = ?")
        .get("shopper@farmart.com") as { email: string; coupon_code: string } | undefined;
      expect(row).toEqual({
        email: "shopper@farmart.com",
        coupon_code: "NEWSLETTER10",
      });
    });

    it("handles repeated subscription idempotently without duplicate rows", async () => {
      await subscribeNewsletter(
        makeJsonPost("/api/newsletter/subscribe", { email: "repeat@farmart.com" })
      );
      const second = await subscribeNewsletter(
        makeJsonPost("/api/newsletter/subscribe", { email: "repeat@farmart.com" })
      );
      expect(second.status).toBe(201);

      const db = getDb();
      const countRow = db
        .prepare("SELECT COUNT(*) as c FROM newsletter_subscribers WHERE email = ?")
        .get("repeat@farmart.com") as { c: number };
      expect(countRow.c).toBe(1);
    });

    it("rejects invalid email and invalid JSON with 400", async () => {
      const badEmail = await subscribeNewsletter(
        makeJsonPost("/api/newsletter/subscribe", { email: "invalid" })
      );
      expect(badEmail.status).toBe(400);
      expect((await badEmail.json()).error).toBe("INVALID_EMAIL");

      const badJson = await subscribeNewsletter(
        new NextRequest("http://localhost:3000/api/newsletter/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "not-json",
        })
      );
      expect(badJson.status).toBe(400);
      expect((await badJson.json()).error).toBe("INVALID_JSON");
    });
  });
});
