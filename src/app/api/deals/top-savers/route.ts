import { NextResponse } from "next/server";
import { getDb, mapProductRow, type ProductRow } from "@/lib/db";

export async function GET() {
  const db = getDb();

  const campaign = db
    .prepare(
      `SELECT expires_at FROM deal_campaigns WHERE id = 'top-saver-today' LIMIT 1`
    )
    .get() as { expires_at: string } | undefined;

  const featuredRow = db
    .prepare(
      `SELECT * FROM products WHERE is_top_saver_featured = 1 ORDER BY sort_order ASC LIMIT 1`
    )
    .get() as unknown as ProductRow | undefined;

  const dealRows = db
    .prepare(
      `SELECT * FROM products WHERE is_top_saver = 1 ORDER BY sort_order ASC`
    )
    .all() as unknown as ProductRow[];

  return NextResponse.json({
    expiresAt:
      campaign?.expires_at ??
      new Date(Date.now() + 8 * 3600 * 1000).toISOString(),
    featuredDeal: featuredRow ? mapProductRow(featuredRow) : null,
    deals: dealRows.map(mapProductRow),
  });
}
