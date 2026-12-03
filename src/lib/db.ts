import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { mockProducts } from "@/data/products";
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

function initSchema(db: DatabaseSync) {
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

function seedDatabase(db: DatabaseSync) {
  const existingProducts = db
    .prepare("SELECT COUNT(*) as count FROM products")
    .get() as { count: number };

  if (existingProducts.count > 0) {
    return;
  }

  db.exec("BEGIN TRANSACTION");
  try {
    // 1. Hero slides
    const insertHero = db.prepare(`
      INSERT INTO hero_slides (title, description, button_text, bg_gradient, tag, image_url, href, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertHero.run(
      "Active Summer With Juice Milk 300ml",
      "New arrivals with delicious organic fruits, juice, milk... whatever the season.",
      "Shop Now",
      "from-[#eef3f7] via-[#e8eff5] to-[#f4f7f9]",
      "Active Summer",
      "https://images.unsplash.com/photo-1622484214532-6a3f9e9a4f48?auto=format&fit=crop&w=700&q=80",
      "/products",
      1
    );
    insertHero.run(
      "Fresh Cold-Pressed Organic Smoothies",
      "100% natural, no added sugar, picked from local sun-drenched orchards daily.",
      "Discover Flavors",
      "from-[#eef7f2] via-[#e2f1ea] to-[#f1f9f5]",
      "Organic Pure",
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=700&q=80",
      "/products?category=Coffees%20and%20Teas",
      2
    );

    // 2. Promo Banner
    db.prepare(`
      INSERT INTO promo_banners (id, eyebrow, headline, subtitle, button_text, image_url, href)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      "weekend-offer",
      "Weekend Offer",
      "20% SALE OFF",
      "Synthetic seeds Net 2.0 OZ",
      "Shop Now",
      "https://images.unsplash.com/photo-1547514701-42782101795e?auto=format&fit=crop&w=500&q=80",
      "/products?onSale=true"
    );

    // 3. Categories
    const insertCategory = db.prepare(`
      INSERT INTO categories (id, name, display_name, items_count, description, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const seedCategories = [
      [
        "fruits",
        "Fruits & Vegetables",
        "Fruits &\nVegetables",
        124,
        "Handpicked sweet seasonal fruits and crisp farm greens harvested daily.",
        1,
      ],
      [
        "breads",
        "Breads & Sweets",
        "Breads &\nSweets",
        86,
        "Artisanal sourdoughs, flaky butter pastries, and healthy whole-grain bakes.",
        2,
      ],
      [
        "seafood",
        "Frozen Seafoods",
        "Frozen\nSeafoods",
        54,
        "Wild-caught salmon, Atlantic tiger prawns, and ocean-fresh seafoods.",
        3,
      ],
      [
        "meats",
        "Raw Meats",
        "Raw\nMeats",
        68,
        "Ethically farmed grass-fed beef, free-range poultry, and tender cutlets.",
        4,
      ],
      [
        "wines",
        "Wines & Alcohol Drinks",
        "Wines &\nAlcohol Drinks",
        92,
        "Curated organic wines, craft ciders, and small-batch cellar selections.",
        5,
      ],
      [
        "coffees",
        "Coffees and Teas",
        "Coffees\nand Teas",
        74,
        "Single-origin Arabica roasts, ceremonial matcha, and botanical herbal blends.",
        6,
      ],
      [
        "milks",
        "Milks and Dairies",
        "Milks and\nDairies",
        110,
        "Creamy Jersey cow whole milks, aged Dutch cheeses, and farm-fresh butter.",
        7,
      ],
      [
        "petfood",
        "Pet Foods",
        "Pet\nFoods",
        42,
        "Grain-free nutritious recipes crafted specifically for your furry family.",
        8,
      ],
    ] as const;

    for (const cat of seedCategories) {
      insertCategory.run(...cat);
    }

    // 4. Featured Brand Offers
    const insertBrandOffer = db.prepare(`
      INSERT INTO brand_offers (id, tag, title, bg_color, image, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const seedBrandOffers = [
      [
        "brand-1",
        "FOOD POUCH",
        "New Snacks Release",
        "bg-[#e8e4f8]",
        "https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=400&q=80",
        1,
      ],
      [
        "brand-2",
        "TEA 100%",
        "Happy Tea 100% Organic, From $29.9",
        "bg-[#eee9df]",
        "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=400&q=80",
        2,
      ],
      [
        "brand-3",
        "SODA DRINKS",
        "Soda Can Box 24 Pieces - 30% OFF",
        "bg-[#d8eef5]",
        "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=400&q=80",
        3,
      ],
      [
        "brand-4",
        "PREMIUM",
        "Fresh Meat Sausage, BUY 2 GET 1!",
        "bg-[#d9ede2]",
        "https://images.unsplash.com/photo-1588347818036-558601350947?auto=format&fit=crop&w=400&q=80",
        4,
      ],
    ] as const;

    for (const offer of seedBrandOffers) {
      insertBrandOffer.run(...offer);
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

    // Seed all 24 catalog products
    mockProducts.forEach((p, idx) => {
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

    // Seed Top Saver Today items
    const topSavers: Array<{
      p: Product;
      featured: boolean;
      order: number;
    }> = [
      {
        featured: true,
        order: 100,
        p: {
          id: "top-saver-featured",
          name: "Sun Maid Raisin, Natural (6-Pack)",
          brand: "Brand Name",
          price: 80.0,
          image:
            "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=500&q=80",
          rating: 4.8,
          reviews: 12,
          category: "Fruits & Vegetables",
          inStock: true,
          unit: "6-Pack",
          soldCount: 25,
          totalStock: 60,
        },
      },
      {
        featured: false,
        order: 101,
        p: {
          id: "top-saver-1",
          name: "British Beef Mince (10% Fat)",
          brand: "Meat Brand",
          price: 12.5,
          oldPrice: 14.0,
          discount: "-15%",
          image:
            "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=400&q=80",
          rating: 5,
          reviews: 15,
          category: "Raw Meats",
          inStock: true,
          soldCount: 18,
          totalStock: 30,
        },
      },
      {
        featured: false,
        order: 102,
        p: {
          id: "top-saver-2",
          name: "Farmart Farmhouse Soft White",
          brand: "Farmart",
          price: 3.7,
          image:
            "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80",
          rating: 4,
          reviews: 8,
          category: "Breads & Sweets",
          inStock: true,
          soldCount: 8,
          totalStock: 20,
        },
      },
      {
        featured: false,
        order: 103,
        p: {
          id: "top-saver-3",
          name: "Fresh Sweet Navel Oranges 1kg",
          brand: "Brand Name",
          price: 4.5,
          oldPrice: 5.0,
          image:
            "https://images.unsplash.com/photo-1582979512210-99b6a53386f9?auto=format&fit=crop&w=400&q=80",
          rating: 5,
          reviews: 32,
          category: "Fruits & Vegetables",
          inStock: true,
          soldCount: 32,
          totalStock: 50,
        },
      },
    ];

    for (const item of topSavers) {
      const p = item.p;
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
        item.featured ? 0 : 1,
        item.featured ? 1 : 0,
        0,
        0,
        0,
        item.order
      );
    }

    // Seed Best Seller items
    const bestSellers: Array<{
      p: Product;
      featured: boolean;
      order: number;
    }> = [
      {
        featured: true,
        order: 200,
        p: {
          id: "bestseller-featured",
          name: "Pure Green Seaweed Snack Pack",
          brand: "Brand Name",
          price: 18.25,
          image:
            "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=500&q=80",
          rating: 5,
          reviews: 11,
          category: "Fruits & Vegetables",
        },
      },
      {
        featured: false,
        order: 201,
        p: {
          id: "bs-1",
          name: "British Beef Mince (Leanest 5% Fat)",
          brand: "Farmart",
          price: 9.99,
          discount: "-15%",
          image:
            "https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&w=400&q=80",
          rating: 5,
          reviews: 18,
          category: "Raw Meats",
        },
      },
      {
        featured: false,
        order: 202,
        p: {
          id: "bs-2",
          name: "US Watermelon Yellow Organic Sweet",
          brand: "MartFury",
          price: 6.9,
          oldPrice: 8.5,
          discount: "-20%",
          image:
            "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=400&q=80",
          rating: 5,
          reviews: 9,
          category: "Fruits & Vegetables",
        },
      },
      {
        featured: false,
        order: 203,
        p: {
          id: "bs-3",
          name: "Special Snacks Crispy Salted Pepper",
          brand: "Farmart",
          price: 2.19,
          oldPrice: 2.5,
          discount: "-10%",
          image:
            "https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=400&q=80",
          rating: 5,
          reviews: 25,
          category: "Coffees and Teas",
        },
      },
      {
        featured: false,
        order: 204,
        p: {
          id: "bs-4",
          name: "Gourmet Creamy Salted Caramel Ice Cream",
          brand: "Farmart",
          price: 9.12,
          image:
            "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=400&q=80",
          rating: 5,
          reviews: 34,
          category: "Milks and Dairies",
        },
      },
      {
        featured: false,
        order: 205,
        p: {
          id: "bs-5",
          name: "Canned Soup with Turkey & Vegetables",
          brand: "Brand Name",
          price: 10.74,
          oldPrice: 12.0,
          discount: "-10%",
          image:
            "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80",
          rating: 4,
          reviews: 15,
          category: "Pet Foods",
        },
      },
    ];

    for (const item of bestSellers) {
      const p = item.p;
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
        null,
        null,
        null,
        null,
        null,
        1,
        0,
        0,
        item.featured ? 0 : 1,
        item.featured ? 1 : 0,
        0,
        item.order
      );
    }

    // Seed Just Landing items
    const justLanding: Product[] = [
      {
        id: "jl-1",
        name: "Artisanal Gourmet Strawberry Jam Jar 350g",
        brand: "Farmart",
        price: 4.5,
        image:
          "https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?auto=format&fit=crop&w=400&q=80",
        rating: 5,
        reviews: 14,
        category: "Fruits & Vegetables",
      },
      {
        id: "jl-2",
        name: "Italian Gourmet Ready Lasagna Tray 450g",
        brand: "Chef Express",
        price: 11.2,
        oldPrice: 13.5,
        discount: "-15%",
        image:
          "https://images.unsplash.com/photo-1574894709920-11b28e7367e3?auto=format&fit=crop&w=400&q=80",
        rating: 5,
        reviews: 21,
        category: "Raw Meats",
      },
      {
        id: "jl-3",
        name: "Extra Virgin Cold Pressed Olive Oil 500ml",
        brand: "Terra Organics",
        price: 14.9,
        image:
          "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80",
        rating: 5,
        reviews: 43,
        category: "Fruits & Vegetables",
      },
      {
        id: "jl-4",
        name: "Pure Natural Wildflower Honey Jar 500g",
        brand: "Bee Naturals",
        price: 8.4,
        oldPrice: 9.9,
        discount: "-15%",
        image:
          "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=400&q=80",
        rating: 5,
        reviews: 19,
        category: "Coffees and Teas",
      },
      {
        id: "jl-5",
        name: "Lactose Free Fresh Whole Milk 1L Pack",
        brand: "Farm Fresh",
        price: 3.8,
        image:
          "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=400&q=80",
        rating: 4,
        reviews: 12,
        category: "Milks and Dairies",
      },
      {
        id: "jl-6",
        name: "Crispy Whole Grain Honey Granola 400g",
        brand: "Sun Oats",
        price: 5.6,
        image:
          "https://images.unsplash.com/photo-1517093708453-e99d903f0b2f?auto=format&fit=crop&w=400&q=80",
        rating: 5,
        reviews: 28,
        category: "Coffees and Teas",
      },
      {
        id: "jl-7",
        name: "Artisan French Butter Croissant Box 6pcs",
        brand: "La Boulangerie",
        price: 6.2,
        oldPrice: 7.5,
        discount: "-18%",
        image:
          "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=400&q=80",
        rating: 5,
        reviews: 35,
        category: "Fruits & Vegetables",
      },
    ];

    justLanding.forEach((p, idx) => {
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
        null,
        null,
        null,
        null,
        null,
        1,
        0,
        0,
        0,
        0,
        1,
        300 + idx
      );
    });

    // 6. Deal campaign expiry (8 hours 12 minutes 27 seconds from seed time)
    const expiresAt = new Date(
      Date.now() + (8 * 3600 + 12 * 60 + 27) * 1000
    ).toISOString();
    db.prepare(
      "INSERT INTO deal_campaigns (id, expires_at) VALUES (?, ?)"
    ).run("top-saver-today", expiresAt);

    // 7. Initial verified customer reviews
    const insertReview = db.prepare(`
      INSERT INTO product_reviews (id, product_id, user_id, author_name, rating, comment, verified, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const seedReviews = [
      [
        "rev-101",
        "prod-1",
        null,
        "Eleanor Vance",
        5,
        "Incredible freshness! Arrived still chilled in an eco insulated pouch. The aroma and flavor are 100x better than generic supermarket produce.",
        1,
        "2026-11-28T09:15:00.000Z",
      ],
      [
        "rev-102",
        "prod-1",
        null,
        "Marcus Lindqvist",
        5,
        "Always reordering this every week. Super juicy, organic, and perfect for smoothies or daily healthy snacking for our kids.",
        1,
        "2026-11-24T14:30:00.000Z",
      ],
      [
        "rev-103",
        "prod-1",
        null,
        "Sarah Chen",
        4,
        "Top tier quality and excellent packaging. Arrived within 90 minutes from placing the order online.",
        1,
        "2026-11-18T11:00:00.000Z",
      ],
      [
        "rev-104",
        "prod-3",
        null,
        "Daniel Carter",
        5,
        "Wild-caught Alaskan salmon fillets were super fresh and vacuum-sealed cold. Pan-seared beautifully.",
        1,
        "2026-11-26T18:20:00.000Z",
      ],
      [
        "rev-105",
        "top-saver-featured",
        null,
        "Hannah Brooks",
        5,
        "Great value 6-pack for baking and breakfast bowls. Naturally sweet without any added sugar.",
        1,
        "2026-11-27T08:45:00.000Z",
      ],
      [
        "rev-106",
        "bestseller-featured",
        null,
        "Kenji Takahashi",
        5,
        "Crisp, lightly roasted seaweed snacks that stay crunchy. Our whole family loves them.",
        1,
        "2026-11-25T16:10:00.000Z",
      ],
    ] as const;

    for (const rev of seedReviews) {
      insertReview.run(...rev);
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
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
    seedDatabase(db);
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
