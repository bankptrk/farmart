"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Search,
  Phone,
  User,
  Heart,
  ShoppingBag,
  Menu,
  ChevronDown,
  Flame,
  Tag,
  Clock,
  Check,
  Sparkles,
  X,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { useCart } from "@/context/CartContext";

interface SuggestedProduct {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  image: string;
}

interface SearchSuggestionsData {
  query: string;
  products: SuggestedProduct[];
  categories: string[];
  brands: string[];
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark
            key={idx}
            className="bg-amber-200/80 text-gray-950 rounded px-0.5 font-extrabold"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

const defaultCategories = [
  "All Categories",
  "Fruits & Vegetables",
  "Breads & Sweets",
  "Frozen Seafoods",
  "Raw Meats",
  "Wines & Alcohol Drinks",
  "Coffees and Teas",
  "Milks and Dairies",
  "Pet Foods",
];

export default function Header() {
  const router = useRouter();
  const { cartCount, cartTotal, wishlistCount } = useCart();
  const [categories, setCategories] = useState<string[]>(defaultCategories);
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [isShopCategoryOpen, setIsShopCategoryOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestionsData | null>(
    null
  );
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/categories", { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories([
            "All Categories",
            ...data.categories.map((c: { name: string }) => c.name),
          ]);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  // Close search popup on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(event.target as Node)
      ) {
        setIsSuggestOpen(false);
        setIsCategoryDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Live partial-search autocomplete suggestions via GET /api/search/suggestions
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setIsSearching(true);
      const params = new URLSearchParams({ q: trimmed, limit: "6" });
      if (selectedCategory !== "All Categories") {
        params.set("category", selectedCategory);
      }

      fetch(`/api/search/suggestions?${params.toString()}`, {
        signal: controller.signal,
      })
        .then((res) => res.json())
        .then((data: SearchSuggestionsData) => {
          setSuggestions(data);
          setActiveIndex(-1);
        })
        .catch(() => {})
        .finally(() => setIsSearching(false));
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, selectedCategory]);

  const navigateToSearch = (queryValue: string, categoryValue = selectedCategory) => {
    const params = new URLSearchParams();
    if (queryValue.trim()) {
      params.set("q", queryValue.trim());
    }
    if (categoryValue !== "All Categories") {
      params.set("category", categoryValue);
    }
    setIsSuggestOpen(false);
    const queryString = params.toString();
    router.push(queryString ? `/products?${queryString}` : "/products");
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const productList = suggestions?.products ?? [];
    if (isSuggestOpen && activeIndex >= 0 && productList[activeIndex]) {
      setIsSuggestOpen(false);
      router.push(`/products/${productList[activeIndex].id}`);
      return;
    }
    navigateToSearch(searchQuery);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const productList = suggestions?.products ?? [];
    if (!isSuggestOpen || productList.length === 0) {
      if (e.key === "Escape") {
        setIsSuggestOpen(false);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % productList.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? productList.length - 1 : prev - 1
      );
    } else if (e.key === "Escape") {
      setIsSuggestOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <header className="w-full bg-white border-b border-gray-100 shadow-[0_1px_3px_rgba(0,0,0,0.02)] sticky top-0 z-40">
      {/* Top Main Navigation Bar */}
      <div className="max-w-[1360px] mx-auto px-4 lg:px-8 py-3.5 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 cursor-pointer select-none shrink-0 group">
          <div className="w-10 h-10 rounded-xl bg-amber-400/20 flex items-center justify-center text-amber-500 shadow-sm border border-amber-300/40 group-hover:scale-105 transition-transform">
            {/* Custom Farmart grocery icon */}
            <svg
              className="w-6 h-6 fill-amber-500 text-amber-600"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M19 6h-2c0-2.76-2.24-5-5-5S7 3.24 7 6H5c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-7-3c1.66 0 3 1.34 3 3H9c0-1.66 1.34-3 3-3zm7 17H5V8h14v12zm-7-8c-1.66 0-3-1.34-3-3H7c0 2.76 2.24 5 5 5s5-2.24 5-5h-2c0 1.66-1.34 3-3 3z" />
            </svg>
          </div>
          <div className="leading-none">
            <span className="text-2xl font-black tracking-tight text-gray-900 block font-sans">
              Farmart
            </span>
            <span className="text-[9px] font-bold tracking-widest text-gray-400 block uppercase mt-0.5">
              GROCERY
            </span>
          </div>
        </Link>

        {/* Search Bar with Categories & Partial Search Autocomplete Popup */}
        <div
          ref={searchBoxRef}
          className="hidden md:flex flex-1 max-w-2xl mx-2 relative"
        >
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center w-full border-2 border-gray-100 rounded-lg bg-gray-50/70 focus-within:border-amber-400 focus-within:bg-white transition-all overflow-visible shadow-sm"
          >
            {/* Category Dropdown Toggle */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsCategoryDropdownOpen(!isCategoryDropdownOpen);
                  setIsSuggestOpen(false);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-gray-700 hover:text-gray-900 shrink-0 uppercase tracking-wide border-r border-gray-200 cursor-pointer"
              >
                <span>{selectedCategory}</span>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
              </button>

              {isCategoryDropdownOpen && (
                <div className="absolute left-0 top-full mt-2 w-56 bg-white border border-gray-100 rounded-lg shadow-xl py-1.5 z-50 text-xs font-medium">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setIsCategoryDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-amber-50 hover:text-amber-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      {cat}
                      {selectedCategory === cat && (
                        <Check className="w-3.5 h-3.5 text-amber-500" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Input */}
            <input
              type="text"
              value={searchQuery}
              onFocus={() => {
                if (searchQuery.trim()) setIsSuggestOpen(true);
              }}
              onChange={(e) => {
                const next = e.target.value;
                setSearchQuery(next);
                if (next.trim()) {
                  setIsSuggestOpen(true);
                } else {
                  setIsSuggestOpen(false);
                  setSuggestions(null);
                  setActiveIndex(-1);
                }
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="I'm shopping for..."
              role="combobox"
              aria-autocomplete="list"
              aria-controls="header-search-suggestions"
              aria-expanded={isSuggestOpen && Boolean(searchQuery.trim())}
              className="flex-1 bg-transparent px-4 py-2 text-sm text-gray-800 placeholder-gray-400 outline-none"
            />

            {/* Clear Search Button */}
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSuggestions(null);
                  setIsSuggestOpen(false);
                  setActiveIndex(-1);
                }}
                className="p-1.5 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Search Icon Button */}
            <button
              type="submit"
              className="px-4 py-2 text-gray-600 hover:text-amber-600 transition-colors cursor-pointer"
              aria-label="Search"
            >
              {isSearching ? (
                <Loader2 className="w-4 h-4 text-amber-500 animate-spin" />
              ) : (
                <Search className="w-4 h-4 text-gray-500" />
              )}
            </button>
          </form>

          {/* Partial Search Autocomplete Popup */}
          {isSuggestOpen && searchQuery.trim().length > 0 && (
            <div
              id="header-search-suggestions"
              className="absolute left-0 right-0 top-full mt-2 bg-white border border-gray-200 rounded-xl shadow-2xl z-50 overflow-hidden"
            >
              {/* Quick Keyword / Category / Brand Suggestions */}
              {suggestions &&
                (suggestions.categories.length > 0 ||
                  suggestions.brands.length > 0) && (
                  <div className="px-4 py-2.5 bg-gray-50/80 border-b border-gray-100 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mr-1">
                      Suggestions:
                    </span>
                    {suggestions.categories.map((cat) => (
                      <button
                        key={`cat-${cat}`}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat);
                          navigateToSearch("", cat);
                        }}
                        className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 transition-colors cursor-pointer"
                      >
                        <HighlightMatch text={cat} query={searchQuery} />
                      </button>
                    ))}
                    {suggestions.brands.map((brand) => (
                      <button
                        key={`brand-${brand}`}
                        type="button"
                        onClick={() => {
                          setSearchQuery(brand);
                          navigateToSearch(brand);
                        }}
                        className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 transition-colors cursor-pointer"
                      >
                        Brand: <HighlightMatch text={brand} query={searchQuery} />
                      </button>
                    ))}
                  </div>
                )}

              {/* Matching Products List */}
              {isSearching && !suggestions ? (
                <div className="px-4 py-6 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                  <span>Searching for &quot;{searchQuery.trim()}&quot;...</span>
                </div>
              ) : suggestions && suggestions.products.length > 0 ? (
                <ul className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
                  {suggestions.products.map((item, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <li key={item.id}>
                        <Link
                          href={`/products/${item.id}`}
                          onClick={() => setIsSuggestOpen(false)}
                          onMouseEnter={() => setActiveIndex(idx)}
                          className={`flex items-center gap-3 px-4 py-2.5 transition-colors ${
                            isActive ? "bg-amber-50/90" : "hover:bg-gray-50"
                          }`}
                        >
                          <div className="relative w-10 h-10 rounded-lg bg-gray-50 border border-gray-100 shrink-0 overflow-hidden">
                            <Image
                              src={item.image}
                              alt={item.name}
                              fill
                              sizes="40px"
                              className="object-contain p-1"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-gray-900 truncate">
                              <HighlightMatch
                                text={item.name}
                                query={searchQuery}
                              />
                            </p>
                            <p className="text-[11px] text-gray-500 truncate">
                              <HighlightMatch
                                text={item.brand}
                                query={searchQuery}
                              />{" "}
                              • {item.category}
                            </p>
                          </div>
                          <span className="text-xs font-black font-mono text-amber-600 shrink-0">
                            ${item.price.toFixed(2)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="px-4 py-6 text-center text-xs text-gray-500">
                  No products matching{" "}
                  <span className="font-bold text-gray-800">
                    &quot;{searchQuery.trim()}&quot;
                  </span>
                  {selectedCategory !== "All Categories" && (
                    <span> in {selectedCategory}</span>
                  )}
                </div>
              )}

              {/* Footer: View all matching results */}
              <button
                type="button"
                onClick={() => navigateToSearch(searchQuery)}
                className="w-full px-4 py-2.5 bg-gray-50 hover:bg-amber-50 border-t border-gray-100 text-xs font-bold text-gray-700 hover:text-amber-800 flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>
                  View all search results for &quot;{searchQuery.trim()}&quot;
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right Info & Actions */}
        <div className="flex items-center gap-6 shrink-0">
          {/* Support Phone */}
          <div className="hidden lg:flex items-center gap-3 border-r border-gray-100 pr-5">
            <div className="w-9 h-9 rounded-full bg-amber-50 flex items-center justify-center text-amber-500 border border-amber-100">
              <Phone className="w-4 h-4 fill-amber-400/20" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold text-gray-900 tracking-tight">
                8 800 332 65 66
              </p>
              <p className="text-[11px] text-gray-400 font-medium">
                Support 24/7
              </p>
            </div>
          </div>

          {/* User Actions */}
          <div className="flex items-center gap-4">
            {/* Account */}
            <button
              type="button"
              className="flex items-center gap-1.5 text-gray-700 hover:text-amber-500 transition-colors p-1"
              title="My Account"
            >
              <User className="w-5 h-5 text-gray-600 hover:text-amber-500" />
            </button>

            {/* Wishlist */}
            <button
              type="button"
              className="relative flex items-center gap-1.5 text-gray-700 hover:text-amber-500 transition-colors p-1"
              title="Wishlist"
            >
              <Heart className="w-5 h-5 text-gray-600 hover:text-amber-500" />
              <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] rounded-full bg-[#fab528] text-gray-900 text-[10px] font-bold font-mono flex items-center justify-center px-1 shadow-2xs">
                {wishlistCount}
              </span>
            </button>

            {/* Cart */}
            <Link
              href="/cart"
              aria-label={`View shopping cart (${cartCount} items, $${cartTotal.toFixed(2)})`}
              className="flex items-center gap-2 cursor-pointer group rounded-lg px-2 py-1 -mx-2 hover:bg-amber-50/70 transition-colors focus-visible:outline-2 focus-visible:outline-[#fab528]"
            >
              <div className="relative p-1">
                <ShoppingBag className="w-5 h-5 text-gray-700 group-hover:text-amber-600 transition-colors" />
                <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] rounded-full bg-[#fab528] text-gray-900 text-[10px] font-bold font-mono tabular-nums flex items-center justify-center px-1 shadow-2xs">
                  {cartCount}
                </span>
              </div>
              <div className="hidden sm:block leading-tight text-left">
                <span className="text-[10px] uppercase font-bold text-gray-500 block">
                  Your Cart
                </span>
                <span className="text-xs font-bold font-mono tabular-nums text-gray-900 group-hover:text-amber-700 transition-colors">
                  ${cartTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Secondary Navigation Row */}
      <div className="border-t border-gray-100 bg-white">
        <div className="max-w-[1360px] mx-auto px-4 lg:px-8 flex items-center justify-between">
          {/* Shop By Category Yellow Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsShopCategoryOpen(!isShopCategoryOpen)}
              className="flex items-center gap-3 bg-[#fab528] hover:bg-[#e59d12] text-gray-900 font-bold px-5 py-3 text-xs tracking-wider transition-all select-none shadow-sm"
            >
              <Menu className="w-4 h-4 stroke-[2.5]" />
              <span className="uppercase">Shop By Category</span>
              <ChevronDown className="w-3.5 h-3.5 stroke-[2.5] ml-1" />
            </button>

            {/* Mega / Category Menu Dropdown */}
            {isShopCategoryOpen && (
              <div className="absolute left-0 top-full w-64 bg-white border border-gray-100 rounded-b-xl shadow-2xl py-2 z-50 text-xs font-semibold text-gray-700 divide-y divide-gray-50">
                {categories.slice(1).map((cat) => (
                  <Link
                    key={cat}
                    href={`/products?category=${encodeURIComponent(cat)}`}
                    onClick={() => setIsShopCategoryOpen(false)}
                    className="px-4 py-2.5 hover:bg-amber-50 hover:text-amber-700 transition-colors flex items-center justify-between"
                  >
                    <span>{cat}</span>
                    <span className="text-gray-300">›</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-bold text-gray-800">
            <Link
              href="/products?onSale=true"
              className="flex items-center gap-1.5 text-gray-900 hover:text-amber-600 transition-colors py-3"
            >
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              <span>Deals Today</span>
            </Link>
            <Link
              href="/products"
              className="flex items-center gap-1.5 text-gray-800 hover:text-amber-600 transition-colors py-3"
            >
              <Tag className="w-3.5 h-3.5 text-amber-500" />
              <span>Special Prices</span>
            </Link>
            <Link
              href="/products?category=Fruits%20%26%20Vegetables"
              className="flex items-center gap-1 hover:text-amber-600 transition-colors py-3 group"
            >
              <span>Fresh</span>
            </Link>
            <Link
              href="/products?category=Frozen%20Seafoods"
              className="flex items-center gap-1 hover:text-amber-600 transition-colors py-3 group"
            >
              <span>Frozen</span>
            </Link>
            <Link
              href="/products?category=Coffees%20and%20Teas"
              className="flex items-center gap-1 hover:text-amber-600 transition-colors py-3 group"
            >
              <span>Drinks</span>
            </Link>
            <Link
              href="/products"
              className="flex items-center gap-1 hover:text-amber-600 transition-colors py-3 group"
            >
              <span>Shop</span>
            </Link>
          </nav>

          {/* Right Action Links */}
          <div className="flex items-center gap-2.5">
            <Link
              href="/overview"
              className="flex items-center gap-1.5 text-xs font-bold text-gray-900 bg-gray-100 hover:bg-amber-100 px-3 py-1.5 rounded-full transition-colors border border-gray-200"
            >
              <span>UI Flow</span>
            </Link>

            <Link
              href="/design"
              className="flex items-center gap-1.5 text-xs font-bold text-amber-900 bg-amber-400/20 hover:bg-amber-400/30 px-3 py-1.5 rounded-full transition-colors border border-amber-300/60"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600 fill-amber-400" />
              <span>Design System</span>
            </Link>

            {/* Recently Viewed */}
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 cursor-pointer py-3">
              <Clock className="w-3.5 h-3.5 text-gray-400" />
              <span>Recently Viewed</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
