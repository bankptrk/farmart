import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

interface BrandOfferRow {
  id: string;
  tag: string;
  title: string;
  bg_color: string;
  image: string;
}

export async function GET() {
  const db = getDb();

  const rows = db
    .prepare(
      `SELECT id, tag, title, bg_color, image
       FROM brand_offers
       ORDER BY sort_order ASC`
    )
    .all() as unknown as BrandOfferRow[];

  return NextResponse.json({
    offers: rows.map((r) => ({
      id: r.id,
      tag: r.tag,
      title: r.title,
      bgColor: r.bg_color,
      image: r.image,
    })),
  });
}
