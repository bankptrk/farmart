import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { resetDbForTesting } from "@/lib/db";
import { seedTestDb } from "../helpers/seed-test-db";
import { GET as getCart, DELETE as clearCart } from "@/app/api/cart/route";
import { POST as addCartItems } from "@/app/api/cart/items/route";
import {
  PATCH as updateCartItem,
  DELETE as removeCartItem,
} from "@/app/api/cart/items/[productId]/route";
import { GET as getWishlist } from "@/app/api/wishlist/route";
import { POST as toggleWishlist } from "@/app/api/wishlist/[productId]/toggle/route";

function makeReq(
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string }
) {
  return new NextRequest(`http://localhost:3000${url}`, init);
}

describe("Cart & Wishlist API Integration Tests", () => {
  beforeEach(() => {
    process.env.FARMART_DB_PATH = ":memory:";
    resetDbForTesting();
    seedTestDb();
  });

  afterEach(() => {
    resetDbForTesting();
    delete process.env.FARMART_DB_PATH;
  });

  describe("Cart endpoints (/api/cart, /api/cart/items, /api/cart/items/[productId])", () => {
    it("supports full cart lifecycle: empty -> add bundle -> increment -> patch -> remove -> clear", async () => {
      // Initially empty
      const emptyRes = await getCart(makeReq("/api/cart"));
      expect(emptyRes.status).toBe(200);
      expect(await emptyRes.json()).toEqual({
        items: [],
        cartCount: 0,
        cartTotal: 0,
      });

      // Add multiple items (bundle)
      const addRes = await addCartItems(
        makeReq("/api/cart/items", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: [
              { productId: "prod-1", quantity: 2 }, // $8.50 * 2 = $17.00
              { productId: "prod-2", quantity: 1 }, // $9.99 * 1 = $9.99
            ],
          }),
        })
      );
      expect(addRes.status).toBe(200);
      const afterAdd = await addRes.json();
      expect(afterAdd.cartCount).toBe(3);
      expect(afterAdd.cartTotal).toBe(26.99);
      expect(afterAdd.items).toHaveLength(2);

      // Adding an existing product increments its quantity
      const incRes = await addCartItems(
        makeReq("/api/cart/items", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: [{ productId: "prod-1", quantity: 1 }],
          }),
        })
      );
      const afterInc = await incRes.json();
      expect(afterInc.cartCount).toBe(4);
      expect(afterInc.items.find((i: { id: string }) => i.id === "prod-1").quantity).toBe(3);

      // PATCH item quantity — must keep original item order stable
      const patchRes = await updateCartItem(
        makeReq("/api/cart/items/prod-1", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity: 5 }),
        }),
        { params: Promise.resolve({ productId: "prod-1" }) }
      );
      expect(patchRes.status).toBe(200);
      const afterPatch = await patchRes.json();
      expect(afterPatch.cartCount).toBe(6);
      expect(afterPatch.cartTotal).toBe(52.49);
      expect(afterPatch.items.map((i: { id: string }) => i.id)).toEqual([
        "prod-1",
        "prod-2",
      ]);

      // DELETE single item
      const delItemRes = await removeCartItem(
        makeReq("/api/cart/items/prod-2", { method: "DELETE" }),
        { params: Promise.resolve({ productId: "prod-2" }) }
      );
      expect(delItemRes.status).toBe(200);
      const afterDelItem = await delItemRes.json();
      expect(afterDelItem.items).toHaveLength(1);
      expect(afterDelItem.cartCount).toBe(5);

      // DELETE entire cart
      const clearRes = await clearCart(
        makeReq("/api/cart", { method: "DELETE" })
      );
      expect(clearRes.status).toBe(200);
      expect(await clearRes.json()).toEqual({
        items: [],
        cartCount: 0,
        cartTotal: 0,
      });
    });

    it("isolates carts across different x-session-id shoppers", async () => {
      await addCartItems(
        makeReq("/api/cart/items", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-session-id": "shopper-A",
          },
          body: JSON.stringify({ items: [{ productId: "prod-1", quantity: 2 }] }),
        })
      );

      const cartA = await (
        await getCart(makeReq("/api/cart", { headers: { "x-session-id": "shopper-A" } }))
      ).json();
      const cartB = await (
        await getCart(makeReq("/api/cart", { headers: { "x-session-id": "shopper-B" } }))
      ).json();

      expect(cartA.cartCount).toBe(2);
      expect(cartB.cartCount).toBe(0);
    });

    it("validates cart requests and returns 400 / 404 appropriately", async () => {
      const emptyItems = await addCartItems(
        makeReq("/api/cart/items", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: [] }),
        })
      );
      expect(emptyItems.status).toBe(400);

      const unknownProd = await addCartItems(
        makeReq("/api/cart/items", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: [{ productId: "no-such-item", quantity: 1 }] }),
        })
      );
      expect(unknownProd.status).toBe(400);
      expect((await unknownProd.json()).error).toBe("INVALID_PRODUCT");

      const outOfStock = await addCartItems(
        makeReq("/api/cart/items", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: [{ productId: "prod-21", quantity: 1 }] }),
        })
      );
      expect(outOfStock.status).toBe(400);
      expect((await outOfStock.json()).error).toBe("OUT_OF_STOCK");

      const patchMissing = await updateCartItem(
        makeReq("/api/cart/items/prod-1", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity: 2 }),
        }),
        { params: Promise.resolve({ productId: "prod-1" }) }
      );
      expect(patchMissing.status).toBe(404);

      const patchBadQty = await updateCartItem(
        makeReq("/api/cart/items/prod-1", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity: 0 }),
        }),
        { params: Promise.resolve({ productId: "prod-1" }) }
      );
      expect(patchBadQty.status).toBe(400);
    });
  });

  describe("Wishlist endpoints (/api/wishlist, /api/wishlist/[productId]/toggle)", () => {
    it("toggles products in and out of the wishlist and returns full product summaries", async () => {
      // Add prod-1
      const add1 = await toggleWishlist(
        makeReq("/api/wishlist/prod-1/toggle", { method: "POST" }),
        { params: Promise.resolve({ productId: "prod-1" }) }
      );
      expect(add1.status).toBe(200);
      expect(await add1.json()).toEqual({
        productId: "prod-1",
        wishlisted: true,
        wishlistCount: 1,
      });

      // Add prod-3
      const add2 = await toggleWishlist(
        makeReq("/api/wishlist/prod-3/toggle", { method: "POST" }),
        { params: Promise.resolve({ productId: "prod-3" }) }
      );
      expect(await add2.json()).toEqual({
        productId: "prod-3",
        wishlisted: true,
        wishlistCount: 2,
      });

      // GET /api/wishlist
      const listRes = await getWishlist(makeReq("/api/wishlist"));
      expect(listRes.status).toBe(200);
      const listData = await listRes.json();
      expect(listData.wishlistCount).toBe(2);
      expect(listData.wishlistIds).toEqual(expect.arrayContaining(["prod-1", "prod-3"]));
      expect(listData.items).toHaveLength(2);

      // Toggle prod-1 again -> removes it
      const rem1 = await toggleWishlist(
        makeReq("/api/wishlist/prod-1/toggle", { method: "POST" }),
        { params: Promise.resolve({ productId: "prod-1" }) }
      );
      expect(await rem1.json()).toEqual({
        productId: "prod-1",
        wishlisted: false,
        wishlistCount: 1,
      });
    });

    it("returns 404 when toggling an unknown product", async () => {
      const res = await toggleWishlist(
        makeReq("/api/wishlist/missing-prod/toggle", { method: "POST" }),
        { params: Promise.resolve({ productId: "missing-prod" }) }
      );
      expect(res.status).toBe(404);
      expect((await res.json()).error).toBe("NOT_FOUND");
    });
  });
});
