export interface ReviewStatsRow {
  rating: number;
  count: number;
}

export interface ReviewDistribution {
  "5": number;
  "4": number;
  "3": number;
  "2": number;
  "1": number;
}

export interface ReviewSummary {
  averageRating: number;
  totalReviews: number;
  distribution: ReviewDistribution;
}

export type ValidateReviewResult =
  | {
      ok: true;
      rating: number;
      comment: string;
      providedAuthor: string;
    }
  | {
      ok: false;
      error: "INVALID_RATING" | "INVALID_COMMENT";
      message: string;
    };

export function parsePositiveInt(
  value: string | null,
  fallback: number,
  max: number
): number {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(1, Math.floor(parsed)));
}

export function deriveAuthorName(email: string): string {
  const local = email.split("@")[0] ?? "Member";
  const cleaned = local.replace(/[._-]+/g, " ").trim();
  if (!cleaned) return "Verified Member";
  return cleaned
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function calculateReviewSummary(
  statsRows: ReviewStatsRow[],
  fallbackRating: number
): ReviewSummary {
  const countsByStar: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let totalReviews = 0;
  let weightedSum = 0;

  for (const row of statsRows) {
    const count = Number(row.count);
    if (!Number.isFinite(count) || count <= 0) continue;
    const star = Math.min(5, Math.max(1, Math.round(row.rating)));
    countsByStar[star] = (countsByStar[star] ?? 0) + count;
    totalReviews += count;
    weightedSum += star * count;
  }

  const averageRating =
    totalReviews > 0
      ? Number((weightedSum / totalReviews).toFixed(1))
      : Number(fallbackRating);

  const distribution: ReviewDistribution = {
    "5": totalReviews > 0 ? Math.round((countsByStar[5] / totalReviews) * 100) : 0,
    "4": totalReviews > 0 ? Math.round((countsByStar[4] / totalReviews) * 100) : 0,
    "3": totalReviews > 0 ? Math.round((countsByStar[3] / totalReviews) * 100) : 0,
    "2": totalReviews > 0 ? Math.round((countsByStar[2] / totalReviews) * 100) : 0,
    "1": totalReviews > 0 ? Math.round((countsByStar[1] / totalReviews) * 100) : 0,
  };

  return {
    averageRating,
    totalReviews,
    distribution,
  };
}

export function validateReviewInput(body: {
  rating?: unknown;
  comment?: unknown;
  authorName?: unknown;
}): ValidateReviewResult {
  const rating = body.rating;
  if (
    typeof rating !== "number" ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    return {
      ok: false,
      error: "INVALID_RATING",
      message: "Rating must be an integer between 1 and 5.",
    };
  }

  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  if (comment.length < 5) {
    return {
      ok: false,
      error: "INVALID_COMMENT",
      message: "Comment must be at least 5 characters long.",
    };
  }

  const providedAuthor =
    typeof body.authorName === "string" ? body.authorName.trim() : "";

  return {
    ok: true,
    rating,
    comment,
    providedAuthor,
  };
}
