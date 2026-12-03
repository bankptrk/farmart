import { NextRequest, NextResponse } from "next/server";
import { getDb, mapProductRow, type ProductRow } from "@/lib/db";
import { calculateBundleComboPrice } from "@/lib/product-details";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();

  const primaryRow = db
    .prepare("SELECT * FROM products WHERE id = ? LIMIT 1")
    .get(id) as unknown as ProductRow | undefined;

  if (!primaryRow) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: `Product "${id}" not found.` },
      { status: 404 }
    );
  }

  let companionRow = db
    .prepare(
      `SELECT * FROM products
       WHERE id != ? AND category != ? AND in_stock = 1
       ORDER BY sort_order ASC
       LIMIT 1`
    )
    .get(primaryRow.id, primaryRow.category) as unknown as ProductRow | undefined;

  if (!companionRow) {
    companionRow = db
      .prepare(
        `SELECT * FROM products
         WHERE id != ?
         ORDER BY sort_order ASC
         LIMIT 1`
      )
      .get(primaryRow.id) as unknown as ProductRow | undefined;
  }

  if (!companionRow) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: "No companion product available for bundle." },
      { status: 404 }
    );
  }

  const primaryProduct = mapProductRow(primaryRow);
  const companionProduct = mapProductRow(companionRow);
  const comboPrice = calculateBundleComboPrice(
    primaryProduct.price,
    companionProduct.price
  );

  return NextResponse.json({
    primaryProduct,
    companionProduct,
    comboPrice,
  });
}
