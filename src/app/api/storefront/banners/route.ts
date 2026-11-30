import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

interface HeroSlideRow {
  id: number;
  title: string;
  description: string;
  button_text: string;
  bg_gradient: string;
  tag: string;
  image_url: string;
  href: string;
}

interface PromoBannerRow {
  id: string;
  eyebrow: string;
  headline: string;
  subtitle: string;
  button_text: string;
  image_url: string;
  href: string;
}

export async function GET() {
  const db = getDb();

  const slides = db
    .prepare(
      `SELECT id, title, description, button_text, bg_gradient, tag, image_url, href
       FROM hero_slides
       ORDER BY sort_order ASC`
    )
    .all() as unknown as HeroSlideRow[];

  const promo = db
    .prepare(
      `SELECT id, eyebrow, headline, subtitle, button_text, image_url, href
       FROM promo_banners
       WHERE id = 'weekend-offer'
       LIMIT 1`
    )
    .get() as unknown as PromoBannerRow | undefined;

  return NextResponse.json({
    heroSlides: slides.map((s) => ({
      title: s.title,
      description: s.description,
      buttonText: s.button_text,
      bgGradient: s.bg_gradient,
      tag: s.tag,
      imageUrl: s.image_url,
      href: s.href,
    })),
    promoBanner: promo
      ? {
          eyebrow: promo.eyebrow,
          headline: promo.headline,
          subtitle: promo.subtitle,
          buttonText: promo.button_text,
          imageUrl: promo.image_url,
          href: promo.href,
        }
      : null,
  });
}
