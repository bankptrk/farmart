import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { getDb, resetDbForTesting } from "@/lib/db";
import { seedTestDb } from "../helpers/seed-test-db";
import { POST as registerMember } from "@/app/api/auth/register/route";
import { POST as loginMember } from "@/app/api/auth/login/route";
import { GET as getCurrentMember } from "@/app/api/auth/me/route";
import {
  GET as getRecentlyViewed,
  POST as recordRecentlyViewed,
} from "@/app/api/users/me/recently-viewed/route";
import { POST as subscribeNewsletter } from "@/app/api/newsletter/subscribe/route";
import type { Product } from "@/types/product";

function makeJsonPost(url: string, body: unknown, headers?: Record<string, string>) {
  return new NextRequest(`http://localhost:3000${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

describe("Auth & Newsletter API Integration Tests", () => {
  beforeEach(() => {
    process.env.FARMART_DB_PATH = ":memory:";
    resetDbForTesting();
    seedTestDb();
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

  describe("POST /api/auth/login & GET /api/auth/me", () => {
    it("authenticates a registered member, issues a JWT, and resolves GET /api/auth/me", async () => {
      const regRes = await registerMember(
        makeJsonPost("/api/auth/register", {
          email: "member@farmart.com",
          password: "StrongPassword123!",
          confirmPassword: "StrongPassword123!",
        })
      );
      expect(regRes.status).toBe(201);
      const registered = await regRes.json();

      const loginRes = await loginMember(
        makeJsonPost("/api/auth/login", {
          email: "MEMBER@farmart.com",
          password: "StrongPassword123!",
        })
      );
      expect(loginRes.status).toBe(200);
      const loginData = await loginRes.json();
      expect(typeof loginData.accessToken).toBe("string");
      expect(loginData.accessToken.split(".")).toHaveLength(3);
      expect(loginData.user).toEqual(registered.user);

      const meRes = await getCurrentMember(
        new NextRequest("http://localhost:3000/api/auth/me", {
          headers: { Authorization: `Bearer ${loginData.accessToken}` },
        })
      );
      expect(meRes.status).toBe(200);
      expect(await meRes.json()).toEqual(registered.user);
    });

    it("returns 401 on wrong password, unknown email, or missing/invalid bearer token", async () => {
      await registerMember(
        makeJsonPost("/api/auth/register", {
          email: "real@farmart.com",
          password: "RightPassword1!",
          confirmPassword: "RightPassword1!",
        })
      );

      const wrongPass = await loginMember(
        makeJsonPost("/api/auth/login", {
          email: "real@farmart.com",
          password: "WrongPassword!",
        })
      );
      expect(wrongPass.status).toBe(401);
      expect((await wrongPass.json()).error).toBe("INVALID_CREDENTIALS");

      const noAuth = await getCurrentMember(
        new NextRequest("http://localhost:3000/api/auth/me")
      );
      expect(noAuth.status).toBe(401);

      const badToken = await getCurrentMember(
        new NextRequest("http://localhost:3000/api/auth/me", {
          headers: { Authorization: "Bearer invalid.jwt.token" },
        })
      );
      expect(badToken.status).toBe(401);
    });
  });

  describe("GET & POST /api/users/me/recently-viewed", () => {
    it("records product views (204) and returns them ordered most recent first without duplicates", async () => {
      const headers = { "x-session-id": "recent-session-1" };

      const r1 = await recordRecentlyViewed(
        makeJsonPost("/api/users/me/recently-viewed", { productId: "prod-1" }, headers)
      );
      expect(r1.status).toBe(204);

      const r2 = await recordRecentlyViewed(
        makeJsonPost("/api/users/me/recently-viewed", { productId: "prod-3" }, headers)
      );
      expect(r2.status).toBe(204);

      // Re-view prod-1 later so it moves to the top
      await new Promise((resolve) => setTimeout(resolve, 10));
      const r3 = await recordRecentlyViewed(
        makeJsonPost("/api/users/me/recently-viewed", { productId: "prod-1" }, headers)
      );
      expect(r3.status).toBe(204);

      const listRes = await getRecentlyViewed(
        new NextRequest("http://localhost:3000/api/users/me/recently-viewed", {
          headers,
        })
      );
      expect(listRes.status).toBe(200);
      const data = await listRes.json();
      expect(data.items.map((p: Product) => p.id)).toEqual(["prod-1", "prod-3"]);
    });

    it("returns 400 for missing productId and 404 for unknown product", async () => {
      const bad = await recordRecentlyViewed(
        makeJsonPost("/api/users/me/recently-viewed", { productId: "" })
      );
      expect(bad.status).toBe(400);

      const missing = await recordRecentlyViewed(
        makeJsonPost("/api/users/me/recently-viewed", { productId: "unknown-999" })
      );
      expect(missing.status).toBe(404);
    });
  });
});
