import { describe, it, expect } from "vitest";
import {
  buildProductDetailMetadata,
  calculateBundleComboPrice,
} from "@/lib/product-details";
import type { Product } from "@/types/product";

function makeSampleProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "prod-sample",
    name: "Sample Product",
    brand: "Farmart",
    price: 9.99,
    image: "https://example.com/product.jpg",
    rating: 5,
    reviews: 10,
    category: "Fruits & Vegetables",
    inStock: true,
    ...overrides,
  };
}

describe("Product Details Helper Unit Tests (Pure Functions)", () => {
  describe("buildProductDetailMetadata()", () => {
    it("places product image first in galleryImages and populates highlights", () => {
      const product = makeSampleProduct({ image: "https://example.com/berry.jpg" });
      const meta = buildProductDetailMetadata(product);

      expect(meta.galleryImages[0]).toBe("https://example.com/berry.jpg");
      expect(meta.galleryImages.length).toBeGreaterThanOrEqual(4);
      expect(meta.highlights.length).toBeGreaterThanOrEqual(3);
    });

    it("returns category-specific nutrition and cold-chain storage specs", () => {
      const seafoodMeta = buildProductDetailMetadata(
        makeSampleProduct({ category: "Frozen Seafoods" })
      );
      expect(seafoodMeta.specifications.storageTemp).toBe("-18°C (Deep Frozen)");
      expect(seafoodMeta.nutritionPer100g.protein).toBe("20.4g");

      const bakeryMeta = buildProductDetailMetadata(
        makeSampleProduct({ category: "Breads & Sweets" })
      );
      expect(bakeryMeta.specifications.storageTemp).toBe(
        "18°C – 22°C (Cool Dry Place)"
      );
    });

    it("falls back gracefully to default metadata for unknown categories", () => {
      const unknownMeta = buildProductDetailMetadata(
        makeSampleProduct({ category: "Seasonal Specials" })
      );
      expect(unknownMeta.specifications.storageTemp).toBe("2°C – 4°C (Chilled)");
      expect(unknownMeta.nutritionPer100g.energy).toBe("32 kcal / 134 kJ");
    });
  });

  describe("calculateBundleComboPrice()", () => {
    it("sums prices accurately and avoids binary floating-point drift", () => {
      expect(calculateBundleComboPrice(8.5, 9.99)).toBe(18.49);
      expect(calculateBundleComboPrice(0.1, 0.2)).toBe(0.3);
      expect(calculateBundleComboPrice(15.8, 4.5)).toBe(20.3);
    });
  });
});
