# Repository Guidelines

## Project Structure & Module Organization
- `src/app/`: Next.js App Router pages, layouts, Swagger UI (`/docs`), and REST API route handlers (`src/app/api/**`).
- `src/components/`: Reusable React UI components and layouts (Storefront sections connect to `/api/*` endpoints).
- `src/context/`: React context providers for shared application state (`CartContext`).
- `src/lib/`: Backend core modules — SQLite database layer & auto-seeder (`db.ts`) and OpenAPI 3.0.3 specification (`openapi.ts`).
- `src/data/`: Seed source data (`products.ts`) and UI flow metadata (`uiFlowData.ts`).
- `src/types/`: TypeScript interfaces (`product.ts`) and ambient declarations (`node-sqlite.d.ts`).
- `src/__tests__/`: Vitest backend test suites organized into `unit/` and `integration/`.
- `scripts/`: Helper scripts including `generate-test-report.mjs` (builds `public/test-report.html` from Vitest JSON output).
- `data/`: Local runtime SQLite database (`farmart.db`) and raw test JSON (`test-results.json`) — both gitignored.
- `public/`: Static assets plus generated documentation pages (`mermaid.html` ER diagram and `test-report.html` test report).
- `.agents/skills/onboard-seed-data/`: Repository onboarding & SQLite seed skill (`SKILL.md`, `scripts/seed.mjs`, `references/seed-schema.md`).

## Build, Test, and Development Commands
- **Prerequisites**: Requires **Node.js >= 22.5** for built-in `node:sqlite`.
- `npm run dev`: Starts the Next.js local development server with Turbopack.
- `npm run build`: Builds the production bundle and runs TypeScript type checking.
- `npm run start`: Starts the Next.js production server locally.
- `npm run lint`: Executes ESLint to verify code quality and style adherence.
- `npm run test:backend`: Runs backend unit & integration tests (`vitest run --project backend`) against isolated in-memory SQLite.
- `npm run test:report`: Runs backend tests, writes `data/test-results.json`, and regenerates `public/test-report.html`.
- `npm run storybook` / `npm run build-storybook`: Runs or builds Storybook component docs.
- **Database Onboarding & Seeding** (run from repository root):
  - `node .agents/skills/onboard-seed-data/scripts/seed.mjs`: Idempotent SQLite initialization & seed.
  - `node .agents/skills/onboard-seed-data/scripts/seed.mjs --reset`: Wipes and re-seeds `data/farmart.db`.
  - `node .agents/skills/onboard-seed-data/scripts/seed.mjs --verify-only`: Verifies table row counts.

## Backend API, SQLite Database & Docs Synchronization
- **SQLite Layer (`src/lib/db.ts`)**: Uses Node.js built-in `node:sqlite` (`DatabaseSync`) with WAL mode, auto-initializing 8 tables (`hero_slides`, `promo_banners`, `categories`, `brand_offers`, `products`, `deal_campaigns`, `users`, `newsletter_subscribers`) and 4 product indexes. Supports `FARMART_DB_PATH` override and `resetDbForTesting()`.
- **Implemented API Endpoints**:
  - System & Docs: `GET /api/hello`, `GET /api/docs`
  - Storefront (`/`): `GET /api/storefront/banners`, `GET /api/categories`, `GET /api/brands`, `GET /api/brands/offers`, `GET /api/deals/top-savers`
  - Search (`Header`, `/products`): `GET /api/search` (relevance-ranked search, filters, sorting, pagination, facets), `GET /api/search/suggestions` (autocomplete suggestions)
  - Products (`/`, `/products`): `GET /api/products` (search, category/brand/price/rating/stock/sale filters, sorting, pagination, facets), `GET /api/products/best-sellers`, `GET /api/products/just-landing`
  - Auth & Newsletter: `POST /api/auth/register` (salted `scrypt` password hashing), `POST /api/newsletter/subscribe`
- **Keep Specs & Diagrams in Sync**:
  - When adding or modifying API endpoints or payloads, update `src/lib/openapi.ts` (served at `/docs` and `/api/docs`).
  - When modifying SQLite tables, columns, or seed data in `src/lib/db.ts`, update `public/mermaid.html` (ER diagram) and `.agents/skills/onboard-seed-data/references/seed-schema.md`.
- **TypeScript Config Note**: `tsconfig.json` maps `vitest/config` to `./node_modules/vitest/dist/config.d.ts` to work around a circular self-export in `vitest@4` under `moduleResolution: "bundler"`. Keep `import type` for type-only imports in `src/lib/db.ts`, `src/data/products.ts`, and API routes so Node.js native type-stripping (`scripts/seed.mjs`) stays compatible.

