---
name: onboard-seed-data
description: >-
  Onboard a new developer or reset the local Farmart Grocery Next.js + SQLite
  development environment by installing dependencies, initializing and seeding
  the SQLite database (`data/farmart.db`), verifying seeded data and backend
  tests, and surfacing key local development URLs. Use when the user asks to
  onboard, set up the project, seed initial data, reset the local database, or
  get ready to start development.
---

# Onboard & Seed Data Runbook

Use this skill to bootstrap or reset the **Farmart Grocery** local development
environment so the Next.js storefront, search catalog, Swagger docs, and SQLite
backend are ready to use immediately.

## Prerequisites Check

1. Verify **Node.js >= 22.5** (required for built-in `node:sqlite`):
   ```bash
   node -v
   ```
2. Ensure `node_modules` is installed; if missing, run:
   ```bash
   npm install
   ```

## Step 1: Seed (or Reset) the SQLite Database

Run the helper script [scripts/seed.mjs](./scripts/seed.mjs) from the repository root:

- **First-time setup / idempotent seed** (keeps existing DB data if already seeded):
  ```bash
  node .agents/skills/onboard-seed-data/scripts/seed.mjs
  ```
- **Clean reset & re-seed** (wipes `data/farmart.db` and seeds fresh data + refreshed deal countdown):
  ```bash
  node .agents/skills/onboard-seed-data/scripts/seed.mjs --reset
  ```
- **Custom DB path** (optional):
  ```bash
  node .agents/skills/onboard-seed-data/scripts/seed.mjs --db /path/to/custom.db
  ```

This script reuses `src/lib/db.ts` as the single source of truth so seed data
never drifts from the application schema. See
[references/seed-schema.md](./references/seed-schema.md) for the full table
schema and expected row counts.

## Step 2: Validate Seeded Data & Backend Health

1. Confirm all 8 SQLite tables are populated with expected counts:
   ```bash
   node .agents/skills/onboard-seed-data/scripts/seed.mjs --verify-only
   ```
   Expected baseline counts: `hero_slides: 2`, `promo_banners: 1`,
   `categories: 8`, `brand_offers: 4`, `products (total): 41` (`catalog: 24`,
   `top_saver: 4`, `best_seller: 6`, `just_landing: 7`), `deal_campaigns: 1`.
2. Run the backend unit & integration test suite and refresh the HTML report:
   ```bash
   npm run test:report
   ```
   Confirm all tests pass (`34/34`) and `public/test-report.html` is updated.

## Step 3: Start Development Server

Start Next.js:
```bash
npm run dev
```

Once running, direct the user to:
- Storefront: `http://localhost:3000/`
- Search & Catalog: `http://localhost:3000/products`
- Swagger API Docs: `http://localhost:3000/docs` (raw JSON at `/api/docs`)
- Database ER Diagram: `http://localhost:3000/mermaid.html`
- Backend Test Report: `http://localhost:3000/test-report.html`
