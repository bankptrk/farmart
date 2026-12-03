import { NextRequest, NextResponse } from "next/server";
import { getDb, mapProductRow, type ProductRow } from "@/lib/db";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();

  const productRow = db
    .prepare("SELECT * FROM products WHERE id = ? LIMIT 1")
    .get(id) as unknown as ProductRow | undefined;

  if (!productRow) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: `Product "${id}" not found.` },
      { status: 404 }
    );
  }

  const rawLimit = Number(request.nextUrl.searchParams.get("limit") ?? 4);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(12, Math.max(1, Math.floor(rawLimit)))
    : 4;

  const relatedRows = db
    .prepare(
      `SELECT * FROM products
       WHERE id != ? AND (category = ? OR brand = ?)
       ORDER BY CASE WHEN category = ? THEN 0 ELSE 1 END ASC, sort_order ASC
       LIMIT ?`
    )
    .all(
      productRow.id,
      productRow.category,
      productRow.brand,
      productRow.category,
      limit
    ) as unknown as ProductRow[];

  return NextResponse.json({
    items: relatedRows.map(mapProductRow),
  });
}
