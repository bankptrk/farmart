import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

interface BrandCountRow {
  brand: string;
  count: number;
}

export async function GET() {
  const db = getDb();

  const rows = db
    .prepare(
      `SELECT brand, COUNT(*) as count
       FROM products
       WHERE in_catalog = 1
       GROUP BY brand
       ORDER BY count DESC, brand ASC`
    )
    .all() as unknown as BrandCountRow[];

  return NextResponse.json({
    brands: rows.map((r) => ({
      name: r.brand,
      count: r.count,
    })),
  });
}
