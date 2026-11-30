# Farmart Grocery — Seed Data & Onboarding Reference

## SQLite Database Location
- Default path: `data/farmart.db` (overridable via `FARMART_DB_PATH` env var or `--db` flag)
- Source of truth for schema & initial seed: `src/lib/db.ts` and `src/data/products.ts`
- Runtime requirement: **Node.js >= 22.5** (uses built-in `node:sqlite`, zero native compilation required)

## Seeded Tables & Expected Record Counts

| Table | Expected Rows | Purpose / Used By |
| --- | ---: | --- |
| `hero_slides` | 2 | Homepage hero carousel (`GET /api/storefront/banners`) |
| `promo_banners` | 1 | Homepage right-hand weekend promo banner (`GET /api/storefront/banners`) |
| `categories` | 8 | Department slider, Header dropdown, catalog filters (`GET /api/categories`) |
| `brand_offers` | 4 | Featured Brands promo cards (`GET /api/brands/offers`) |
| `products` | 41 | Unified product table (`in_catalog=1`: 24, `top_saver`: 4, `best_seller`: 6, `just_landing`: 7) |
| `deal_campaigns` | 1 | `top-saver-today` countdown expiry timestamp (`GET /api/deals/top-savers`) |
| `users` | 0 (runtime) | Member sign-up 15% OFF (`POST /api/auth/register`) |
| `newsletter_subscribers` | 0 (runtime) | Footer £10 off newsletter (`POST /api/newsletter/subscribe`) |

## Key Development URLs (after `npm run dev`)

| URL | Description |
| --- | --- |
| `http://localhost:3000/` | Farmart Grocery Storefront homepage |
| `http://localhost:3000/products` | Search & Catalog page (backed by `GET /api/products`) |
| `http://localhost:3000/docs` | Interactive Swagger UI (OpenAPI 3.0.3) |
| `http://localhost:3000/api/docs` | Raw OpenAPI 3.0.3 JSON specification |
| `http://localhost:3000/mermaid.html` | SQLite Database ER Diagram (Mermaid) |
| `http://localhost:3000/test-report.html` | Backend Unit + Integration Test Report |

## Verification Commands

- **Verify seed state**: `node .agents/skills/onboard-seed-data/scripts/seed.mjs --verify-only`
- **Reset & re-seed DB**: `node .agents/skills/onboard-seed-data/scripts/seed.mjs --reset`
- **Run backend unit + integration tests**: `npm run test:backend`
- **Regenerate HTML test report**: `npm run test:report`
