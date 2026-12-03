# Repository Guidelines

## Implemented Architecture & Feature Summary
- **SQLite Backend (`src/lib/db.ts`, `data/farmart.db`)**: Built-in `node:sqlite` (`DatabaseSync`, WAL mode, foreign keys enabled) with 12 tables and 8 query indexes initialized in `src/lib/db.ts` (schema & connection only; no embedded seed data). Canonical seed data lives in the `onboard-seed-data` skill (`.agents/skills/onboard-seed-data/resources/seed-data.json` + `scripts/seed-db.mjs`) providing **41 unified searchable products** (24 base catalog + 4 Top Saver + 6 Best Seller + 7 Just Landing), 8 categories, 4 featured brand offers, 2 hero slides, 1 weekend promo banner, 1 deal campaign, and 6 initial verified product reviews.
- **Storefront, Product & Cart Pages Connected to SQLite**:
  - `/` (`HeroBanners`, `CategorySlider`, `FeaturedBrands`, `TopSaverToday`, `BestSeller`, `JustLanding`, `Header`, `Footer`) load live data from `/api/storefront/banners`, `/api/categories`, `/api/brands/offers`, `/api/deals/top-savers`, `/api/products/best-sellers`, `/api/products/just-landing`, and persist member sign-ups (`POST /api/auth/register`, scrypt hash + `WELCOME15`) and newsletter subscriptions (`POST /api/newsletter/subscribe`, `NEWSLETTER10`).
  - **Header Partial-Search Autocomplete (`src/components/Header.tsx`)**: Debounced live popup powered by `GET /api/search/suggestions` with highlighted partial matches, category/brand quick-filter pills, product previews, and keyboard navigation (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`).
  - `/products`: Full SQLite-backed search, filtering (category, multi-brand, price range, min rating, in-stock, on-sale), sorting, pagination, and facet counts via `GET /api/products` (with dedicated relevance-ranked `GET /api/search`).
  - `/products/[id]`: Loads any of the 41 catalog or homepage products with full `ProductDetail` metadata (`galleryImages`, `highlights`, `nutritionPer100g`, `specifications`), related items, and bundle pairing via `GET /api/products/[id]` (plus dedicated `/related`, `/bundle`, and `GET`/`POST /reviews` endpoints).
  - `/cart` (`src/app/cart/page.tsx`) & Global `CartContext` (`src/context/CartContext.tsx`): Persistent SQLite-backed shopping cart and wishlist shared across all pages via `/api/cart`, `/api/cart/items`, `/api/cart/items/[productId]`, and `/api/wishlist`. Preserves stable insertion order (`ORDER BY c.rowid ASC`) during quantity updates, tracks the $35 free-delivery threshold, supports `WELCOME15` / `NEWSLETTER10` vouchers (`src/lib/cart-pricing.ts`), offers quick-add picks, and completes delivery orders with a receipt confirmation (`Header` "Your Cart" and `CartToast` "View Cart" both link directly to `/cart`).
- **API Documentation (`/docs`, `/api/docs`)**: OpenAPI 3.0.3 spec (`src/lib/openapi.ts`) with interactive Swagger UI (`src/app/docs/page.tsx`) covering all 26 paths / 30 operations across System, Storefront, Search, Products, Reviews, Cart, Wishlist, Auth & Users, and Newsletter.
- **Database ER Diagram (`/mermaid`) & `database` Skill**: Canonical Mermaid `erDiagram` stored in `.agents/skills/database/references/schema.mmd` and documented in `.agents/skills/database/SKILL.md`; rendered interactively with zoom/copy/download at `/mermaid` (`src/app/mermaid/page.tsx` + `src/components/MermaidViewer.tsx`).
- **Automated Tests & Code Coverage Report (`/test-report`)**: Vitest `backend` project covering **87 tests across 12 suites** (41 pure function-level offline unit tests + 46 API integration tests) on isolated `:memory:` SQLite with V8 code coverage (**Lines 91.68% / Statements 90.75% / Functions 97.61% / Branches 83.46%** across 34 backend files in `src/lib/**/*.ts` & `src/app/api/**/*.ts`). `npm run test:unit` runs unit tests 100% offline with zero HTTP/network requests; `npm run test:coverage` outputs CLI + HTML coverage; `npm run test:report` generates `src/data/testReport.json` with test results and per-file coverage rendered interactively at `/test-report` (`src/app/test-report/page.tsx` + `src/components/TestReportViewer.tsx`).
- **Agent Skills & Workspace Convention (Antigravity)**:
  - Open the workspace at `farmart/` (the Git repository root). Keep all project customizations canonically inside `.agents/` (do not duplicate into `.agent/`, `.claude/`, `.codex/`, or `.gemini/`).
  - Project skills (`.agents/skills/`): `database` (`.agents/skills/database/`), `onboard-seed-data` (`.agents/skills/onboard-seed-data/`), and `impeccable` (`.agents/skills/impeccable/`, with Antigravity hooks in `.agents/hooks.json`).
  - User-level global Antigravity skill: `skill-creator` installed at `~/.agents/skills/skill-creator` and symlinked at `~/.gemini/config/skills/skill-creator` for use across all workspaces.

## Project Structure & Module Organization
- `src/app/`: Next.js App Router pages (`/`, `/products`, `/products/[id]`, `/cart`, `/design`, `/overview`, `/docs`, `/mermaid`, `/test-report`), layouts, and REST API route handlers (`src/app/api/**`).
- `src/components/`: Reusable React UI components and layouts (`Header`, `Footer`, `CartToast`, `MermaidViewer`, `TestReportViewer`, `UIPageNode`, storefront & catalog sections).
- `src/context/`: Shared application state (`CartContext` synced with SQLite `/api/cart` & `/api/wishlist`).
- `src/lib/`: Backend & shared core modules — SQLite schema, connection & row mappers (`db.ts`, without embedded seed data), OpenAPI 3.0.3 spec (`openapi.ts`), scrypt + HS256 JWT & input validation (`auth.ts`), cart persistence & validation (`cart.ts`), browser-safe voucher & checkout pricing (`cart-pricing.ts`), category nutrition/specs & bundle pricing (`product-details.ts`), review aggregation & validation (`reviews.ts`), and query/pagination parsing (`query-utils.ts`).
- `src/data/`: Static frontend catalog fixtures (`products.ts`, used by `/design` and `/products/[id]`), generated test & coverage report JSON (`testReport.json`), and UI flow metadata (`uiFlowData.ts`). SQLite seed data is NOT stored here — it lives exclusively in `.agents/skills/onboard-seed-data/resources/seed-data.json`.
- `src/types/`: TypeScript interfaces (`product.ts`) and ambient declarations (`node-sqlite.d.ts`).
- `src/__tests__/`: Vitest backend test suites strictly split into pure function-only offline `unit/` (7 suites) and SQLite API `integration/` (5 suites), plus `helpers/seed-test-db.ts` (seeds `:memory:` SQLite via the `onboard-seed-data` skill).
- `scripts/`: Helper scripts including `generate-test-report.mjs` (merges `data/test-results.json` and `coverage/coverage-summary.json` into `src/data/testReport.json` for `/test-report`).
- `data/` & `coverage/`: Local runtime SQLite database (`farmart.db`), raw test JSON (`test-results.json`), and V8 coverage artifacts (`coverage/`) — all gitignored (`coverage/**` and `.agents/**` are ignored in `eslint.config.mjs`; `.impeccable/*.local.json` and `.impeccable/hook.cache.json` are gitignored).
- `public/`: Static assets including icons, images, and fonts.
- `.agents/skills/database/`: Database architecture & Mermaid ER diagram skill (`SKILL.md`, `references/schema.mmd`) — single source of truth for both agents and `/mermaid`.
- `.agents/skills/onboard-seed-data/`: Repository onboarding & canonical SQLite seed skill (`SKILL.md`, `resources/seed-data.json`, `scripts/seed-db.mjs`, `scripts/seed.mjs`, `references/seed-schema.md`).
- `.agents/skills/impeccable/`: Frontend UI design & review skill (`SKILL.md`, `reference/`, `scripts/impeccable`), wired via `.agents/hooks.json` and configured in `.impeccable/`.

## Build, Test, and Development Commands
- **Prerequisites**: Requires **Node.js >= 22.5** for built-in `node:sqlite`.
- `npm run dev`: Starts the Next.js local development server with Turbopack.
- `npm run build`: Builds the production bundle and runs TypeScript type checking.
- `npm run start`: Starts the Next.js production server locally.
- `npm run lint`: Executes ESLint to verify code quality and style adherence.
- `npm run test:unit`: Runs pure function-level unit tests (`src/__tests__/unit/*.unit.test.ts`) completely offline with zero HTTP/network requests.
- `npm run test:integration`: Runs API route handler integration tests (`src/__tests__/integration/*.integration.test.ts`) against isolated in-memory SQLite.
- `npm run test:backend`: Runs all backend unit & integration tests (`vitest run --project backend`) against isolated in-memory SQLite.
- `npm run test:coverage`: Runs backend tests with V8 code coverage (`text`, `json-summary`, and `coverage/index.html`) across `src/lib/**/*.ts` and `src/app/api/**/*.ts`.
- `npm run test:report`: Runs backend tests with V8 code coverage, writes `data/test-results.json` and `coverage/coverage-summary.json`, and regenerates `src/data/testReport.json` for `/test-report`.
- `npm run storybook` / `npm run build-storybook`: Runs or builds Storybook component docs.
- **Database Onboarding & Seeding** (run from repository root):
  - `node .agents/skills/onboard-seed-data/scripts/seed.mjs`: Idempotent SQLite initialization & seed.
  - `node .agents/skills/onboard-seed-data/scripts/seed.mjs --reset`: Wipes and re-seeds `data/farmart.db`.
  - `node .agents/skills/onboard-seed-data/scripts/seed.mjs --verify-only`: Verifies table row counts.

## Backend API, SQLite Database & Docs Synchronization
- **SQLite Layer (`src/lib/db.ts`)**: Uses Node.js built-in `node:sqlite` (`DatabaseSync`) with WAL mode and foreign keys, initializing 12 tables (`hero_slides`, `promo_banners`, `categories`, `brand_offers`, `products`, `deal_campaigns`, `users`, `newsletter_subscribers`, `product_reviews`, `cart_items`, `wishlist_items`, `recently_viewed`) and 8 indexes via `initSchema(db)`. Supports `FARMART_DB_PATH` override and `resetDbForTesting()`. **Never embed seed data or auto-seeding in `src/lib/db.ts`** — all baseline seed data lives in `.agents/skills/onboard-seed-data/` and must be loaded explicitly via `node .agents/skills/onboard-seed-data/scripts/seed.mjs` (or `seedTestDb()` in tests).
- **Implemented API Endpoints (All 26 paths / 30 OpenAPI operations)**:
  - System & Docs: `GET /api/hello`, `GET /api/docs`
  - Storefront (`/`): `GET /api/storefront/banners`, `GET /api/categories`, `GET /api/brands`, `GET /api/brands/offers`, `GET /api/deals/top-savers`
  - Search (`Header`, `/products`): `GET /api/search` (relevance-ranked search, filters, sorting, pagination, facets), `GET /api/search/suggestions` (autocomplete suggestions)
  - Products (`/`, `/products`, `/products/[id]`): `GET /api/products`, `GET /api/products/best-sellers`, `GET /api/products/just-landing`, `GET /api/products/[id]` (full `ProductDetail` with `galleryImages`, `highlights`, `nutritionPer100g`, `specifications`, `relatedProducts`, `bundleItem`), `GET /api/products/[id]/related`, `GET /api/products/[id]/bundle`
  - Reviews (`/products/[id]`): `GET /api/products/[id]/reviews`, `POST /api/products/[id]/reviews`
  - Cart: `GET /api/cart`, `DELETE /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/[productId]`, `DELETE /api/cart/items/[productId]`
  - Wishlist: `GET /api/wishlist`, `POST /api/wishlist/[productId]/toggle`
  - Auth & Users: `POST /api/auth/register` (salted `scrypt` password hashing), `POST /api/auth/login` (HS256 JWT bearer token), `GET /api/auth/me`, `GET /api/users/me/recently-viewed`, `POST /api/users/me/recently-viewed`
  - Newsletter: `POST /api/newsletter/subscribe`
- **Keep Specs & Diagrams in Sync**:
  - When adding or modifying API endpoints or payloads, update `src/lib/openapi.ts` (served at `/docs` and `/api/docs`).
  - When modifying SQLite tables, columns, indexes, relationships, or seed data, follow the mandatory **Database Skill & Mermaid ER Synchronization** rule below.
- **TypeScript Config Note**: `tsconfig.json` maps `vitest/config` to `./node_modules/vitest/dist/config.d.ts` to work around a circular self-export in `vitest@4` under `moduleResolution: "bundler"`. Keep `src/lib/db.ts` free of runtime `@/` imports (use Node built-ins and `import type` only) so `.agents/skills/onboard-seed-data/scripts/seed.mjs` can import `src/lib/db.ts` directly via Node.js native TypeScript type-stripping.

## Database Skill & Mermaid ER Synchronization (`database`)
Whenever you modify or update **any** feature that introduces, alters, or removes database tables, columns, indexes, relationships, or API data mappings, you **MUST** consult and update the `database` skill in the same change:

1. **Read First**: Inspect `.agents/skills/database/SKILL.md` and `.agents/skills/database/references/schema.mmd` before designing schema or query changes to get the full database overview.
2. **Update Canonical Mermaid ER Diagram (`.agents/skills/database/references/schema.mmd`)**:
   - Reflect every added/changed table, column, PK/UK/FK, index, and relationship. Updating this file automatically updates `/mermaid`.
3. **Update Skill Overview (`.agents/skills/database/SKILL.md`)**:
   - Keep the embedded Mermaid ER block and the Table Reference & API Mapping table in sync with `references/schema.mmd` and `src/lib/db.ts`.
4. **Update Onboarding Seed Data, Reference & Verify**:
   - Never add seed data into `src/lib/db.ts`. Update `.agents/skills/onboard-seed-data/resources/seed-data.json`, `.agents/skills/onboard-seed-data/scripts/seed-db.mjs`, and `.agents/skills/onboard-seed-data/references/seed-schema.md` if schema columns, table counts, or seeded rows changed, then run `node .agents/skills/onboard-seed-data/scripts/seed.mjs --reset` and `npm run test:report`.

## Coding Style & Naming Conventions
- **Language**: TypeScript (`strict: true`).
- **Styling**: Tailwind CSS v4 utility classes.
- **Indentation**: 2 spaces, no tabs.
- **File & Component Naming**:
  - Components and Types: `PascalCase` (e.g., `TaskBoard.tsx`, `Project.ts`).
  - Hooks, helpers, and utilities: `camelCase` (e.g., `useAuth.ts`, `formatDate.ts`).
  - Directories: `kebab-case` or Next.js route conventions (e.g., `(auth)`, `[id]`).

## Testing Guidelines
- Ensure code passes type checking (`npx tsc --noEmit`), linting (`npm run lint`), unit tests (`npm run test:unit`), and backend tests (`npm run test:report`) prior to submitting.
- **Strict Unit Test Rule (Offline & Function-Only)**:
  - Place unit tests in `src/__tests__/unit/*.unit.test.ts`.
  - Unit tests **MUST** test individual pure/helper functions directly (e.g. `src/lib/*`), **MUST NOT** make any HTTP/network requests (`fetch`, `NextRequest`, live URLs, or API route handler calls), and **MUST** run 100% offline without internet access.
  - Extract reusable validation, calculation, and parsing logic from route handlers into `src/lib/` so every business function is directly unit-testable.
- Place API route integration tests in `src/__tests__/integration/*.integration.test.ts` (configured under the `backend` project in `vitest.config.ts`).
- Always isolate SQLite tests with `process.env.FARMART_DB_PATH = ":memory:"` and `resetDbForTesting()` in `beforeEach`/`afterEach` so local `data/farmart.db` is never mutated. Because `getDb()` initializes empty tables only, call `seedTestDb()` from `src/__tests__/helpers/seed-test-db.ts` (backed by `.agents/skills/onboard-seed-data/scripts/seed-db.mjs`) whenever a test requires baseline seeded records.
- After adding or updating backend tests, run `npm run test:report` to keep `/test-report` (`src/data/testReport.json`) up to date.

## UI Flow Overview Synchronization (`/overview`)
Whenever you add a new page/route, modify an existing page's structure, or introduce new cross-page navigation links or modals, you **MUST** update the interactive React Flow architecture overview at `/overview` in the same change.

### Current Registered Routes
- `/` (`src/app/page.tsx`) — Home Storefront (connected to SQLite `/api/*` endpoints)
- `/products` (`src/app/products/page.tsx`) — Product Catalog & Search (connected to `GET /api/products`)
- `/products/[id]` (`src/app/products/[id]/page.tsx`) — Dynamic Product Detail Page (connected to `GET /api/products/[id]` across all 41 SQLite products)
- `/cart` (`src/app/cart/page.tsx`) — Persistent Shopping Cart & Checkout (connected to `/api/cart`, `/api/cart/items`, `/api/cart/items/[productId]`, `/api/wishlist`)
- `/design` (`src/app/design/page.tsx`) — Design System & Tokens (`DESIGN.md` Spec)
- `/overview` (`src/app/overview/page.tsx`) — UI Flow & Sitemap Overview (React Flow Canvas)
- `/docs` (`src/app/docs/page.tsx`) — Interactive Swagger UI (OpenAPI 3.0.3, raw JSON at `/api/docs`)
- `/mermaid` (`src/app/mermaid/page.tsx`) — SQLite Database ER Diagram (Mermaid)
- `/test-report` (`src/app/test-report/page.tsx`) — Backend Unit, Integration & V8 Code Coverage Report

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
