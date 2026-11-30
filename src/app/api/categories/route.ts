import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

interface CategoryRow {
  id: string;
  name: string;
  display_name: string;
  items_count: number;
  description: string;
}

export async function GET() {
  const db = getDb();

  const rows = db
    .prepare(
      `SELECT id, name, display_name, items_count, description
       FROM categories
       ORDER BY sort_order ASC`
    )
    .all() as unknown as CategoryRow[];

  return NextResponse.json({
    categories: rows.map((row) => ({
      id: row.id,
      name: row.name,
      displayName: row.display_name,
      itemsCount: row.items_count,
      description: row.description,
    })),
  });
}
