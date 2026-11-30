"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight, Sparkles } from "lucide-react";

interface HeroSlide {
  title: string;
  description: string;
  buttonText: string;
  bgGradient: string;
  tag: string;
  imageUrl: string;
  href: string;
}

interface PromoBanner {
  eyebrow: string;
  headline: string;
  subtitle: string;
  buttonText: string;
  imageUrl: string;
  href: string;
}

export default function HeroBanners() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);
  const [promoBanner, setPromoBanner] = useState<PromoBanner | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/storefront/banners", { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.heroSlides)) {
          setHeroSlides(data.heroSlides);
        }
        if (data.promoBanner) {
          setPromoBanner(data.promoBanner);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <section className="max-w-[1360px] mx-auto px-4 lg:px-8 pt-5 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 rounded-2xl bg-gray-100 animate-pulse min-h-[380px] md:min-h-[420px]" />
          <div className="lg:col-span-4 rounded-2xl bg-amber-100/70 animate-pulse min-h-[380px] md:min-h-[420px]" />
        </div>
      </section>
    );
  }

  const currentSlide = heroSlides[activeSlide];
  if (!currentSlide) return null;

  return (
    <section className="max-w-[1360px] mx-auto px-4 lg:px-8 pt-5 pb-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Big Hero Banner (approx 65% / 8 cols) */}
        <div
          className={`lg:col-span-8 relative rounded-2xl overflow-hidden bg-gradient-to-r ${currentSlide.bgGradient} p-8 md:p-12 flex flex-col justify-between min-h-[380px] md:min-h-[420px] shadow-sm border border-gray-100/80 transition-all duration-500`}
        >
          {/* Background decorative packaging / 3D mockup */}
          <div className="absolute right-0 bottom-0 top-0 w-1/2 md:w-3/5 pointer-events-none flex items-center justify-end overflow-hidden pr-4 md:pr-10">
            <div className="relative w-full h-[85%] max-h-[340px] transition-transform duration-700 hover:scale-105">
              <Image
                src={currentSlide.imageUrl}
                alt={currentSlide.title}
                fill
                className="object-contain object-right drop-shadow-2xl"
                priority
              />
            </div>
          </div>

          {/* Left Text Content */}
          <div className="relative z-10 max-w-md">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-900 text-xs font-bold mb-4 tracking-wide uppercase">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
              <span>{currentSlide.tag}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-gray-900 tracking-tight leading-[1.15] mb-4">
              {currentSlide.title}
            </h1>

            <p className="text-sm md:text-base text-gray-500 mb-8 leading-relaxed max-w-sm">
              {currentSlide.description}
            </p>

            <div>
              <Link
                href={currentSlide.href || "/products"}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-lg bg-white hover:bg-gray-900 text-gray-900 hover:text-white font-bold text-xs uppercase tracking-wider shadow-xs hover:shadow-md transition-all duration-200 border border-gray-200 active:scale-[0.98]"
              >
                <span>{currentSlide.buttonText}</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Carousel Slide Indicators */}
          <div className="relative z-10 flex items-center gap-2 pt-6">
            {heroSlides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveSlide(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  activeSlide === idx
                    ? "w-7 bg-amber-500"
                    : "w-2 bg-gray-300 hover:bg-gray-400"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Right Promo Banner (approx 35% / 4 cols) */}
        {promoBanner && (
          <div className="lg:col-span-4 relative rounded-2xl overflow-hidden bg-[#fab528] p-7 md:p-9 flex flex-col justify-between min-h-[380px] md:min-h-[420px] shadow-sm text-gray-900 group">
            {/* Background subtle leaf / pattern texture */}
            <div className="absolute -right-8 -top-8 w-44 h-44 rounded-full bg-white/10 blur-xl pointer-events-none" />

            {/* Text Content */}
            <div className="relative z-10">
              <span className="text-xs font-bold tracking-widest uppercase text-gray-800/80 block mb-1">
                {promoBanner.eyebrow}
              </span>
              <h2 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tight leading-none mb-2">
                {promoBanner.headline}
              </h2>
              <p className="text-sm font-semibold text-gray-800/90 mb-6">
                {promoBanner.subtitle}
              </p>

              <Link
                href={promoBanner.href || "/products?onSale=true"}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-lg bg-white text-gray-900 font-bold text-xs uppercase tracking-wider hover:bg-gray-900 hover:text-white transition-all shadow-xs hover:shadow-md active:scale-[0.98]"
              >
                <span>{promoBanner.buttonText}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Product Image Mockup */}
            <div className="relative z-10 w-full h-44 mt-4 transition-transform duration-500 group-hover:scale-105">
              <Image
                src={promoBanner.imageUrl}
                alt={promoBanner.headline}
                fill
                className="object-contain object-bottom drop-shadow-xl"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