## Coding Style & Naming Conventions
- **Language**: TypeScript (`strict: true`).
- **Styling**: Tailwind CSS v4 utility classes.
- **Indentation**: 2 spaces, no tabs.
- **File & Component Naming**:
  - Components and Types: `PascalCase` (e.g., `TaskBoard.tsx`, `Project.ts`).
  - Hooks, helpers, and utilities: `camelCase` (e.g., `useAuth.ts`, `formatDate.ts`).
  - Directories: `kebab-case` or Next.js route conventions (e.g., `(auth)`, `[id]`).

## Testing Guidelines
- Ensure code passes type checking (`npx tsc --noEmit`), linting (`npm run lint`), and backend tests (`npm run test:report`) prior to submitting.
- Place backend unit tests in `src/__tests__/unit/*.unit.test.ts` and API integration tests in `src/__tests__/integration/*.integration.test.ts` (configured under the `backend` project in `vitest.config.ts`).
- Always isolate SQLite tests with `process.env.FARMART_DB_PATH = ":memory:"` and `resetDbForTesting()` in `beforeEach`/`afterEach` so local `data/farmart.db` is never mutated.
- After adding or updating backend tests, run `npm run test:report` to keep `public/test-report.html` up to date.

## UI Flow Overview Synchronization (`/overview`)
Whenever you add a new page/route, modify an existing page's structure, or introduce new cross-page navigation links or modals, you **MUST** update the interactive React Flow architecture overview at `/overview` in the same change.

### Current Registered Routes
- `/` (`src/app/page.tsx`) — Home Storefront (connected to SQLite `/api/*` endpoints)
- `/products` (`src/app/products/page.tsx`) — Product Catalog & Search (connected to `GET /api/products`)
- `/products/[id]` (`src/app/products/[id]/page.tsx`) — Dynamic Product Detail Page
- `/design` (`src/app/design/page.tsx`) — Design System & Tokens (`DESIGN.md` Spec)
- `/overview` (`src/app/overview/page.tsx`) — UI Flow & Sitemap Overview (React Flow Canvas)
- `/docs` (`src/app/docs/page.tsx`) — Interactive Swagger UI (OpenAPI 3.0.3, raw JSON at `/api/docs`)
- Static Documentation Pages (`public/`): `/mermaid.html` (SQLite ER Diagram) and `/test-report.html` (Backend Test Report)

### Mandatory Checklist When Adding or Updating Pages
1. **Update Route & Link Metadata (`src/data/uiFlowData.ts`)**:
   - Add or update the page definition in `PROJECT_PAGES` (including `id`, `route`, `sampleHref`, `title`, `subtitle`, `filePath`, `routeType`, `queryParams`, `components`, `modals`, `sections`, and `stats`).
   - Register all new incoming and outgoing navigation triggers in `PAGE_FLOW_LINKS` (`sourcePageId`, `targetPageId`, `triggerComponent`, `triggerLabel`, `targetHref`, `category`, and `description`) and recalculate `incomingCount` / `outgoingCount` on affected pages.
2. **Update UI Page Node Wireframe (`src/components/UIPageNode.tsx`)**:
   - Add or update the route's miniature visual layout preview in `MiniPageWireframe` so the `<UIPageNode />` card accurately reflects the page UI on the React Flow canvas.
3. **Update React Flow Canvas Layout & Edges (`src/app/overview/page.tsx`)**:
   - Add node canvas coordinates `(x, y)` in `buildInitialNodes` and register the node accent color in `<MiniMap nodeColor={...} />`.
   - Connect directional `<UIFlowEdge />` definitions in `buildInitialEdges` using the appropriate handles (`top`, `bottom`, `left`, `right`) and `FlowCategory` (`shopping`, `breadcrumb`, `global-nav`, `self-dynamic`, or `system`).
   - If new shared global providers or `<Dialog />` modal overlays are added, update `sharedNodes` in `buildInitialNodes`.

## Commit & Pull Request Guidelines
- **Commit Messages**: Follow Conventional Commits format with concise, imperative descriptions:
  - `feat: add project detail page`
  - `fix: resolve sidebar navigation toggle issue`
  - `refactor: extract status badge component`
- **Pull Requests**:
  - Provide a clear description of changes and link corresponding issues.
  - Include screenshots or screen recordings for all UI updates.
  - Verify that `npx tsc --noEmit`, `npm run lint`, `npm run test:report`, and `npm run build` succeed before requesting review.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
