import { describe, it, expect } from "vitest";
import {
  calculateTotalPages,
  clampPagination,
  parseBooleanParam,
  parseBrandsParam,
  parseNumberParam,
} from "@/lib/query-utils";

describe("Query & Pagination Helper Unit Tests (Pure Functions)", () => {
  describe("parseBooleanParam()", () => {
    it("parses 'true' and '1' as true, everything else as false", () => {
      expect(parseBooleanParam("true")).toBe(true);
      expect(parseBooleanParam("1")).toBe(true);
      expect(parseBooleanParam("false")).toBe(false);
      expect(parseBooleanParam("0")).toBe(false);
      expect(parseBooleanParam(null)).toBe(false);
      expect(parseBooleanParam("")).toBe(false);
    });
  });

  describe("parseNumberParam()", () => {
    it("parses finite numeric strings and returns null otherwise", () => {
      expect(parseNumberParam("12.5")).toBe(12.5);
      expect(parseNumberParam("0")).toBe(0);
      expect(parseNumberParam("")).toBeNull();
      expect(parseNumberParam("   ")).toBeNull();
      expect(parseNumberParam(null)).toBeNull();
      expect(parseNumberParam("NaN")).toBeNull();
      expect(parseNumberParam("Infinity")).toBeNull();
    });
  });

  describe("parseBrandsParam()", () => {
    it("splits comma-separated brand names and trims whitespace", () => {
      expect(parseBrandsParam("Farmart, Green Harvest , ,Ocean Delight")).toEqual([
        "Farmart",
        "Green Harvest",
        "Ocean Delight",
      ]);
      expect(parseBrandsParam(null)).toEqual([]);
      expect(parseBrandsParam("   ")).toEqual([]);
    });
  });

  describe("clampPagination()", () => {
    it("clamps page >= 1 and limit within [1, maxLimit] and computes offset", () => {
      expect(clampPagination(null, null)).toEqual({
        page: 1,
        limit: 12,
        offset: 0,
      });
      expect(clampPagination("3", "10")).toEqual({
        page: 3,
        limit: 10,
        offset: 20,
      });
      expect(clampPagination("-2", "999", 12, 60)).toEqual({
        page: 1,
        limit: 60,
        offset: 0,
      });
      expect(clampPagination("2.9", "0")).toEqual({
        page: 2,
        limit: 1,
        offset: 1,
      });
    });
  });

  describe("calculateTotalPages()", () => {
    it("calculates page counts accurately including zero-item responses", () => {
      expect(calculateTotalPages(0, 12)).toBe(0);
      expect(calculateTotalPages(41, 12)).toBe(4);
      expect(calculateTotalPages(24, 12)).toBe(2);
      expect(calculateTotalPages(10, 0)).toBe(0);
    });
  });
});
