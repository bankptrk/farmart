import type { DatabaseSync } from "node:sqlite";

export function loadSeedData(): Record<string, unknown>;
export function seedDatabase(db: DatabaseSync): boolean;
