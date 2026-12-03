import { getDb } from "@/lib/db";

export interface CartItemPayload {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

export interface CartPayload {
  items: CartItemPayload[];
  cartCount: number;
  cartTotal: number;
}

export interface NormalizedCartItemInput {
  productId: string;
  quantity: number;
}

export type ValidateCartItemsResult =
  | { ok: true; items: NormalizedCartItemInput[] }
  | {
      ok: false;
      error: "INVALID_ITEMS" | "INVALID_PRODUCT_ID" | "INVALID_QUANTITY";
      message: string;
    };

export type ValidateCartQuantityResult =
  | { ok: true; quantity: number }
  | { ok: false; error: "INVALID_QUANTITY"; message: string };

export function calculateCartTotals(items: Pick<CartItemPayload, "price" | "quantity">[]): {
  cartCount: number;
  cartTotal: number;
} {
  let cartCount = 0;
  let cartTotalRaw = 0;
  for (const item of items) {
    cartCount += item.quantity;
    cartTotalRaw += item.price * item.quantity;
  }

  return {
    cartCount,
    cartTotal: Number(cartTotalRaw.toFixed(2)),
  };
}

export function validateCartQuantity(quantity: unknown): ValidateCartQuantityResult {
  if (
    typeof quantity !== "number" ||
    !Number.isInteger(quantity) ||
    quantity < 1
  ) {
    return {
      ok: false,
      error: "INVALID_QUANTITY",
      message: "Quantity must be an integer greater than or equal to 1.",
    };
  }
  return { ok: true, quantity };
}

export function validateCartItemsInput(body: {
  items?: unknown;
}): ValidateCartItemsResult {
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return {
      ok: false,
      error: "INVALID_ITEMS",
      message: "Request body must include a non-empty 'items' array.",
    };
  }

  const normalizedItems: NormalizedCartItemInput[] = [];
  for (const rawItem of body.items as Array<{
    productId?: unknown;
    quantity?: unknown;
  }>) {
    if (!rawItem || typeof rawItem !== "object") {
      return {
        ok: false,
        error: "INVALID_ITEMS",
        message: "Each cart item must be an object.",
      };
    }

    const productId =
      typeof rawItem.productId === "string" ? rawItem.productId.trim() : "";
    if (!productId) {
      return {
        ok: false,
        error: "INVALID_PRODUCT_ID",
        message: "Each item requires a valid productId.",
      };
    }

    const quantity = rawItem.quantity === undefined ? 1 : rawItem.quantity;
    const qtyCheck = validateCartQuantity(quantity);
    if (!qtyCheck.ok) {
      return {
        ok: false,
        error: "INVALID_QUANTITY",
        message: `Quantity for "${productId}" must be a positive integer.`,
      };
    }

    normalizedItems.push({ productId, quantity: qtyCheck.quantity });
  }

  return { ok: true, items: normalizedItems };
}

export function getCartSnapshot(ownerKey: string): CartPayload {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.id, p.name, p.price, c.quantity, p.image
       FROM cart_items c
       INNER JOIN products p ON p.id = c.product_id
       WHERE c.owner_key = ?
       ORDER BY c.updated_at ASC, c.rowid ASC`
    )
    .all(ownerKey) as unknown as CartItemPayload[];

  const { cartCount, cartTotal } = calculateCartTotals(rows);

  return {
    items: rows,
    cartCount,
    cartTotal,
  };
}
