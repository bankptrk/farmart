import { describe, it, expect } from "vitest";
import {
  calculateReviewSummary,
  deriveAuthorName,
  parsePositiveInt,
  validateReviewInput,
} from "@/lib/reviews";

describe("Reviews Helper Unit Tests (Pure Functions)", () => {
  describe("parsePositiveInt()", () => {
    it("parses valid integers and clamps to [1, max]", () => {
      expect(parsePositiveInt("5", 10, 50)).toBe(5);
      expect(parsePositiveInt("100", 10, 50)).toBe(50);
      expect(parsePositiveInt("-3", 10, 50)).toBe(1);
      expect(parsePositiveInt("0", 10, 50)).toBe(1);
      expect(parsePositiveInt("3.9", 10, 50)).toBe(3);
    });

    it("falls back when input is null, empty, or non-numeric", () => {
      expect(parsePositiveInt(null, 10, 50)).toBe(10);
      expect(parsePositiveInt("", 10, 50)).toBe(10);
      expect(parsePositiveInt("abc", 10, 50)).toBe(10);
    });
  });

  describe("deriveAuthorName()", () => {
    it("formats email local-part into capitalized display name", () => {
      expect(deriveAuthorName("jane.doe@example.com")).toBe("Jane Doe");
      expect(deriveAuthorName("marcus_lindqvist-jr@farmart.com")).toBe(
        "Marcus Lindqvist Jr"
      );
      expect(deriveAuthorName("...@example.com")).toBe("Verified Member");
    });
  });

  describe("calculateReviewSummary()", () => {
    it("computes weighted average rating and percentage distribution", () => {
      const summary = calculateReviewSummary(
        [
          { rating: 5, count: 2 },
          { rating: 4, count: 1 },
        ],
        5
      );

      expect(summary).toEqual({
        averageRating: 4.7,
        totalReviews: 3,
        distribution: {
          "5": 67,
          "4": 33,
          "3": 0,
          "2": 0,
          "1": 0,
        },
      });
    });

    it("uses fallback rating and zeroed distribution when there are no reviews", () => {
      const summary = calculateReviewSummary([], 4.8);
      expect(summary).toEqual({
        averageRating: 4.8,
        totalReviews: 0,
        distribution: { "5": 0, "4": 0, "3": 0, "2": 0, "1": 0 },
      });
    });
  });

  describe("validateReviewInput()", () => {
    it("accepts valid rating (1-5), trimmed comment (>= 5 chars), and optional authorName", () => {
      expect(
        validateReviewInput({
          rating: 5,
          comment: "  Fresh and delicious berries!  ",
          authorName: "  Eleanor  ",
        })
      ).toEqual({
        ok: true,
        rating: 5,
        comment: "Fresh and delicious berries!",
        providedAuthor: "Eleanor",
      });
    });

    it("rejects out-of-range ratings, non-integers, and short comments", () => {
      expect(
        validateReviewInput({ rating: 0, comment: "Valid comment text" })
      ).toMatchObject({ ok: false, error: "INVALID_RATING" });

      expect(
        validateReviewInput({ rating: 4.5, comment: "Valid comment text" })
      ).toMatchObject({ ok: false, error: "INVALID_RATING" });

      expect(
        validateReviewInput({ rating: 5, comment: "Nice" })
      ).toMatchObject({ ok: false, error: "INVALID_COMMENT" });
    });
  });
});
