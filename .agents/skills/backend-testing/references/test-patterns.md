# Backend Test Templates & Patterns

## 1. Pure Offline Unit Test (`src/__tests__/unit/<module>.unit.test.ts`)

Use for validation, formatting, pricing, crypto, parsing, and row mappers in `src/lib/`.

```ts
import { describe, it, expect } from "vitest";
import { myPureHelper } from "@/lib/my-module";

describe("My Module Unit Tests", () => {
  it("handles valid input deterministically", () => {
    expect(myPureHelper("valid")).toEqual({ ok: true });
  });

  it("rejects invalid edge cases", () => {
    expect(myPureHelper("")).toMatchObject({ ok: false });
  });
});
```

## 2. Isolated `:memory:` SQLite Helper Unit Test

Use only when testing a `src/lib/` function that directly queries SQLite (e.g. `db.ts`, `cart.ts`).

```ts
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getDb, resetDbForTesting } from "@/lib/db";
import { seedTestDb } from "../helpers/seed-test-db";

describe("SQLite Helper Unit Tests", () => {
  beforeEach(() => {
    process.env.FARMART_DB_PATH = ":memory:";
    resetDbForTesting();
    seedTestDb(); // Omit if testing empty-table behavior
  });

  afterEach(() => {
    resetDbForTesting();
    delete process.env.FARMART_DB_PATH;
  });

  it("queries expected seeded rows", () => {
    const db = getDb();
    const row = db.prepare("SELECT COUNT(*) as c FROM products").get() as { c: number };
    expect(Number(row.c)).toBe(41);
  });
});
```

## 3. API Route Integration Test (`src/__tests__/integration/<feature>.integration.test.ts`)

Use to exercise Next.js App Router handlers end-to-end against isolated `:memory:` SQLite.

```ts
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { resetDbForTesting } from "@/lib/db";
import { seedTestDb } from "../helpers/seed-test-db";
import { GET, POST } from "@/app/api/example/route";

function makeReq(
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string }
) {
  return new NextRequest(`http://localhost:3000${url}`, init);
}

describe("Example API Integration Tests", () => {
  beforeEach(() => {
    process.env.FARMART_DB_PATH = ":memory:";
    resetDbForTesting();
    seedTestDb();
  });

  afterEach(() => {
    resetDbForTesting();
    delete process.env.FARMART_DB_PATH;
  });

  it("returns 200 with expected payload", async () => {
    const res = await GET(makeReq("/api/example"));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toBeDefined();
  });
});
```

## Current Suite Inventory (12 Suites / 87 Tests)

- **Unit (`src/__tests__/unit/`)**: `auth.unit.test.ts`, `cart.unit.test.ts`,
  `db.unit.test.ts`, `openapi.unit.test.ts`, `product-details.unit.test.ts`,
  `query-utils.unit.test.ts`, `reviews.unit.test.ts`
- **Integration (`src/__tests__/integration/`)**:
  `auth-and-newsletter.integration.test.ts`, `cart-and-wishlist.integration.test.ts`,
  `products-detail-and-reviews.integration.test.ts`,
  `products-search.integration.test.ts`, `system-and-storefront.integration.test.ts`
