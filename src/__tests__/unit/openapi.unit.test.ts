import { describe, it, expect } from "vitest";
import { openApiSpec } from "@/lib/openapi";

describe("OpenAPI Specification Unit Tests", () => {
  it("declares valid OpenAPI 3.0.3 metadata", () => {
    expect(openApiSpec.openapi).toBe("3.0.3");
    expect(openApiSpec.info.title).toBe("Farmart Grocery API");
    expect(openApiSpec.info.version).toBeTruthy();
    expect(openApiSpec.tags.length).toBeGreaterThanOrEqual(7);
  });

  it("documents all implemented backend endpoints", () => {
    const paths = Object.keys(openApiSpec.paths);
    const implementedPaths = [
      "/api/hello",
      "/api/docs",
      "/api/storefront/banners",
      "/api/categories",
      "/api/brands",
      "/api/brands/offers",
      "/api/deals/top-savers",
      "/api/search",
      "/api/search/suggestions",
      "/api/products",
      "/api/products/best-sellers",
      "/api/products/just-landing",
      "/api/auth/register",
      "/api/newsletter/subscribe",
    ];

    for (const p of implementedPaths) {
      expect(paths).toContain(p);
    }
  });

  it("resolves every internal $ref schema in components.schemas", () => {
    const schemaNames = new Set(Object.keys(openApiSpec.components.schemas));
    const refs: string[] = [];

    const collectRefs = (node: unknown) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) {
        node.forEach(collectRefs);
        return;
      }
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (k === "$ref" && typeof v === "string") {
          refs.push(v);
        } else {
          collectRefs(v);
        }
      }
    };

    collectRefs(openApiSpec);
    expect(refs.length).toBeGreaterThan(0);

    for (const ref of refs) {
      expect(ref.startsWith("#/components/schemas/")).toBe(true);
      const name = ref.replace("#/components/schemas/", "");
      expect(schemaNames.has(name)).toBe(true);
    }
  });
});
