import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getDb,
  mapReviewRow,
  type ProductReviewRow,
  type ProductRow,
} from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  calculateReviewSummary,
  deriveAuthorName,
  parsePositiveInt,
  validateReviewInput,
} from "@/lib/reviews";
import { calculateTotalPages } from "@/lib/query-utils";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();

  const product = db
    .prepare("SELECT id, rating FROM products WHERE id = ? LIMIT 1")
    .get(id) as Pick<ProductRow, "id" | "rating"> | undefined;

  if (!product) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: `Product "${id}" not found.` },
      { status: 404 }
    );
  }

  const page = parsePositiveInt(request.nextUrl.searchParams.get("page"), 1, 1000);
  const limit = parsePositiveInt(request.nextUrl.searchParams.get("limit"), 10, 50);
  const offset = (page - 1) * limit;

  const statsRows = db
    .prepare(
      `SELECT rating, COUNT(*) as count
       FROM product_reviews
       WHERE product_id = ?
       GROUP BY rating`
    )
    .all(id) as Array<{ rating: number; count: number }>;

  const { averageRating, totalReviews, distribution } = calculateReviewSummary(
    statsRows,
    product.rating
  );

  const reviewRows = db
    .prepare(
      `SELECT * FROM product_reviews
       WHERE product_id = ?
       ORDER BY created_at DESC, rowid DESC
       LIMIT ? OFFSET ?`
    )
    .all(id, limit, offset) as unknown as ProductReviewRow[];

  return NextResponse.json({
    averageRating,
    totalReviews,
    distribution,
    items: reviewRows.map(mapReviewRow),
    pagination: {
      page,
      limit,
      totalItems: totalReviews,
      totalPages: calculateTotalPages(totalReviews, limit),
    },
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();

  const product = db
    .prepare("SELECT id FROM products WHERE id = ? LIMIT 1")
    .get(id) as { id: string } | undefined;

  if (!product) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: `Product "${id}" not found.` },
      { status: 404 }
    );
  }

  let body: { rating?: unknown; comment?: unknown; authorName?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const validated = validateReviewInput(body);
  if (!validated.ok) {
    return NextResponse.json(
      { error: validated.error, message: validated.message },
      { status: 400 }
    );
  }

  const authUser = getAuthenticatedUser(request);
  const authorName =
    validated.providedAuthor ||
    (authUser ? deriveAuthorName(authUser.email) : "Farmart Shopper");
  const verified = authUser ? 1 : 0;

  const reviewId = `rev-${crypto.randomUUID().slice(0, 8)}`;
  const createdAt = new Date().toISOString();

  db.exec("BEGIN TRANSACTION");
  try {
    db.prepare(
      `INSERT INTO product_reviews (id, product_id, user_id, author_name, rating, comment, verified, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      reviewId,
      id,
      authUser?.id ?? null,
      authorName,
      validated.rating,
      validated.comment,
      verified,
      createdAt
    );

    const agg = db
      .prepare(
        `SELECT COUNT(*) as total, AVG(rating) as avg_rating
         FROM product_reviews
         WHERE product_id = ?`
      )
      .get(id) as { total: number; avg_rating: number };

    db.prepare(
      `UPDATE products
       SET rating = ?, reviews = ?
       WHERE id = ?`
    ).run(Number(agg.avg_rating.toFixed(1)), Number(agg.total), id);

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return NextResponse.json(
    {
      id: reviewId,
      productId: id,
      authorName,
      rating: validated.rating,
      comment: validated.comment,
      verified: Boolean(verified),
      createdAt,
    },
    { status: 201 }
  );
}
