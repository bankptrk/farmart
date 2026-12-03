import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SEED_DATA_PATH = path.resolve(__dirname, "../resources/seed-data.json");

let cachedSeedData = null;

/**
 * Loads the canonical Farmart seed dataset from `resources/seed-data.json`.
 */
export function loadSeedData() {
  if (!cachedSeedData) {
    cachedSeedData = JSON.parse(fs.readFileSync(SEED_DATA_PATH, "utf8"));
  }
  return cachedSeedData;
}

/**
 * Idempotently seeds an initialized Farmart SQLite database (`DatabaseSync`)
 * using the canonical dataset stored in this skill (`resources/seed-data.json`).
 *
 * @param {import("node:sqlite").DatabaseSync} db
 * @returns {boolean} `true` if seed records were inserted, `false` if already seeded.
 */
export function seedDatabase(db) {
  const existingProducts = db
    .prepare("SELECT COUNT(*) as count FROM products")
    .get();

  if (Number(existingProducts?.count ?? 0) > 0) {
    return false;
  }

  const data = loadSeedData();

  db.exec("BEGIN TRANSACTION");
  try {
    // 1. Hero slides
    const insertHero = db.prepare(`
      INSERT INTO hero_slides (title, description, button_text, bg_gradient, tag, image_url, href, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const slide of data.heroSlides) {
      insertHero.run(
        slide.title,
        slide.description,
        slide.buttonText,
        slide.bgGradient,
        slide.tag,
        slide.imageUrl,
        slide.href,
        slide.sortOrder
      );
    }

    // 2. Promo banners
    const insertPromo = db.prepare(`
      INSERT INTO promo_banners (id, eyebrow, headline, subtitle, button_text, image_url, href)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const banner of data.promoBanners) {
      insertPromo.run(
        banner.id,
        banner.eyebrow,
        banner.headline,
        banner.subtitle,
        banner.buttonText,
        banner.imageUrl,
        banner.href
      );
    }

    // 3. Categories
    const insertCategory = db.prepare(`
      INSERT INTO categories (id, name, display_name, items_count, description, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const cat of data.categories) {
      insertCategory.run(
        cat.id,
        cat.name,
        cat.displayName,
        cat.itemsCount,
        cat.description,
        cat.sortOrder
      );
    }

    // 4. Featured brand offers
    const insertBrandOffer = db.prepare(`
      INSERT INTO brand_offers (id, tag, title, bg_color, image, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const offer of data.brandOffers) {
      insertBrandOffer.run(
        offer.id,
        offer.tag,
        offer.title,
        offer.bgColor,
        offer.image,
        offer.sortOrder
      );
    }

    // 5. Products (Catalog + Homepage sections)
    const insertProduct = db.prepare(`
      INSERT INTO products (
        id, name, brand, price, old_price, discount, image, rating, reviews,
        category, in_stock, unit, description, sold_count, total_stock, badge,
        in_catalog, is_top_saver, is_top_saver_featured,
        is_best_seller, is_best_seller_featured, is_just_landing, sort_order
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // 5a. Base 24 catalog products
    data.catalogProducts.forEach((p, idx) => {
      insertProduct.run(
        p.id,
        p.name,
        p.brand,
        p.price,
        p.oldPrice ?? null,
        p.discount ?? null,
        p.image,
        p.rating,
        p.reviews,
        p.category,
        p.inStock === false ? 0 : 1,
        p.unit ?? null,
        p.description ?? null,
        p.soldCount ?? null,
        p.totalStock ?? null,
        p.badge ?? null,
        1,
        0,
        0,
        0,
        0,
        0,
        idx + 1
      );
    });

    // 5b. Top Saver Today items
    for (const item of data.topSavers) {
      const p = item.product;
      insertProduct.run(
        p.id,
        p.name,
        p.brand,
        p.price,
        p.oldPrice ?? null,
        p.discount ?? null,
        p.image,
        p.rating,
        p.reviews,
        p.category,
        p.inStock === false ? 0 : 1,
        p.unit ?? null,
        p.description ?? null,
        p.soldCount ?? null,
        p.totalStock ?? null,
        p.badge ?? null,
        1,
        item.featured ? 0 : 1,
        item.featured ? 1 : 0,
        0,
        0,
        0,
        item.order
      );
    }

    // 5c. Best Seller items
    for (const item of data.bestSellers) {
      const p = item.product;
      insertProduct.run(
        p.id,
        p.name,
        p.brand,
        p.price,
        p.oldPrice ?? null,
        p.discount ?? null,
        p.image,
        p.rating,
        p.reviews,
        p.category,
        1,
        p.unit ?? null,
        p.description ?? null,
        p.soldCount ?? null,
        p.totalStock ?? null,
        p.badge ?? null,
        1,
        0,
        0,
        item.featured ? 0 : 1,
        item.featured ? 1 : 0,
        0,
        item.order
      );
    }

    // 5d. Just Landing items
    data.justLanding.forEach((p, idx) => {
      insertProduct.run(
        p.id,
        p.name,
        p.brand,
        p.price,
        p.oldPrice ?? null,
        p.discount ?? null,
        p.image,
        p.rating,
        p.reviews,
        p.category,
        1,
        p.unit ?? null,
        p.description ?? null,
        p.soldCount ?? null,
        p.totalStock ?? null,
        p.badge ?? null,
        1,
        0,
        0,
        0,
        0,
        1,
        300 + idx
      );
    });

    // 6. Deal campaign expiry
    const expiresAt = new Date(
      Date.now() + data.dealCampaign.durationSeconds * 1000
    ).toISOString();
    db.prepare(
      "INSERT INTO deal_campaigns (id, expires_at) VALUES (?, ?)"
    ).run(data.dealCampaign.id, expiresAt);

    // 7. Initial verified customer reviews
    const insertReview = db.prepare(`
      INSERT INTO product_reviews (id, product_id, user_id, author_name, rating, comment, verified, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const rev of data.productReviews) {
      insertReview.run(
        rev.id,
        rev.productId,
        rev.userId ?? null,
        rev.authorName,
        rev.rating,
        rev.comment,
        rev.verified,
        rev.createdAt
      );
    }

    db.exec("COMMIT");
    return true;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
