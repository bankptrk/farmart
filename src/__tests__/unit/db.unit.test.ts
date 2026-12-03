import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  getDb,
  mapProductRow,
  mapReviewRow,
  resetDbForTesting,
  type ProductReviewRow,
  type ProductRow,
} from "@/lib/db";
import { seedDatabase } from "../helpers/seed-test-db";

describe("Database Layer Unit Tests", () => {
  beforeEach(() => {
    process.env.FARMART_DB_PATH = ":memory:";
    resetDbForTesting();
  });

  afterEach(() => {
    resetDbForTesting();
    delete process.env.FARMART_DB_PATH;
  });

  describe("mapProductRow()", () => {
    it("maps all populated fields and converts in_stock=1 to true", () => {
      const row: ProductRow = {
        id: "prod-1",
        name: "Organic Strawberries",
        brand: "Green Harvest",
        price: 8.5,
        old_price: 11.0,
        discount: "-23%",
        image: "https://example.com/strawberries.jpg",
        rating: 5,
        reviews: 48,
        category: "Fruits & Vegetables",
        in_stock: 1,
        unit: "500g pack",
        description: "Sweet handpicked berries",
        sold_count: 84,
        total_stock: 120,
        badge: "FRESH",
        in_catalog: 1,
        is_top_saver: 0,
        is_top_saver_featured: 0,
        is_best_seller: 0,
        is_best_seller_featured: 0,
        is_just_landing: 0,
        sort_order: 1,
      };

      expect(mapProductRow(row)).toEqual({
        id: "prod-1",
        name: "Organic Strawberries",
        brand: "Green Harvest",
        price: 8.5,
        oldPrice: 11.0,
        discount: "-23%",
        image: "https://example.com/strawberries.jpg",
        rating: 5,
        reviews: 48,
        category: "Fruits & Vegetables",
        inStock: true,
        unit: "500g pack",
        description: "Sweet handpicked berries",
        soldCount: 84,
        totalStock: 120,
        badge: "FRESH",
      });
    });

    it("omits null optional fields and converts in_stock=0 to false", () => {
      const row: ProductRow = {
        id: "prod-out",
        name: "Sold Out Lamb Chops",
        brand: "Farmart",
        price: 14.2,
        old_price: null,
        discount: null,
        image: "https://example.com/lamb.jpg",
        rating: 5,
        reviews: 21,
        category: "Raw Meats",
        in_stock: 0,
        unit: null,
        description: null,
        sold_count: null,
        total_stock: null,
        badge: null,
        in_catalog: 1,
        is_top_saver: 0,
        is_top_saver_featured: 0,
        is_best_seller: 0,
        is_best_seller_featured: 0,
        is_just_landing: 0,
        sort_order: 21,
      };

      const mapped = mapProductRow(row);
      expect(mapped.inStock).toBe(false);
      expect("oldPrice" in mapped).toBe(false);
      expect("discount" in mapped).toBe(false);
      expect("unit" in mapped).toBe(false);
      expect("description" in mapped).toBe(false);
      expect("soldCount" in mapped).toBe(false);
      expect("totalStock" in mapped).toBe(false);
      expect("badge" in mapped).toBe(false);
    });
  });

  describe("mapReviewRow()", () => {
    it("maps database review columns to API Review shape", () => {
      const row: ProductReviewRow = {
        id: "rev-101",
        product_id: "prod-1",
        user_id: "usr-001",
        author_name: "Eleanor Vance",
        rating: 5,
        comment: "Incredible freshness!",
        verified: 1,
        created_at: "2026-11-28T09:15:00.000Z",
      };

      expect(mapReviewRow(row)).toEqual({
        id: "rev-101",
        productId: "prod-1",
        authorName: "Eleanor Vance",
        rating: 5,
        comment: "Incredible freshness!",
        verified: true,
        createdAt: "2026-11-28T09:15:00.000Z",
      });
    });
  });

  describe("getDb() schema initialization & skill seeding", () => {
    it("creates all 12 tables and query indexes without implicit seed data", () => {
      const db = getDb();

      const tables = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
        )
        .all()
        .map((r) => String(r.name));

      expect(tables).toEqual([
        "brand_offers",
        "cart_items",
        "categories",
        "deal_campaigns",
        "hero_slides",
        "newsletter_subscribers",
        "product_reviews",
        "products",
        "promo_banners",
        "recently_viewed",
        "users",
        "wishlist_items",
      ]);

      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='index' AND name LIKE 'idx_%' ORDER BY name"
        )
        .all()
        .map((r) => String(r.name));

      expect(indexes).toEqual([
        "idx_cart_items_owner",
        "idx_product_reviews_product_id",
        "idx_products_brand",
        "idx_products_category",
        "idx_products_name",
        "idx_products_price",
        "idx_recently_viewed_owner_time",
        "idx_wishlist_items_owner",
      ]);

      const productCount = Number(
        (db.prepare("SELECT COUNT(*) as c FROM products").get() as { c: number }).c
      );
      expect(productCount).toBe(0);
    });

    it("seeds expected record counts idempotently via onboard-seed-data skill", () => {
      const db1 = getDb();
      const db2 = getDb();
      expect(db1).toBe(db2);

      expect(seedDatabase(db1)).toBe(true);
      expect(seedDatabase(db1)).toBe(false);

      const countOf = (sql: string) =>
        Number((db1.prepare(sql).get() as { c: number }).c);

      expect(countOf("SELECT COUNT(*) as c FROM hero_slides")).toBe(2);
      expect(countOf("SELECT COUNT(*) as c FROM promo_banners")).toBe(1);
      expect(countOf("SELECT COUNT(*) as c FROM categories")).toBe(8);
      expect(countOf("SELECT COUNT(*) as c FROM brand_offers")).toBe(4);
      expect(countOf("SELECT COUNT(*) as c FROM products")).toBe(41);
      expect(countOf("SELECT COUNT(*) as c FROM products WHERE in_catalog = 1")).toBe(41);
      expect(countOf("SELECT COUNT(*) as c FROM deal_campaigns")).toBe(1);
      expect(countOf("SELECT COUNT(*) as c FROM product_reviews")).toBe(6);
    });
  });
});
