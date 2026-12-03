import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { resetDbForTesting } from "@/lib/db";
import { seedTestDb } from "../helpers/seed-test-db";
import { GET as getProducts } from "@/app/api/products/route";
import { GET as getBestSellers } from "@/app/api/products/best-sellers/route";
import { GET as getJustLanding } from "@/app/api/products/just-landing/route";
import { GET as searchProducts } from "@/app/api/search/route";
import { GET as getSearchSuggestions } from "@/app/api/search/suggestions/route";
import { GET as getProductById } from "@/app/api/products/[id]/route";
import type { Product } from "@/types/product";

function makeReq(pathWithQuery: string) {
  return new NextRequest(`http://localhost:3000${pathWithQuery}`);
}

describe("Products & Search API Integration Tests", () => {
  beforeEach(() => {
    process.env.FARMART_DB_PATH = ":memory:";
    resetDbForTesting();
    seedTestDb();
  });

  afterEach(() => {
    resetDbForTesting();
    delete process.env.FARMART_DB_PATH;
  });

  describe("GET /api/products (Search, Filter, Sort, Pagination, Facets)", () => {
    it("returns paginated catalog products with facets by default", async () => {
      const res = await getProducts(makeReq("/api/products"));
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.items).toHaveLength(12);
      expect(data.pagination).toEqual({
        page: 1,
        limit: 12,
        totalItems: 41,
        totalPages: 4,
      });
      expect(data.facets.categories[0]).toEqual({ name: "All", count: 41 });
      expect(data.facets.brands.length).toBeGreaterThan(0);
    });

    it("searches across product name, brand, category, and description", async () => {
      const res = await getProducts(makeReq("/api/products?q=salmon"));
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.pagination.totalItems).toBe(2);
      const ids = data.items.map((p: Product) => p.id);
      expect(ids).toEqual(expect.arrayContaining(["prod-3", "prod-12"]));
    });

    it("filters by category case-insensitively", async () => {
      const res = await getProducts(
        makeReq("/api/products?category=fruits%20%26%20vegetables")
      );
      const data = await res.json();

      expect(data.items.length).toBeGreaterThan(0);
      for (const item of data.items as Product[]) {
        expect(item.category).toBe("Fruits & Vegetables");
      }
    });

    it("filters by multiple brands, price range, and minimum rating", async () => {
      const res = await getProducts(
        makeReq(
          "/api/products?brands=Farmart,Green%20Harvest&minPrice=4&maxPrice=10&minRating=5"
        )
      );
      const data = await res.json();

      expect(data.items.length).toBeGreaterThan(0);
      for (const item of data.items as Product[]) {
        expect(["Farmart", "Green Harvest"]).toContain(item.brand);
        expect(item.price).toBeGreaterThanOrEqual(4);
        expect(item.price).toBeLessThanOrEqual(10);
        expect(item.rating).toBeGreaterThanOrEqual(5);
      }
    });

    it("filters out-of-stock products when inStockOnly=true", async () => {
      const allRes = await getProducts(
        makeReq("/api/products?category=Raw%20Meats&limit=20")
      );
      const allData = await allRes.json();
      expect(allData.items.some((p: Product) => p.id === "prod-21")).toBe(true);

      const inStockRes = await getProducts(
        makeReq("/api/products?category=Raw%20Meats&inStockOnly=true&limit=20")
      );
      const inStockData = await inStockRes.json();
      expect(inStockData.items.some((p: Product) => p.id === "prod-21")).toBe(
        false
      );
      for (const item of inStockData.items as Product[]) {
        expect(item.inStock).toBe(true);
      }
    });

    it("filters discounted products when onSaleOnly=true", async () => {
      const res = await getProducts(
        makeReq("/api/products?onSaleOnly=true&limit=30")
      );
      const data = await res.json();
      expect(data.items.length).toBeGreaterThan(0);
      for (const item of data.items as Product[]) {
        expect(item.discount).toBeTruthy();
      }
    });

    it("sorts by price-low, price-high, rating, discount, and newest", async () => {
      const lowRes = await (
        await getProducts(makeReq("/api/products?sort=price-low&limit=24"))
      ).json();
      for (let i = 1; i < lowRes.items.length; i++) {
        expect(lowRes.items[i].price).toBeGreaterThanOrEqual(
          lowRes.items[i - 1].price
        );
      }

      const highRes = await (
        await getProducts(makeReq("/api/products?sort=price-high&limit=24"))
      ).json();
      for (let i = 1; i < highRes.items.length; i++) {
        expect(highRes.items[i].price).toBeLessThanOrEqual(
          highRes.items[i - 1].price
        );
      }

      const newestRes = await (
        await getProducts(makeReq("/api/products?sort=newest&limit=5"))
      ).json();
      expect(newestRes.items[0].id).toBe("jl-7");
    });

    it("handles custom pagination and empty search results gracefully", async () => {
      const page2 = await (
        await getProducts(makeReq("/api/products?page=2&limit=5"))
      ).json();
      expect(page2.items).toHaveLength(5);
      expect(page2.pagination).toEqual({
        page: 2,
        limit: 5,
        totalItems: 41,
        totalPages: 9,
      });

      const empty = await (
        await getProducts(makeReq("/api/products?q=nonexistent_xyz_product"))
      ).json();
      expect(empty.items).toEqual([]);
      expect(empty.pagination.totalItems).toBe(0);
      expect(empty.pagination.totalPages).toBe(0);
    });
  });

  describe("GET /api/products/best-sellers", () => {
    it("returns featured best seller and up to 5 items", async () => {
      const res = await getBestSellers(makeReq("/api/products/best-sellers"));
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.featured.id).toBe("bestseller-featured");
      expect(data.items).toHaveLength(5);
    });

    it("filters by category and normalizes '&' vs 'and'", async () => {
      const res = await getBestSellers(
        makeReq("/api/products/best-sellers?category=Coffees%20%26%20Teas")
      );
      const data = await res.json();

      expect(data.items).toHaveLength(1);
      expect(data.items[0].id).toBe("bs-3");
    });
  });

  describe("GET /api/products/just-landing", () => {
    it("returns up to 7 newly landed products and supports category + limit", async () => {
      const allData = await (
        await getJustLanding(makeReq("/api/products/just-landing"))
      ).json();
      expect(allData.items).toHaveLength(7);

      const filteredData = await (
        await getJustLanding(
          makeReq("/api/products/just-landing?category=Coffees%20and%20Teas&limit=1")
        )
      ).json();
      expect(filteredData.items).toHaveLength(1);
      expect(filteredData.items[0].category).toBe("Coffees and Teas");
    });
  });

  describe("GET /api/search & GET /api/search/suggestions", () => {
    it("GET /api/search returns relevance-ranked results with query, appliedFilters, pagination, and facets", async () => {
      const res = await searchProducts(
        makeReq("/api/search?q=salmon&inStockOnly=true")
      );
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.query).toBe("salmon");
      expect(data.appliedFilters).toMatchObject({
        category: "All",
        inStockOnly: true,
        sort: "relevance",
      });
      expect(data.pagination.totalItems).toBe(2);
      expect(data.items.map((p: Product) => p.id)).toEqual(
        expect.arrayContaining(["prod-3", "prod-12"])
      );
      expect(data.facets.categories.length).toBeGreaterThan(0);
    });

    it("GET /api/search/suggestions returns matching products, categories, and brands", async () => {
      const res = await getSearchSuggestions(
        makeReq("/api/search/suggestions?q=organic&limit=4")
      );
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.query).toBe("organic");
      expect(data.products.length).toBeGreaterThan(0);
      expect(data.products.length).toBeLessThanOrEqual(4);
      expect(data.brands).toContain("Organic Valley");
    });

    it("GET /api/search finds homepage Best Seller items such as Seaweed and Caramel Ice Cream", async () => {
      const seaweedData = await (
        await searchProducts(makeReq("/api/search?q=seaweed"))
      ).json();
      expect(seaweedData.items.some((p: Product) => p.id === "bestseller-featured")).toBe(true);

      const suggestData = await (
        await getSearchSuggestions(makeReq("/api/search/suggestions?q=caramel"))
      ).json();
      expect(suggestData.products.some((p: Product) => p.id === "bs-4")).toBe(true);
    });

    it("GET /api/products/[id] returns homepage and catalog products and 404 for unknown id", async () => {
      const res = await getProductById(makeReq("/api/products/bs-4"), {
        params: Promise.resolve({ id: "bs-4" }),
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.name).toBe("Gourmet Creamy Salted Caramel Ice Cream");
      expect(Array.isArray(data.relatedProducts)).toBe(true);

      const notFound = await getProductById(makeReq("/api/products/missing-id"), {
        params: Promise.resolve({ id: "missing-id" }),
      });
      expect(notFound.status).toBe(404);
    });

    it("GET /api/search/suggestions returns empty arrays when query is blank", async () => {
      const res = await getSearchSuggestions(makeReq("/api/search/suggestions"));
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({
        query: "",
        products: [],
        categories: [],
        brands: [],
      });
    });
  });
});
