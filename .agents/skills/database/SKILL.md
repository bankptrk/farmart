---
name: database
description: >-
  Complete SQLite database architecture, Mermaid ER diagram, table overview,
  indexes, and schema synchronization workflow for Farmart Grocery (`data/farmart.db`).
  Use whenever you need to understand the database schema, design or modify
  backend features, add new tables/columns/indexes, write SQLite queries, or
  update the ER diagram after any feature change.
---

# Farmart Grocery Database Architecture (`database`)

Use this skill as the **single source of truth** to inspect the Farmart Grocery
SQLite database structure before modifying or adding any feature, and to keep
the Mermaid ER diagram synchronized whenever the schema changes.

## Overview
- **Engine**: SQLite 3 via Node.js built-in `node:sqlite` (`DatabaseSync`, WAL mode, foreign keys enabled)
- **Database File**: `data/farmart.db` (overridable via `FARMART_DB_PATH`; tests use `:memory:`)
- **Schema & Connection Layer**: `src/lib/db.ts` (schema initialization & row mappers only — no embedded seed data)
- **Canonical Seed Data & Seeder**: `.agents/skills/onboard-seed-data/resources/seed-data.json` & `.agents/skills/onboard-seed-data/scripts/seed-db.mjs` (CLI: `node .agents/skills/onboard-seed-data/scripts/seed.mjs`)
- **Visual Diagram Page**: `/mermaid` (reads [references/schema.mmd](./references/schema.mmd) directly)

## Entity Relationship Diagram (Mermaid)

Canonical source: [references/schema.mmd](./references/schema.mmd)

```mermaid
erDiagram
    categories ||--o{ products : "categorizes (name)"
    deal_campaigns ||--o{ products : "features top_saver deals"
    users |o--o| newsletter_subscribers : "may subscribe (email)"
    products ||--o{ product_reviews : "receives reviews"
    users |o--o{ product_reviews : "authors (optional)"
    products ||--o{ cart_items : "added to carts"
    products ||--o{ wishlist_items : "saved in wishlists"
    products ||--o{ recently_viewed : "viewed by shoppers"

    categories {
        TEXT id PK
        TEXT name UK
        TEXT display_name
        INTEGER items_count
        TEXT description
        INTEGER sort_order
    }

    products {
        TEXT id PK
        TEXT name "INDEX"
        TEXT brand "INDEX"
        REAL price "INDEX"
        REAL old_price
        TEXT discount
        TEXT image
        REAL rating
        INTEGER reviews
        TEXT category FK "INDEX -> categories.name"
        INTEGER in_stock
        TEXT unit
        TEXT description
        INTEGER sold_count
        INTEGER total_stock
        TEXT badge
        INTEGER in_catalog
        INTEGER is_top_saver
        INTEGER is_top_saver_featured
        INTEGER is_best_seller
        INTEGER is_best_seller_featured
        INTEGER is_just_landing
        INTEGER sort_order
    }

    hero_slides {
        INTEGER id PK "AUTOINCREMENT"
        TEXT title
        TEXT description
        TEXT button_text
        TEXT bg_gradient
        TEXT tag
        TEXT image_url
        TEXT href
        INTEGER sort_order
    }

    promo_banners {
        TEXT id PK
        TEXT eyebrow
        TEXT headline
        TEXT subtitle
        TEXT button_text
        TEXT image_url
        TEXT href
    }

    brand_offers {
        TEXT id PK
        TEXT tag
        TEXT title
        TEXT bg_color
        TEXT image
        INTEGER sort_order
    }

    deal_campaigns {
        TEXT id PK
        TEXT expires_at
    }

    users {
        TEXT id PK
        TEXT email UK
        TEXT password_hash
        TEXT voucher_code
        TEXT created_at
    }

    newsletter_subscribers {
        INTEGER id PK "AUTOINCREMENT"
        TEXT email UK
        TEXT coupon_code
        TEXT created_at
    }

    product_reviews {
        TEXT id PK
        TEXT product_id FK "INDEX -> products.id"
        TEXT user_id FK "nullable -> users.id"
        TEXT author_name
        INTEGER rating
        TEXT comment
        INTEGER verified
        TEXT created_at
    }

    cart_items {
        TEXT owner_key PK "INDEX (user id / session / guest)"
        TEXT product_id PK,FK "-> products.id"
        INTEGER quantity
        TEXT updated_at
    }

    wishlist_items {
        TEXT owner_key PK "INDEX (user id / session / guest)"
        TEXT product_id PK,FK "-> products.id"
        TEXT created_at
    }

    recently_viewed {
        TEXT owner_key PK "INDEX (owner_key, viewed_at DESC)"
        TEXT product_id PK,FK "-> products.id"
        TEXT viewed_at
    }
```

