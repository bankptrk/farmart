import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Product } from "@/types/product";

const DEFAULT_DB_DIR = path.join(process.cwd(), "data");
const DEFAULT_DB_PATH = path.join(DEFAULT_DB_DIR, "farmart.db");

declare global {
  var __farmartDb: DatabaseSync | undefined;
}

export interface ProductRow {
  id: string;
  name: string;
  brand: string;
  price: number;
  old_price: number | null;
  discount: string | null;
  image: string;
  rating: number;
  reviews: number;
  category: string;
  in_stock: number;
  unit: string | null;
  description: string | null;
  sold_count: number | null;
  total_stock: number | null;
  badge: string | null;
  in_catalog: number;
  is_top_saver: number;
  is_top_saver_featured: number;
  is_best_seller: number;
  is_best_seller_featured: number;
  is_just_landing: number;
  sort_order: number;
}

export function mapProductRow(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    price: row.price,
    ...(row.old_price !== null ? { oldPrice: row.old_price } : {}),
    ...(row.discount !== null ? { discount: row.discount } : {}),
    image: row.image,
    rating: row.rating,
    reviews: row.reviews,
    category: row.category,
    inStock: Boolean(row.in_stock),
    ...(row.unit !== null ? { unit: row.unit } : {}),
    ...(row.description !== null ? { description: row.description } : {}),
    ...(row.sold_count !== null ? { soldCount: row.sold_count } : {}),
    ...(row.total_stock !== null ? { totalStock: row.total_stock } : {}),
    ...(row.badge !== null ? { badge: row.badge } : {}),
  };
}

export interface ProductReviewRow {
  id: string;
  product_id: string;
  user_id: string | null;
  author_name: string;
  rating: number;
  comment: string;
  verified: number;
  created_at: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  verified: boolean;
  createdAt: string;
}

export function mapReviewRow(row: ProductReviewRow): ProductReview {
  return {
    id: row.id,
    productId: row.product_id,
    authorName: row.author_name,
    rating: row.rating,
    comment: row.comment,
    verified: Boolean(row.verified),
    createdAt: row.created_at,
  };
}

export function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS hero_slides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      button_text TEXT NOT NULL,
      bg_gradient TEXT NOT NULL,
      tag TEXT NOT NULL,
      image_url TEXT NOT NULL,
      href TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS promo_banners (
      id TEXT PRIMARY KEY,
      eyebrow TEXT NOT NULL,
      headline TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      button_text TEXT NOT NULL,
      image_url TEXT NOT NULL,
      href TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      items_count INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS brand_offers (
      id TEXT PRIMARY KEY,
      tag TEXT NOT NULL,
      title TEXT NOT NULL,
      bg_color TEXT NOT NULL,
      image TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      price REAL NOT NULL,
      old_price REAL,
      discount TEXT,
      image TEXT NOT NULL,
      rating REAL NOT NULL,
      reviews INTEGER NOT NULL DEFAULT 0,
      category TEXT NOT NULL,
      in_stock INTEGER NOT NULL DEFAULT 1,
      unit TEXT,
      description TEXT,
      sold_count INTEGER,
      total_stock INTEGER,
      badge TEXT,
      in_catalog INTEGER NOT NULL DEFAULT 1,
      is_top_saver INTEGER NOT NULL DEFAULT 0,
      is_top_saver_featured INTEGER NOT NULL DEFAULT 0,
      is_best_seller INTEGER NOT NULL DEFAULT 0,
      is_best_seller_featured INTEGER NOT NULL DEFAULT 0,
      is_just_landing INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS deal_campaigns (
      id TEXT PRIMARY KEY,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      voucher_code TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      coupon_code TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      user_id TEXT,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      owner_key TEXT NOT NULL,
      product_id TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity >= 1),
      updated_at TEXT NOT NULL,
      PRIMARY KEY (owner_key, product_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wishlist_items (
      owner_key TEXT NOT NULL,
      product_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (owner_key, product_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS recently_viewed (
      owner_key TEXT NOT NULL,
      product_id TEXT NOT NULL,
      viewed_at TEXT NOT NULL,
      PRIMARY KEY (owner_key, product_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
    CREATE INDEX IF NOT EXISTS idx_products_price ON products(price);
    CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
    CREATE INDEX IF NOT EXISTS idx_product_reviews_product_id ON product_reviews(product_id);
    CREATE INDEX IF NOT EXISTS idx_cart_items_owner ON cart_items(owner_key);
    CREATE INDEX IF NOT EXISTS idx_wishlist_items_owner ON wishlist_items(owner_key);
    CREATE INDEX IF NOT EXISTS idx_recently_viewed_owner_time ON recently_viewed(owner_key, viewed_at DESC);
  `);
}

export function getDb(): DatabaseSync {
  if (!globalThis.__farmartDb) {
    const dbPath = process.env.FARMART_DB_PATH || DEFAULT_DB_PATH;
    if (dbPath !== ":memory:") {
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
    const db = new DatabaseSync(dbPath);
    initSchema(db);
    globalThis.__farmartDb = db;
  }
  return globalThis.__farmartDb;
}

export function resetDbForTesting() {
  if (globalThis.__farmartDb) {
    try {
      globalThis.__farmartDb.close();
    } catch {
      // ignore if already closed
    }
    globalThis.__farmartDb = undefined;
  }
}
