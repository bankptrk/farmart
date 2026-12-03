import { NextRequest, NextResponse } from "next/server";
import { getDb, mapProductRow, type ProductRow } from "@/lib/db";
import { buildProductDetailMetadata } from "@/lib/product-details";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();

  const row = db
    .prepare("SELECT * FROM products WHERE id = ? LIMIT 1")
    .get(id) as unknown as ProductRow | undefined;

  if (!row) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: `Product "${id}" not found.` },
      { status: 404 }
    );
  }

  const product = mapProductRow(row);
  const metadata = buildProductDetailMetadata(product);

  const relatedRows = db
    .prepare(
      `SELECT * FROM products
       WHERE id != ? AND (category = ? OR brand = ?)
       ORDER BY CASE WHEN category = ? THEN 0 ELSE 1 END ASC, sort_order ASC
       LIMIT 4`
    )
    .all(
      product.id,
      product.category,
      product.brand,
      product.category
    ) as unknown as ProductRow[];

  const bundleRow = db
    .prepare(
      `SELECT * FROM products
       WHERE id != ? AND category != ? AND in_stock = 1
       ORDER BY sort_order ASC
       LIMIT 1`
    )
    .get(product.id, product.category) as unknown as ProductRow | undefined;

  return NextResponse.json({
    ...product,
    ...metadata,
    relatedProducts: relatedRows.map(mapProductRow),
    bundleItem: bundleRow ? mapProductRow(bundleRow) : null,
  });
}
