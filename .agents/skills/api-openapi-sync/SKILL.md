---
name: api-openapi-sync
description: >-
  Design, add, or modify Next.js REST API route handlers under `src/app/api/**`
  and keep the OpenAPI 3.0.3 specification (`src/lib/openapi.ts`, served at
  `/docs` and `/api/docs`) synchronized for Farmart Grocery. Make sure to use
  this skill whenever creating or changing any API endpoint, request/response
  payload, query parameter, HTTP status code, Swagger docs, or
  `src/lib/openapi.ts`.
---

# Backend API & OpenAPI Synchronization (`api-openapi-sync`)

Use this skill whenever adding, removing, or modifying any REST API route under
`src/app/api/**` so the OpenAPI 3.0.3 spec (`src/lib/openapi.ts`), Swagger UI
(`/docs`), and contract tests (`src/__tests__/unit/openapi.unit.test.ts`) stay
100% aligned.

## Key Files

- Route handlers: `src/app/api/**/route.ts`
- OpenAPI 3.0.3 spec: `src/lib/openapi.ts` (exported as `openApiSpec`)
- Raw JSON endpoint: `src/app/api/docs/route.ts` (`Cache-Control: no-store`)
- Interactive Swagger UI: `src/app/docs/page.tsx`
- Contract unit test: `src/__tests__/unit/openapi.unit.test.ts`
- Full endpoint catalog: [references/api-catalog.md](./references/api-catalog.md)

## Workflow When Adding or Updating an API Endpoint

1. **Extract Reusable Business Logic into `src/lib/`**
   - Place pure validation, parsing, pricing, and aggregation helpers in
     `src/lib/` rather than inlining them inside `route.ts` so they remain
     unit-testable offline.
   - Keep `import type` for type-only imports across API routes and `src/lib/`.
2. **Implement / Update Route Handler (`src/app/api/.../route.ts`)**
   - Access SQLite via `getDb()` from `@/lib/db` and map rows with
     `mapProductRow()` / `mapReviewRow()`.
   - Return clear HTTP status codes (`200`, `201`, `400`, `401`, `404`, `409`)
     with structured JSON error payloads (`{ error, message }`).
3. **Update OpenAPI 3.0.3 Spec (`src/lib/openapi.ts`)**
   - Register every path using OpenAPI braces (`{id}`, `{productId}`) matching
     Next.js dynamic segments (`[id]`, `[productId]`).
   - Document HTTP methods, `tags`, query/path parameters, `requestBody`, and
     response schemas.
   - Define reusable models in `components.schemas` and reference them via
     `#/components/schemas/<Name>` (validated automatically by
     `openapi.unit.test.ts`).
4. **Update Contract & Integration Tests**
   - Add any new API path to `expectedPaths` in
     `src/__tests__/unit/openapi.unit.test.ts`.
   - Add integration test cases under `src/__tests__/integration/` (see the
     `backend-testing` skill).
   - If the endpoint changes SQLite tables, columns, or relationships, also
     follow the `database` skill.
5. **Update Catalog Reference**
   - Keep [references/api-catalog.md](./references/api-catalog.md) synchronized
     when adding or removing endpoints.

## Verification

1. Run the 2-way route ↔ OpenAPI sync checker:
   ```bash
   node .agents/skills/api-openapi-sync/scripts/check-openapi-sync.mjs
   ```
2. Run the OpenAPI contract test and full backend test report:
   ```bash
   npx vitest run --project backend src/__tests__/unit/openapi.unit.test.ts
   npm run test:report
   ```
3. Run `npx tsc --noEmit && npm run lint`.
