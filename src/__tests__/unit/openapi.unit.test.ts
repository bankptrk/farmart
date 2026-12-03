import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { openApiSpec } from "@/lib/openapi";

describe("OpenAPI Specification Unit Tests", () => {
  it("declares valid OpenAPI 3.0.3 metadata", () => {
    expect(openApiSpec.openapi).toBe("3.0.3");
    expect(openApiSpec.info.title).toBe("Farmart Grocery API");
    expect(openApiSpec.info.version).toBeTruthy();
    expect(openApiSpec.tags.length).toBeGreaterThanOrEqual(9);
  });

  it("documents all 23 backend endpoint paths and maps each to an implemented route handler", () => {
    const paths = Object.keys(openApiSpec.paths);
    const expectedPaths = [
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
      "/api/products/{id}",
      "/api/products/{id}/related",
      "/api/products/{id}/bundle",
      "/api/products/{id}/reviews",
      "/api/cart",
      "/api/cart/items",
      "/api/cart/items/{productId}",
      "/api/wishlist",
      "/api/wishlist/{productId}/toggle",
      "/api/auth/register",
      "/api/auth/login",
      "/api/auth/me",
      "/api/users/me/recently-viewed",
      "/api/newsletter/subscribe",
    ];

    for (const p of expectedPaths) {
      expect(paths).toContain(p);
    }

    // Verify every documented OpenAPI path exists as a Next.js App Router route.ts
    for (const apiPath of paths) {
      const relativeRoute = apiPath
        .replace(/^\//, "")
        .replace(/\{([^}]+)\}/g, "[$1]");
      const routeFile = path.join(process.cwd(), "src", "app", relativeRoute, "route.ts");
      expect(fs.existsSync(routeFile), `Missing route handler for ${apiPath} (${routeFile})`).toBe(
        true
      );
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
