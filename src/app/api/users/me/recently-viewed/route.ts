import { NextRequest, NextResponse } from "next/server";
import { getDb, mapProductRow, type ProductRow } from "@/lib/db";
import { resolveOwnerKey } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const ownerKey = resolveOwnerKey(request);
  const db = getDb();

  const rows = db
    .prepare(
      `SELECT p.*
       FROM recently_viewed rv
       INNER JOIN products p ON p.id = rv.product_id
       WHERE rv.owner_key = ?
       ORDER BY rv.viewed_at DESC, rv.rowid DESC
       LIMIT 20`
    )
    .all(ownerKey) as unknown as ProductRow[];

  return NextResponse.json({
    items: rows.map(mapProductRow),
  });
}

export async function POST(request: NextRequest) {
  let body: { productId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const productId =
    typeof body.productId === "string" ? body.productId.trim() : "";

  if (!productId) {
    return NextResponse.json(
      {
        error: "INVALID_PRODUCT_ID",
        message: "A valid productId is required.",
      },
      { status: 400 }
    );
  }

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
  const viewedAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO recently_viewed (owner_key, product_id, viewed_at)
     VALUES (?, ?, ?)
     ON CONFLICT(owner_key, product_id) DO UPDATE SET
       viewed_at = excluded.viewed_at`
  ).run(ownerKey, productId, viewedAt);

  return new NextResponse(null, { status: 204 });
}
