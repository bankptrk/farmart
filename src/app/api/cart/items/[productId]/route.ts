import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { resolveOwnerKey } from "@/lib/auth";
import { getCartSnapshot, validateCartQuantity } from "@/lib/cart";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ productId: string }> }
) {
  const { productId } = await context.params;

  let body: { quantity?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const validated = validateCartQuantity(body.quantity);
  if (!validated.ok) {
    return NextResponse.json(
      { error: validated.error, message: validated.message },
      { status: 400 }
    );
  }
  const quantity = validated.quantity;

  const ownerKey = resolveOwnerKey(request);
  const db = getDb();

  const existing = db
    .prepare(
      "SELECT product_id FROM cart_items WHERE owner_key = ? AND product_id = ? LIMIT 1"
    )
    .get(ownerKey, productId) as { product_id: string } | undefined;

  if (!existing) {
    return NextResponse.json(
      {
        error: "NOT_FOUND",
        message: `Item "${productId}" was not found in the cart.`,
      },
      { status: 404 }
    );
  }

  db.prepare(
    "UPDATE cart_items SET quantity = ?, updated_at = ? WHERE owner_key = ? AND product_id = ?"
  ).run(quantity, new Date().toISOString(), ownerKey, productId);

  return NextResponse.json(getCartSnapshot(ownerKey));
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ productId: string }> }
) {
  const { productId } = await context.params;
  const ownerKey = resolveOwnerKey(request);
  const db = getDb();

  db.prepare(
    "DELETE FROM cart_items WHERE owner_key = ? AND product_id = ?"
  ).run(ownerKey, productId);

  return NextResponse.json(getCartSnapshot(ownerKey));
}
