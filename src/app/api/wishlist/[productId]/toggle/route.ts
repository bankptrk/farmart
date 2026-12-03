import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { resolveOwnerKey } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ productId: string }> }
) {
  const { productId } = await context.params;
  const db = getDb();

  const product = db
    .prepare("SELECT id FROM products WHERE id = ? LIMIT 1")
    .get(productId) as { id: string } | undefined;

  if (!product) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: `Product "${productId}" not found.` },
      { status: 404 }
    );
  }

  const ownerKey = resolveOwnerKey(request);
  const existing = db
    .prepare(
      "SELECT product_id FROM wishlist_items WHERE owner_key = ? AND product_id = ? LIMIT 1"
    )
    .get(ownerKey, productId) as { product_id: string } | undefined;

  let wishlisted: boolean;
  if (existing) {
    db.prepare(
      "DELETE FROM wishlist_items WHERE owner_key = ? AND product_id = ?"
    ).run(ownerKey, productId);
    wishlisted = false;
  } else {
    db.prepare(
      "INSERT INTO wishlist_items (owner_key, product_id, created_at) VALUES (?, ?, ?)"
    ).run(ownerKey, productId, new Date().toISOString());
    wishlisted = true;
  }

  const countRow = db
    .prepare("SELECT COUNT(*) as count FROM wishlist_items WHERE owner_key = ?")
    .get(ownerKey) as { count: number };

  return NextResponse.json({
    productId,
    wishlisted,
    wishlistCount: Number(countRow.count),
  });
}
