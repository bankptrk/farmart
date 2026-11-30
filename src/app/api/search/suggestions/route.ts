import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

interface ProductSuggestionRow {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  image: string;
}

export async function GET(request: NextRequest) {
  const db = getDb();
  const { searchParams } = request.nextUrl;

  const q = (searchParams.get("q") ?? "").trim();
  const category = (searchParams.get("category") ?? "").trim();
  const limitParam = Number(searchParams.get("limit") ?? 6);
  const limit = Number.isFinite(limitParam)
    ? Math.min(20, Math.max(1, Math.floor(limitParam)))
    : 6;

  if (!q) {
    return NextResponse.json({
      query: "",
      products: [],
      categories: [],
      brands: [],
    });
  }

  const likePattern = `%${q.toLowerCase()}%`;
  const conditions = [
    "in_catalog = 1",
    "(LOWER(name) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(category) LIKE ? OR LOWER(COALESCE(description, '')) LIKE ?)",
  ];
  const params: Array<string | number> = [
    likePattern,
    likePattern,
    likePattern,
    likePattern,
  ];

  if (
    category &&
    category.toLowerCase() !== "all" &&
    category.toLowerCase() !== "all categories"
  ) {
    conditions.push("LOWER(category) = LOWER(?)");
    params.push(category);
  }

  const productRows = db
    .prepare(
      `SELECT id, name, brand, category, price, image
       FROM products
       WHERE ${conditions.join(" AND ")}
       ORDER BY
         CASE WHEN LOWER(name) LIKE ? THEN 0 ELSE 1 END ASC,
         rating DESC,
         reviews DESC
       LIMIT ?`
    )
    .all(...params, `${q.toLowerCase()}%`, limit) as unknown as ProductSuggestionRow[];

  const categoryRows = db
    .prepare(
      `SELECT name FROM categories
       WHERE LOWER(name) LIKE ?
       ORDER BY sort_order ASC
       LIMIT 5`
    )
    .all(likePattern) as Array<{ name: string }>;

  const brandRows = db
    .prepare(
      `SELECT DISTINCT brand FROM products
       WHERE in_catalog = 1 AND LOWER(brand) LIKE ?
       ORDER BY brand ASC
       LIMIT 5`
    )
    .all(likePattern) as Array<{ brand: string }>;

  return NextResponse.json({
    query: q,
    products: productRows,
    categories: categoryRows.map((c) => c.name),
    brands: brandRows.map((b) => b.brand),
  });
}