## Table Reference & API Mapping

| Table | PK / Unique | Indexes | Seed Rows | Consumed By |
| --- | --- | --- | ---: | --- |
| `categories` | `id` PK, `name` UK | — | 8 | `GET /api/categories`, `GET /api/search/suggestions` |
| `products` | `id` PK | `category`, `brand`, `price`, `name` | 41 | `GET /api/products`, `GET /api/products/[id]`, `GET /api/products/[id]/related`, `GET /api/products/[id]/bundle`, `GET /api/search`, `GET /api/search/suggestions`, `GET /api/brands`, `GET /api/deals/top-savers`, `GET /api/products/best-sellers`, `GET /api/products/just-landing` |
| `hero_slides` | `id` PK (`AUTOINCREMENT`) | — | 2 | `GET /api/storefront/banners` |
| `promo_banners` | `id` PK | — | 1 | `GET /api/storefront/banners` |
| `brand_offers` | `id` PK | — | 4 | `GET /api/brands/offers` |
| `deal_campaigns` | `id` PK | — | 1 | `GET /api/deals/top-savers` |
| `users` | `id` PK, `email` UK | — | 0 | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| `newsletter_subscribers` | `id` PK (`AUTOINCREMENT`), `email` UK | — | 0 | `POST /api/newsletter/subscribe` |
| `product_reviews` | `id` PK | `product_id` | 6 | `GET /api/products/[id]/reviews`, `POST /api/products/[id]/reviews` |
| `cart_items` | `(owner_key, product_id)` PK | `owner_key` | 0 | `GET /api/cart`, `DELETE /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/[productId]`, `DELETE /api/cart/items/[productId]` |
| `wishlist_items` | `(owner_key, product_id)` PK | `owner_key` | 0 | `GET /api/wishlist`, `POST /api/wishlist/[productId]/toggle` |
| `recently_viewed` | `(owner_key, product_id)` PK | `(owner_key, viewed_at DESC)` | 0 | `GET /api/users/me/recently-viewed`, `POST /api/users/me/recently-viewed` |

## Mandatory Update Checklist (When Modifying Schema or Features)

Whenever you add, alter, or remove tables, columns, indexes, or relationships:
1. Update the DDL (`initSchema`) in `src/lib/db.ts` (schema & connection only — never embed seed data in `src/lib/`).
2. Update `.agents/skills/onboard-seed-data/resources/seed-data.json` and `.agents/skills/onboard-seed-data/scripts/seed-db.mjs` if schema columns or seeded rows changed.
3. Update [references/schema.mmd](./references/schema.mmd) (this automatically updates the `/mermaid` web page).
4. Keep the embedded Mermaid block and Table Reference in this `SKILL.md` in sync with `references/schema.mmd`.
5. Update `.agents/skills/onboard-seed-data/references/seed-schema.md` if table counts or seeded rows changed.
6. Re-seed and verify:
   ```bash
   node .agents/skills/onboard-seed-data/scripts/seed.mjs --reset
   npm run test:report
   ```
