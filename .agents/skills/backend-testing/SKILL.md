---
name: backend-testing
description: >-
  Write, organize, and run Vitest backend unit tests, API route integration
  tests, V8 code coverage, and `/test-report` data generation for Farmart
  Grocery. Make sure to use this skill whenever adding or updating tests under
  `src/__tests__/`, refactoring `src/lib/` or `src/app/api/`, improving code
  coverage, debugging test failures, or refreshing `src/data/testReport.json`.
---

# Backend Testing & Coverage Guide (`backend-testing`)

Use this skill to follow Farmart Grocery's strict separation between offline
unit tests and in-memory SQLite API integration tests, and to keep the
interactive `/test-report` dashboard synchronized.

## Test Architecture

All backend tests run under the Vitest `backend` project (`environment: "node"`)
configured in `vitest.config.ts`:

| Suite Type | Directory | Scope & Isolation Rules |
| --- | --- | --- |
| **Unit Tests** | `src/__tests__/unit/*.unit.test.ts` | Pure helper/business functions in `src/lib/*`. **100% offline**: zero `fetch`, `NextRequest`, live URLs, or route handler calls. |
| **Integration Tests** | `src/__tests__/integration/*.integration.test.ts` | Next.js App Router handlers (`src/app/api/**/route.ts`) invoked with `NextRequest` against isolated `:memory:` SQLite. |
| **Test Helpers** | `src/__tests__/helpers/seed-test-db.ts` | Seeds `:memory:` SQLite via the canonical `onboard-seed-data` skill (`seedDatabase(getDb())`). |

## Core Rules

1. **Keep Unit Tests Strictly Offline & Function-Only**
   - Extract reusable validation, pricing, query parsing, auth crypto, and
     mapping logic out of route handlers into `src/lib/` so business rules are
     directly unit-testable without HTTP layers.
   - Never import `NextRequest`, call route handlers, or touch the network from
     `src/__tests__/unit/*.unit.test.ts`.
2. **Isolate SQLite State in Every Test**
   - Always set `process.env.FARMART_DB_PATH = ":memory:"` and call
     `resetDbForTesting()` in both `beforeEach` and `afterEach` (and `delete
     process.env.FARMART_DB_PATH` in `afterEach`) so local `data/farmart.db` is
     never mutated.
   - Because `getDb()` initializes empty tables only (no auto-seeding in
     `src/lib/db.ts`), call `seedTestDb()` from `../helpers/seed-test-db` inside
     `beforeEach` whenever the test expects baseline catalog/category/review
     records.
3. **Keep `/test-report` Up to Date**
   - Coverage targets `src/lib/**/*.ts` and `src/app/api/**/*.ts` via V8.
   - After adding or modifying backend tests or backend modules, always run
     `npm run test:report` so `src/data/testReport.json` reflects the latest
     pass counts and per-file coverage metrics rendered at `/test-report`.

See [references/test-patterns.md](./references/test-patterns.md) for copy-paste
templates for both unit and integration test suites.

## Commands

Run from `farmart/`:

```bash
npm run test:unit         # Pure offline unit tests only (src/__tests__/unit)
npm run test:integration  # API route integration tests only (src/__tests__/integration)
npm run test:backend      # All backend unit + integration tests
npm run test:coverage     # Backend tests + V8 CLI & HTML coverage (coverage/index.html)
npm run test:report       # Full backend tests + coverage + regenerate src/data/testReport.json
```

## Verification Checklist

Before finishing any backend or test change:
1. Run `npm run test:unit` and verify all unit suites pass offline.
2. Run `npm run test:report` and confirm all backend suites pass and
   `src/data/testReport.json` is updated cleanly.
3. Run `npx tsc --noEmit && npm run lint` to verify zero type or lint errors.
