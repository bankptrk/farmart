import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { resolveOwnerKey } from "@/lib/auth";
import { getCartSnapshot, validateCartItemsInput } from "@/lib/cart";

export async function POST(request: NextRequest) {
  let body: { items?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const validated = validateCartItemsInput(body);
  if (!validated.ok) {
    return NextResponse.json(
      { error: validated.error, message: validated.message },
      { status: 400 }
    );
  }

  const db = getDb();
  const findProduct = db.prepare(
    "SELECT id, in_stock FROM products WHERE id = ? LIMIT 1"
  );

  for (const item of validated.items) {
    const product = findProduct.get(item.productId) as
      | { id: string; in_stock: number }
      | undefined;

    if (!product) {
      return NextResponse.json(
        {
          error: "INVALID_PRODUCT",
          message: `Product "${item.productId}" does not exist.`,
        },
        { status: 400 }
      );
    }

    if (!product.in_stock) {
      return NextResponse.json(
        {
          error: "OUT_OF_STOCK",
          message: `Product "${item.productId}" is currently out of stock.`,
        },
        { status: 400 }
      );
    }
  }

  const ownerKey = resolveOwnerKey(request);
  const now = new Date().toISOString();
  const upsert = db.prepare(`
    INSERT INTO cart_items (owner_key, product_id, quantity, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(owner_key, product_id) DO UPDATE SET
      quantity = quantity + excluded.quantity,
      updated_at = excluded.updated_at
  `);

  db.exec("BEGIN TRANSACTION");
  try {
    for (const item of validated.items) {
      upsert.run(ownerKey, item.productId, item.quantity, now);
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return NextResponse.json(getCartSnapshot(ownerKey));
}
