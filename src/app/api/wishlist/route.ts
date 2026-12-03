import { NextRequest, NextResponse } from "next/server";
import { getDb, mapProductRow, type ProductRow } from "@/lib/db";
import { resolveOwnerKey } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const ownerKey = resolveOwnerKey(request);
  const db = getDb();

  const rows = db
    .prepare(
      `SELECT p.*
       FROM wishlist_items w
       INNER JOIN products p ON p.id = w.product_id
       WHERE w.owner_key = ?
       ORDER BY w.created_at DESC, w.rowid DESC`
    )
    .all(ownerKey) as unknown as ProductRow[];

  const items = rows.map(mapProductRow);
  const wishlistIds = items.map((item) => item.id);

  return NextResponse.json({
    wishlistIds,
    wishlistCount: items.length,
    items,
  });
}
