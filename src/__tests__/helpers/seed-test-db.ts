import type { DatabaseSync } from "node:sqlite";
import { getDb } from "@/lib/db";
import { seedDatabase } from "../../../.agents/skills/onboard-seed-data/scripts/seed-db.mjs";

export { seedDatabase };

/**
 * Opens the active (typically `:memory:`) SQLite database via `getDb()`
 * and seeds it using the canonical `onboard-seed-data` skill module.
 */
export function seedTestDb(): DatabaseSync {
  const db = getDb();
  seedDatabase(db);
  return db;
}
