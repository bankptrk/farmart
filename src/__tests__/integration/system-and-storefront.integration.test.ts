import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { resetDbForTesting } from "@/lib/db";
import { seedTestDb } from "../helpers/seed-test-db";
import { GET as getHello } from "@/app/api/hello/route";
import { GET as getDocs } from "@/app/api/docs/route";
import { GET as getBanners } from "@/app/api/storefront/banners/route";
import { GET as getCategories } from "@/app/api/categories/route";
import { GET as getBrands } from "@/app/api/brands/route";
import { GET as getBrandOffers } from "@/app/api/brands/offers/route";
import { GET as getTopSavers } from "@/app/api/deals/top-savers/route";

describe("System & Storefront API Integration Tests", () => {
  beforeEach(() => {
    process.env.FARMART_DB_PATH = ":memory:";
    resetDbForTesting();
    seedTestDb();
  });

  afterEach(() => {
    resetDbForTesting();
    delete process.env.FARMART_DB_PATH;
  });

  it("GET /api/hello returns 200 with Hello world JSON", async () => {
    const res = await getHello();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: "Hello world" });
  });

  it("GET /api/docs returns OpenAPI 3.0.3 JSON with no-store header", async () => {
    const res = await getDocs();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");

    const data = await res.json();
    expect(data.openapi).toBe("3.0.3");
    expect(data.info.title).toBe("Farmart Grocery API");
    expect(data.paths["/api/products"]).toBeDefined();
  });

  it("GET /api/storefront/banners returns hero slides and weekend promo banner from SQLite", async () => {
    const res = await getBanners();
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.heroSlides).toHaveLength(2);
    expect(data.heroSlides[0]).toMatchObject({
      title: "Active Summer With Juice Milk 300ml",
      tag: "Active Summer",
      buttonText: "Shop Now",
      href: "/products",
    });
    expect(data.promoBanner).toMatchObject({
      eyebrow: "Weekend Offer",
      headline: "20% SALE OFF",
      href: "/products?onSale=true",
    });
  });

  it("GET /api/categories returns 8 categories ordered by sort_order", async () => {
    const res = await getCategories();
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.categories).toHaveLength(8);
    expect(data.categories[0]).toMatchObject({
      id: "fruits",
      name: "Fruits & Vegetables",
      itemsCount: 124,
    });
    expect(data.categories[7].id).toBe("petfood");
  });

  it("GET /api/brands aggregates catalog product counts per brand", async () => {
    const res = await getBrands();
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.brands.length).toBeGreaterThanOrEqual(6);
    const totalAcrossBrands = data.brands.reduce(
      (sum: number, b: { count: number }) => sum + b.count,
      0
    );
    expect(totalAcrossBrands).toBe(41);
  });

  it("GET /api/brands/offers returns 4 featured brand offer cards", async () => {
    const res = await getBrandOffers();
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.offers).toHaveLength(4);
    expect(data.offers[0]).toMatchObject({
      id: "brand-1",
      tag: "FOOD POUCH",
      title: "New Snacks Release",
    });
  });

  it("GET /api/deals/top-savers returns expiresAt, featuredDeal, and 3 flash deals", async () => {
    const res = await getTopSavers();
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(Number.isNaN(Date.parse(data.expiresAt))).toBe(false);
    expect(data.featuredDeal).toMatchObject({
      id: "top-saver-featured",
      name: "Sun Maid Raisin, Natural (6-Pack)",
      price: 80,
      soldCount: 25,
      totalStock: 60,
    });
    expect(data.deals).toHaveLength(3);
  });
});
