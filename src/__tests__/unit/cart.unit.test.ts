import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getDb, resetDbForTesting } from "@/lib/db";
import { seedTestDb } from "../helpers/seed-test-db";
import {
  calculateCartTotals,
  getCartSnapshot,
  validateCartItemsInput,
  validateCartQuantity,
} from "@/lib/cart";
import {
  applyPromoCode,
  calculateCheckoutSummary,
  FREE_DELIVERY_THRESHOLD,
  STANDARD_DELIVERY_FEE,
} from "@/lib/cart-pricing";

describe("Cart Helper Unit Tests (Pure Functions & In-Memory SQLite)", () => {
  describe("calculateCartTotals()", () => {
    it("returns zeros for an empty cart", () => {
      expect(calculateCartTotals([])).toEqual({ cartCount: 0, cartTotal: 0 });
    });

    it("aggregates item quantities and rounds subtotal to 2 decimals", () => {
      expect(
        calculateCartTotals([
          { price: 8.5, quantity: 2 },
          { price: 9.99, quantity: 1 },
          { price: 0.1, quantity: 3 },
        ])
      ).toEqual({
        cartCount: 6,
        cartTotal: 27.29,
      });
    });
  });

  describe("validateCartQuantity()", () => {
    it("accepts positive integers and rejects zero, negative, float, or non-numbers", () => {
      expect(validateCartQuantity(1)).toEqual({ ok: true, quantity: 1 });
      expect(validateCartQuantity(5)).toEqual({ ok: true, quantity: 5 });
      expect(validateCartQuantity(0)).toMatchObject({ ok: false, error: "INVALID_QUANTITY" });
      expect(validateCartQuantity(-2)).toMatchObject({ ok: false, error: "INVALID_QUANTITY" });
      expect(validateCartQuantity(1.5)).toMatchObject({ ok: false, error: "INVALID_QUANTITY" });
      expect(validateCartQuantity("2")).toMatchObject({ ok: false, error: "INVALID_QUANTITY" });
    });
  });

  describe("validateCartItemsInput()", () => {
    it("normalizes valid items and defaults omitted quantity to 1", () => {
      expect(
        validateCartItemsInput({
          items: [
            { productId: " prod-1 ", quantity: 2 },
            { productId: "prod-2" },
          ],
        })
      ).toEqual({
        ok: true,
        items: [
          { productId: "prod-1", quantity: 2 },
          { productId: "prod-2", quantity: 1 },
        ],
      });
    });

    it("rejects empty arrays, missing productId, or invalid quantities", () => {
      expect(validateCartItemsInput({ items: [] })).toMatchObject({
        ok: false,
        error: "INVALID_ITEMS",
      });
      expect(
        validateCartItemsInput({ items: [{ productId: "   ", quantity: 1 }] })
      ).toMatchObject({
        ok: false,
        error: "INVALID_PRODUCT_ID",
      });
      expect(
        validateCartItemsInput({ items: [{ productId: "prod-1", quantity: 0 }] })
      ).toMatchObject({
        ok: false,
        error: "INVALID_QUANTITY",
      });
    });
  });

  describe("getCartSnapshot() (isolated :memory: SQLite)", () => {
    beforeEach(() => {
      process.env.FARMART_DB_PATH = ":memory:";
      resetDbForTesting();
      seedTestDb();
    });

    afterEach(() => {
      resetDbForTesting();
      delete process.env.FARMART_DB_PATH;
    });

    it("reads joined product rows and preserves stable insertion order after quantity updates", () => {
      const db = getDb();
      db.prepare(
        "INSERT INTO cart_items (owner_key, product_id, quantity, updated_at) VALUES (?, ?, ?, ?)"
      ).run("unit-owner", "prod-1", 2, "2026-12-01T00:00:00.000Z");
      db.prepare(
        "INSERT INTO cart_items (owner_key, product_id, quantity, updated_at) VALUES (?, ?, ?, ?)"
      ).run("unit-owner", "prod-2", 1, "2026-12-01T00:01:00.000Z");

      // Simulate updating prod-1 later with a newer updated_at timestamp
      db.prepare(
        "UPDATE cart_items SET quantity = ?, updated_at = ? WHERE owner_key = ? AND product_id = ?"
      ).run(3, "2026-12-01T00:05:00.000Z", "unit-owner", "prod-1");

      const snapshot = getCartSnapshot("unit-owner");
      expect(snapshot.cartCount).toBe(4);
      expect(snapshot.cartTotal).toBe(35.49);
      expect(snapshot.items.map((i) => i.id)).toEqual(["prod-1", "prod-2"]);

      expect(getCartSnapshot("other-owner")).toEqual({
        items: [],
        cartCount: 0,
        cartTotal: 0,
      });
    });
  });

  describe("applyPromoCode() & calculateCheckoutSummary() (Pure Functions)", () => {
    it("applies WELCOME15 (15% off) and NEWSLETTER10 ($10 cap) case-insensitively", () => {
      const w = applyPromoCode(" welcome15 ", 40);
      expect(w).toEqual({
        ok: true,
        promo: {
          code: "WELCOME15",
          label: "15% Member Welcome Discount",
          discountAmount: 6,
        },
      });

      const n = applyPromoCode("newsletter10", 8.5);
      expect(n).toEqual({
        ok: true,
        promo: {
          code: "NEWSLETTER10",
          label: "$10.00 Newsletter Voucher",
          discountAmount: 8.5,
        },
      });

      expect(applyPromoCode("INVALID99", 25)).toMatchObject({ ok: false });
      expect(applyPromoCode("", 25)).toMatchObject({ ok: false });
    });

    it("computes delivery threshold, discount, and final total accurately", () => {
      const underThreshold = calculateCheckoutSummary(20);
      expect(underThreshold.deliveryFee).toBe(STANDARD_DELIVERY_FEE);
      expect(underThreshold.freeDeliveryRemaining).toBe(
        FREE_DELIVERY_THRESHOLD - 20
      );
      expect(underThreshold.total).toBe(24.99);

      const freeDeliveryWithPromo = calculateCheckoutSummary(40, "WELCOME15");
      expect(freeDeliveryWithPromo.deliveryFee).toBe(0);
      expect(freeDeliveryWithPromo.discountAmount).toBe(6);
      expect(freeDeliveryWithPromo.freeDeliveryRemaining).toBe(0);
      expect(freeDeliveryWithPromo.freeDeliveryProgress).toBe(100);
      expect(freeDeliveryWithPromo.total).toBe(34);

      const empty = calculateCheckoutSummary(0, "WELCOME15");
      expect(empty.total).toBe(0);
      expect(empty.deliveryFee).toBe(0);
      expect(empty.appliedPromo).toBeNull();
    });
  });
});
