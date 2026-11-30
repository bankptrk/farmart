import { NextRequest, NextResponse } from "next/server";
import { getDb, mapProductRow, type ProductRow } from "@/lib/db";

function normalizeCategory(raw: string): string {
  return raw.replace(/\s*&\s*/g, " and ").trim().toLowerCase();
}

export async function GET(request: NextRequest) {
  const db = getDb();
  const { searchParams } = request.nextUrl;
  const category = (searchParams.get("category") ?? "All").trim();
  const limitParam = Number(searchParams.get("limit") ?? 7);
  const limit = Number.isFinite(limitParam)
    ? Math.min(20, Math.max(1, Math.floor(limitParam)))
    : 7;

  const allLanding = db
    .prepare(
      `SELECT * FROM products WHERE is_just_landing = 1 ORDER BY sort_order ASC`
    )
    .all() as unknown as ProductRow[];

  let filtered = allLanding;
  if (category && category.toLowerCase() !== "all") {
    const target = normalizeCategory(category);
    const matches = allLanding.filter(
      (row) => normalizeCategory(row.category) === target
    );
    if (matches.length > 0) {
      filtered = matches;
    }
  }

  return NextResponse.json({
    items: filtered.slice(0, limit).map(mapProductRow),
  });
}
