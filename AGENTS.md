# Repository Guidelines

## Architecture Overview
- **Stack**: Next.js 16 App Router (Turbopack) + React 19 + TypeScript (`strict: true`) + Tailwind CSS v4 + built-in `node:sqlite` (`DatabaseSync`, WAL mode, foreign keys). Requires **Node.js >= 22.5**.
- **Pages**: `/` (Storefront), `/products` (Catalog & Search), `/products/[id]` (Product Detail & Reviews), `/cart` (Cart & Checkout with `WELCOME15`/`NEWSLETTER10`), `/design` (Design System), `/overview` (UI Flow React Flow Canvas), `/docs` (Swagger UI, raw JSON at `/api/docs`), `/mermaid` (DB ER Diagram), `/test-report` (Backend Tests & V8 Coverage).
- **SQLite & Seed Separation**: `src/lib/db.ts` initializes 12 tables and 8 indexes via `initSchema(db)` only. **Never embed seed data, auto-seeding, or runtime `@/` imports in `src/lib/db.ts`** (Node native type-stripping imports it directly from `scripts/seed.mjs`). All baseline seed data lives in `.agents/skills/onboard-seed-data/`.
- **Workspace Convention (Antigravity)**: Open the workspace at `farmart/` (Git repo root). Keep all project customizations canonically in `.agents/` (do not duplicate into `.agent/`, `.claude/`, `.codex/`, or `.gemini/`).

## Project Structure
- `src/app/`: App Router pages and 26 REST API route handlers (`src/app/api/**`).
- `src/components/` & `src/context/`: UI components and global `CartContext` (synced with `/api/cart` & `/api/wishlist`).
- `src/lib/`: Core backend/shared modules (`db.ts`, `openapi.ts`, `auth.ts`, `cart.ts`, `cart-pricing.ts`, `product-details.ts`, `reviews.ts`, `query-utils.ts`).
- `src/data/`: Static frontend fixtures (`products.ts`), generated test report (`testReport.json`), and UI flow metadata (`uiFlowData.ts`).
- `src/__tests__/`: Vitest `backend` suites (`unit/`, `integration/`, `helpers/seed-test-db.ts`).
- `scripts/`: Utility scripts including `generate-test-report.mjs`.
- `data/` & `coverage/`: Local SQLite DB (`farmart.db`) and test/coverage outputs (gitignored; `coverage/**` and `.agents/**` ignored in `eslint.config.mjs`; `.impeccable/*.local.json` and `.impeccable/hook.cache.json` gitignored).
- `.agents/`: Canonical Antigravity skills, rules, workflows, and hooks (`.agents/hooks.json`).

## Project Skills (Use On-Demand)
Consult the matching skill in `.agents/skills/` before editing related areas:

| Skill | When You MUST Use It |
| --- | --- |
| **`database`** | Modifying SQLite tables, columns, indexes, relationships, or Mermaid ER diagram (`/mermaid`). |
| **`onboard-seed-data`** | Onboarding, seeding/resetting `data/farmart.db`, or editing canonical seed records (`resources/seed-data.json`). |
| **`api-openapi-sync`** | Adding or changing any `src/app/api/**` endpoint, payload, or `src/lib/openapi.ts` (`/docs`). |
| **`backend-testing`** | Writing/updating Vitest `unit/` (100% offline pure functions) or `integration/` (`:memory:` SQLite + `seedTestDb()`) tests, or refreshing `/test-report`. |
| **`ui-flow-overview`** | Adding/modifying any page route, navigation link, modal, or `/overview` React Flow canvas. |
| **`impeccable`** | Designing, auditing, or polishing frontend UI (`DESIGN.md`, `.impeccable/`, `.agents/hooks.json`). |
| **`graphify`** | Querying codebase architecture via `graphify-out/` knowledge graph (`.agents/rules/graphify.md`). |
| **`skill-creator`** *(global)* | Creating, editing, or evaluating Antigravity skills (`~/.gemini/config/skills/skill-creator`). |

## Common Commands
- `npm run dev` / `npm run build` / `npm run start` — Next.js dev, production build + typecheck, start.
- `npx tsc --noEmit` & `npm run lint` — TypeScript check and ESLint.
- `npm run test:unit` / `npm run test:integration` / `npm run test:backend` / `npm run test:coverage` / `npm run test:report` — Vitest suites, V8 coverage, and `/test-report` JSON generation.
- `npm run storybook` / `npm run build-storybook` — Storybook component docs.
- `node .agents/skills/onboard-seed-data/scripts/seed.mjs [--reset|--verify-only]` — Seed, reset, or verify `data/farmart.db`.

## Coding Style, TypeScript & Commits
- **Style**: TypeScript (`strict: true`), Tailwind CSS v4, 2-space indentation, no tabs.
- **Naming**: `PascalCase` for components/types; `camelCase` for hooks/helpers/utilities; `kebab-case` or Next.js conventions for directories.
- **TypeScript Config Note**: `tsconfig.json` maps `vitest/config` to `./node_modules/vitest/dist/config.d.ts` to work around a circular self-export in `vitest@4` under `moduleResolution: "bundler"`. Keep `import type` for type-only imports.
- **Commits & PRs**: Follow Conventional Commits (`feat:`, `fix:`, `refactor:`). Before requesting review, verify `npx tsc --noEmit`, `npm run lint`, `npm run test:report`, and `npm run build` succeed, and include screenshots for UI changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
