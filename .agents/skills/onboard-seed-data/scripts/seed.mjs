#!/usr/bin/env node
/**
 * Farmart Grocery — Project Onboarding & SQLite Seed Helper
 *
 * Usage:
 *   node .agents/skills/onboard-seed-data/scripts/seed.mjs             # Idempotent seed
 *   node .agents/skills/onboard-seed-data/scripts/seed.mjs --reset     # Wipe & re-seed fresh DB
 *   node .agents/skills/onboard-seed-data/scripts/seed.mjs --verify-only
 *   node .agents/skills/onboard-seed-data/scripts/seed.mjs --db /custom/path.db
 */
import fs from "node:fs";
import path from "node:path";
import { register } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "../../../..");

function resolveAppDir(root) {
  // Prefer known directory names, then scan immediate subdirectories for src/lib/db.ts
  const candidates = ["farmart", "frontend", "."];
  for (const name of candidates) {
    const dir = path.resolve(root, name);
    if (fs.existsSync(path.join(dir, "src", "lib", "db.ts"))) {
      return dir;
    }
  }
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (entry.isDirectory() && !entry.name.startsWith(".")) {
      const dir = path.join(root, entry.name);
      if (fs.existsSync(path.join(dir, "src", "lib", "db.ts"))) {
        return dir;
      }
    }
  }
  throw new Error(
    `Could not locate Next.js app directory containing src/lib/db.ts under ${root}`
  );
}

const appDir = resolveAppDir(repoRoot);

const args = process.argv.slice(2);
const isReset = args.includes("--reset");
const isVerifyOnly = args.includes("--verify-only");
const dbFlagIndex = args.indexOf("--db");
const customDbPath =
  dbFlagIndex !== -1 && args[dbFlagIndex + 1]
    ? path.resolve(args[dbFlagIndex + 1])
    : null;

const dbPath = customDbPath || path.join(appDir, "data", "farmart.db");

function printCounts(db) {
  const queries = [
    ["hero_slides", "SELECT COUNT(*) as c FROM hero_slides"],
    ["promo_banners", "SELECT COUNT(*) as c FROM promo_banners"],
    ["categories", "SELECT COUNT(*) as c FROM categories"],
    ["brand_offers", "SELECT COUNT(*) as c FROM brand_offers"],
    ["products (total)", "SELECT COUNT(*) as c FROM products"],
    ["products (catalog)", "SELECT COUNT(*) as c FROM products WHERE in_catalog = 1"],
    ["products (top_saver)", "SELECT COUNT(*) as c FROM products WHERE is_top_saver = 1 OR is_top_saver_featured = 1"],
    ["products (best_seller)", "SELECT COUNT(*) as c FROM products WHERE is_best_seller = 1 OR is_best_seller_featured = 1"],
    ["products (just_landing)", "SELECT COUNT(*) as c FROM products WHERE is_just_landing = 1"],
    ["deal_campaigns", "SELECT COUNT(*) as c FROM deal_campaigns"],
    ["product_reviews", "SELECT COUNT(*) as c FROM product_reviews"],
    ["users", "SELECT COUNT(*) as c FROM users"],
    ["newsletter_subscribers", "SELECT COUNT(*) as c FROM newsletter_subscribers"],
    ["cart_items", "SELECT COUNT(*) as c FROM cart_items"],
    ["wishlist_items", "SELECT COUNT(*) as c FROM wishlist_items"],
    ["recently_viewed", "SELECT COUNT(*) as c FROM recently_viewed"],
  ];

  console.log(`\nApp Directory  : ${appDir}`);
  console.log(`SQLite Database: ${dbPath}`);
  console.log("------------------------------------------");
  const results = {};
  for (const [label, sql] of queries) {
    const row = db.prepare(sql).get();
    results[label] = Number(row.c);
    console.log(`  ${label.padEnd(26)} : ${row.c}`);
  }
  console.log("------------------------------------------\n");
  return results;
}

if (isVerifyOnly) {
  if (!fs.existsSync(dbPath)) {
    console.error(`ERROR: Database file not found at ${dbPath}`);
    process.exit(1);
  }
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const counts = printCounts(db);
  db.close();
  if (counts["products (total)"] === 0 || counts["categories"] === 0) {
    console.error("ERROR: Database exists but appears unseeded.");
    process.exit(1);
  }
  console.log("OK: Database is initialized and seeded.");
  process.exit(0);
}

if (isReset) {
  for (const suffix of ["", "-wal", "-shm"]) {
    const target = `${dbPath}${suffix}`;
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
    }
  }
  console.log(`Removed existing database files for reset: ${dbPath}`);
}

// Register @/ alias resolver so we reuse src/lib/db.ts directly (single source of truth)
register(
  "data:text/javascript," +
    encodeURIComponent(`
      import { pathToFileURL } from "node:url";
      import path from "node:path";
      import fs from "node:fs";
      const appRoot = ${JSON.stringify(appDir)};
      export async function resolve(specifier, context, nextResolve) {
        if (specifier.startsWith("@/")) {
          const base = path.join(appRoot, "src", specifier.slice(2));
          for (const ext of [".ts", ".tsx", "/index.ts", ""]) {
            if (fs.existsSync(base + ext) && fs.statSync(base + ext).isFile()) {
              return { url: pathToFileURL(base + ext).href, shortCircuit: true };
            }
          }
        }
        return nextResolve(specifier, context);
      }
    `)
);

process.env.FARMART_DB_PATH = dbPath;

const dbModuleUrl = pathToFileURL(
  path.join(appDir, "src", "lib", "db.ts")
).href;
const { getDb, resetDbForTesting } = await import(dbModuleUrl);

const db = getDb();
printCounts(db);
resetDbForTesting();

console.log(
  isReset
    ? "Done: Database reset and re-seeded successfully."
    : "Done: Database initialized and seeded (idempotent)."
);
