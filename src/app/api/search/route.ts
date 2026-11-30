import { NextRequest, NextResponse } from "next/server";
import { getDb, mapProductRow, type ProductRow } from "@/lib/db";

const CATEGORY_ORDER = [
  "All",
  "Fruits & Vegetables",
  "Breads & Sweets",
  "Frozen Seafoods",
  "Raw Meats",
  "Coffees and Teas",
  "Milks and Dairies",
  "Pet Foods",
  "Organic Harvest",
];

function parseBoolean(value: string | null): boolean {
  if (!value) return false;
  return value === "true" || value === "1";
}

function parseNumber(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function GET(request: NextRequest) {
  const db = getDb();
  const { searchParams } = request.nextUrl;

  const q = (searchParams.get("q") ?? "").trim();
  const category = (searchParams.get("category") ?? "All").trim();
  const brandsParam = (searchParams.get("brands") ?? "").trim();
  const brands = brandsParam
    ? brandsParam
        .split(",")
        .map((b) => b.trim())
        .filter(Boolean)
    : [];

  const minPrice = parseNumber(searchParams.get("minPrice"));
  const maxPrice = parseNumber(searchParams.get("maxPrice"));
  const minRating = parseNumber(searchParams.get("minRating"));
  const inStockOnly = parseBoolean(searchParams.get("inStockOnly"));
  const onSaleOnly = parseBoolean(searchParams.get("onSaleOnly"));
  const sort = (searchParams.get("sort") ?? "relevance").trim();

  const page = Math.max(1, Math.floor(parseNumber(searchParams.get("page")) ?? 1));
  const limit = Math.min(
    60,
    Math.max(1, Math.floor(parseNumber(searchParams.get("limit")) ?? 12))
  );

  const conditions: string[] = ["in_catalog = 1"];
  const params: Array<string | number> = [];

  if (
    category &&
    category.toLowerCase() !== "all" &&
    category.toLowerCase() !== "all categories"
  ) {
    conditions.push("LOWER(category) = LOWER(?)");
    params.push(category);
  }

  if (q) {
    const likePattern = `%${q.toLowerCase()}%`;
    conditions.push(
      "(LOWER(name) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(category) LIKE ? OR LOWER(COALESCE(description, '')) LIKE ?)"
    );
    params.push(likePattern, likePattern, likePattern, likePattern);
  }

  if (minPrice !== null) {
    conditions.push("price >= ?");
    params.push(minPrice);
  }

  if (maxPrice !== null) {
    conditions.push("price <= ?");
    params.push(maxPrice);
  }

  if (brands.length > 0) {
    const placeholders = brands.map(() => "?").join(", ");
    conditions.push(`brand IN (${placeholders})`);
    params.push(...brands);
  }

  if (minRating !== null) {
    conditions.push("rating >= ?");
    params.push(minRating);
  }

  if (inStockOnly) {
    conditions.push("in_stock = 1");
  }

  if (onSaleOnly) {
    conditions.push("discount IS NOT NULL AND discount != ''");
  }

  const whereSql = `WHERE ${conditions.join(" AND ")}`;

  // Rank exact name prefix matches first when sorting by relevance with a query
  let orderBySql = "ORDER BY sort_order ASC";
  const orderParams: Array<string | number> = [];

  switch (sort) {
    case "price-low":
      orderBySql = "ORDER BY price ASC, sort_order ASC";
      break;
    case "price-high":
      orderBySql = "ORDER BY price DESC, sort_order ASC";
      break;
    case "rating":
      orderBySql = "ORDER BY rating DESC, reviews DESC";
      break;
    case "discount":
      orderBySql =
        "ORDER BY CAST(REPLACE(REPLACE(COALESCE(discount, '0'), '-', ''), '%', '') AS INTEGER) DESC, sort_order ASC";
      break;
    case "newest":
      orderBySql = "ORDER BY sort_order DESC";
      break;
    case "featured":
      orderBySql = "ORDER BY sort_order ASC";
      break;
    case "relevance":
    default:
      if (q) {
        const lowerQ = q.toLowerCase();
        orderBySql = `ORDER BY
          CASE
            WHEN LOWER(name) LIKE ? THEN 0
            WHEN LOWER(brand) LIKE ? THEN 1
            WHEN LOWER(category) LIKE ? THEN 2
            ELSE 3
          END ASC,
          rating DESC,
          reviews DESC`;
        orderParams.push(`%${lowerQ}%`, `%${lowerQ}%`, `%${lowerQ}%`);
      } else {
        orderBySql = "ORDER BY sort_order ASC";
      }
      break;
  }

  const totalRow = db
    .prepare(`SELECT COUNT(*) as total FROM products ${whereSql}`)
    .get(...params) as { total: number };
  const totalItems = totalRow.total;
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);
  const offset = (page - 1) * limit;

  const rows = db
    .prepare(
      `SELECT * FROM products ${whereSql} ${orderBySql} LIMIT ? OFFSET ?`
    )
    .all(...params, ...orderParams, limit, offset) as unknown as ProductRow[];

  const totalCatalogRow = db
    .prepare("SELECT COUNT(*) as total FROM products WHERE in_catalog = 1")
    .get() as { total: number };

  const catCountRows = db
    .prepare(
      `SELECT category as name, COUNT(*) as count
       FROM products
       WHERE in_catalog = 1
       GROUP BY category`
    )
    .all() as Array<{ name: string; count: number }>;

  const catCountMap: Record<string, number> = {
    All: totalCatalogRow.total,
  };
  for (const row of catCountRows) {
    catCountMap[row.name] = row.count;
  }

  const categoryFacets = CATEGORY_ORDER.map((cat) => ({
    name: cat,
    count: catCountMap[cat] ?? 0,
  }));

  const brandFacets = db
    .prepare(
      `SELECT brand as name, COUNT(*) as count
       FROM products
       WHERE in_catalog = 1
       GROUP BY brand
       ORDER BY count DESC, brand ASC`
    )
    .all() as Array<{ name: string; count: number }>;

  return NextResponse.json({
    query: q,
    appliedFilters: {
      category: category || "All",
      brands,
      minPrice,
      maxPrice,
      minRating,
      inStockOnly,
      onSaleOnly,
      sort,
    },
    items: rows.map(mapProductRow),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
    },
    facets: {
      categories: categoryFacets,
      brands: brandFacets,
    },
  });
}
