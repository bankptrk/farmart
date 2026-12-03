import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { resetDbForTesting } from "@/lib/db";
import { seedTestDb } from "../helpers/seed-test-db";
import { GET as getProductById } from "@/app/api/products/[id]/route";
import { GET as getRelatedProducts } from "@/app/api/products/[id]/related/route";
import { GET as getProductBundle } from "@/app/api/products/[id]/bundle/route";
import {
  GET as listProductReviews,
  POST as createProductReview,
} from "@/app/api/products/[id]/reviews/route";
import { POST as registerMember } from "@/app/api/auth/register/route";
import { POST as loginMember } from "@/app/api/auth/login/route";
import type { Product } from "@/types/product";

function makeReq(url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) {
  return new NextRequest(`http://localhost:3000${url}`, init);
}

describe("Product Detail, Related, Bundle & Reviews API Integration Tests", () => {
  beforeEach(() => {
    process.env.FARMART_DB_PATH = ":memory:";
    resetDbForTesting();
    seedTestDb();
  });

  afterEach(() => {
    resetDbForTesting();
    delete process.env.FARMART_DB_PATH;
  });

  describe("GET /api/products/[id] (Full ProductDetail payload)", () => {
    it("returns galleryImages, highlights, nutritionPer100g, specifications, relatedProducts, and bundleItem", async () => {
      const res = await getProductById(makeReq("/api/products/prod-3"), {
        params: Promise.resolve({ id: "prod-3" }),
      });
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.id).toBe("prod-3");
      expect(data.galleryImages.length).toBeGreaterThanOrEqual(4);
      expect(data.highlights.length).toBeGreaterThanOrEqual(3);
      expect(data.nutritionPer100g).toMatchObject({
        energy: expect.any(String),
        protein: expect.any(String),
      });
      expect(data.specifications).toMatchObject({
        storageTemp: "-18°C (Deep Frozen)",
        deliveryWindow: expect.any(String),
      });
      expect(Array.isArray(data.relatedProducts)).toBe(true);
      expect(data.bundleItem).toBeTruthy();
    });
  });

  describe("GET /api/products/[id]/related", () => {
    it("returns related products excluding self and respects limit", async () => {
      const res = await getRelatedProducts(
        makeReq("/api/products/prod-1/related?limit=3"),
        { params: Promise.resolve({ id: "prod-1" }) }
      );
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.items).toHaveLength(3);
      for (const item of data.items as Product[]) {
        expect(item.id).not.toBe("prod-1");
        expect(
          item.category === "Fruits & Vegetables" || item.brand === "Green Harvest"
        ).toBe(true);
      }
    });

    it("returns 404 when product does not exist", async () => {
      const res = await getRelatedProducts(
        makeReq("/api/products/unknown-id/related"),
        { params: Promise.resolve({ id: "unknown-id" }) }
      );
      expect(res.status).toBe(404);
      expect((await res.json()).error).toBe("NOT_FOUND");
    });
  });

  describe("GET /api/products/[id]/bundle", () => {
    it("returns primaryProduct, companionProduct from another category, and exact comboPrice", async () => {
      const res = await getProductBundle(makeReq("/api/products/prod-1/bundle"), {
        params: Promise.resolve({ id: "prod-1" }),
      });
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.primaryProduct.id).toBe("prod-1");
      expect(data.companionProduct.id).not.toBe("prod-1");
      expect(data.companionProduct.category).not.toBe(data.primaryProduct.category);
      expect(data.comboPrice).toBe(
        Number((data.primaryProduct.price + data.companionProduct.price).toFixed(2))
      );
    });

    it("returns 404 when product does not exist", async () => {
      const res = await getProductBundle(makeReq("/api/products/missing/bundle"), {
        params: Promise.resolve({ id: "missing" }),
      });
      expect(res.status).toBe(404);
    });
  });

  describe("GET & POST /api/products/[id]/reviews", () => {
    it("lists seeded reviews with aggregate rating, distribution, and pagination", async () => {
      const res = await listProductReviews(
        makeReq("/api/products/prod-1/reviews?page=1&limit=2"),
        { params: Promise.resolve({ id: "prod-1" }) }
      );
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.totalReviews).toBe(3);
      expect(data.averageRating).toBe(4.7);
      expect(data.distribution["5"]).toBe(67);
      expect(data.distribution["4"]).toBe(33);
      expect(data.items).toHaveLength(2);
      expect(data.pagination).toEqual({
        page: 1,
        limit: 2,
        totalItems: 3,
        totalPages: 2,
      });
    });

    it("submits a new review (guest and authenticated), persists to SQLite, and updates product aggregates", async () => {
      // Guest review
      const guestRes = await createProductReview(
        makeReq("/api/products/prod-2/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rating: 4,
            comment: "Crisp crust and fresh sourdough flavor!",
            authorName: "Alice Guest",
          }),
        }),
        { params: Promise.resolve({ id: "prod-2" }) }
      );
      expect(guestRes.status).toBe(201);
      const guestReview = await guestRes.json();
      expect(guestReview).toMatchObject({
        productId: "prod-2",
        authorName: "Alice Guest",
        rating: 4,
        verified: false,
      });

      // Authenticated member review
      await registerMember(
        makeReq("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "jane.doe@example.com",
            password: "Password123!",
            confirmPassword: "Password123!",
          }),
        })
      );
      const loginData = await (
        await loginMember(
          makeReq("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: "jane.doe@example.com",
              password: "Password123!",
            }),
          })
        )
      ).json();

      const authRes = await createProductReview(
        makeReq("/api/products/prod-2/reviews", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${loginData.accessToken}`,
          },
          body: JSON.stringify({
            rating: 5,
            comment: "Delivered warm and packaged cleanly!",
          }),
        }),
        { params: Promise.resolve({ id: "prod-2" }) }
      );
      expect(authRes.status).toBe(201);
      const authReview = await authRes.json();
      expect(authReview).toMatchObject({
        productId: "prod-2",
        authorName: "Jane Doe",
        rating: 5,
        verified: true,
      });

      // Check updated product rating & review count
      const prodData = await (
        await getProductById(makeReq("/api/products/prod-2"), {
          params: Promise.resolve({ id: "prod-2" }),
        })
      ).json();
      expect(prodData.reviews).toBe(2);
      expect(prodData.rating).toBe(4.5);
    });

    it("validates review payload and returns 400/404 for bad input or unknown product", async () => {
      const badRating = await createProductReview(
        makeReq("/api/products/prod-1/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rating: 6, comment: "Too high rating value" }),
        }),
        { params: Promise.resolve({ id: "prod-1" }) }
      );
      expect(badRating.status).toBe(400);
      expect((await badRating.json()).error).toBe("INVALID_RATING");

      const shortComment = await createProductReview(
        makeReq("/api/products/prod-1/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rating: 5, comment: "Hi" }),
        }),
        { params: Promise.resolve({ id: "prod-1" }) }
      );
      expect(shortComment.status).toBe(400);
      expect((await shortComment.json()).error).toBe("INVALID_COMMENT");

      const missing = await listProductReviews(
        makeReq("/api/products/missing/reviews"),
        { params: Promise.resolve({ id: "missing" }) }
      );
      expect(missing.status).toBe(404);
    });
  });
});
