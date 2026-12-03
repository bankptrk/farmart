import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getDb, resetDbForTesting } from "@/lib/db";
import {
  calculateCartTotals,
  getCartSnapshot,
  validateCartItemsInput,
  validateCartQuantity,
} from "@/lib/cart";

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
    });

    afterEach(() => {
      resetDbForTesting();
      delete process.env.FARMART_DB_PATH;
    });

    it("reads joined product rows and computes totals for the given ownerKey", () => {
      const db = getDb();
      db.prepare(
        "INSERT INTO cart_items (owner_key, product_id, quantity, updated_at) VALUES (?, ?, ?, ?)"
      ).run("unit-owner", "prod-1", 2, "2026-12-01T00:00:00.000Z");

      const snapshot = getCartSnapshot("unit-owner");
      expect(snapshot.cartCount).toBe(2);
      expect(snapshot.cartTotal).toBe(17);
      expect(snapshot.items).toHaveLength(1);
      expect(snapshot.items[0].id).toBe("prod-1");

      expect(getCartSnapshot("other-owner")).toEqual({
        items: [],
        cartCount: 0,
        cartTotal: 0,
      });
    });
  });
});
