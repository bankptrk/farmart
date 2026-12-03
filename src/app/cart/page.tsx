"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShoppingBag,
  Trash2,
  Heart,
  Truck,
  ShieldCheck,
  Tag,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  Plus,
  X,
  Receipt,
} from "lucide-react";

import { CartProvider, useCart, type CartItem } from "@/context/CartContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartToast from "@/components/CartToast";
import TrustBadges from "@/components/TrustBadges";
import Breadcrumbs from "@/components/Breadcrumbs";
import QuantityStepper from "@/components/QuantityStepper";
import Dialog from "@/components/Dialog";
import {
  applyPromoCode,
  calculateCheckoutSummary,
  FREE_DELIVERY_THRESHOLD,
} from "@/lib/cart-pricing";
import type { Product } from "@/types/product";

type DeliveryWindow = "express-2hr" | "tomorrow-morning";

interface CompletedOrder {
  orderNumber: string;
  placedAt: string;
  customerName: string;
  deliveryAddress: string;
  deliveryWindowLabel: string;
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  total: number;
  promoCode: string | null;
}

const DELIVERY_OPTIONS: Array<{
  id: DeliveryWindow;
  title: string;
  subtitle: string;
}> = [
  {
    id: "express-2hr",
    title: "Same-Day 2hr Express",
    subtitle: "Chilled electric van • Insulated eco-pouch",
  },
  {
    id: "tomorrow-morning",
    title: "Tomorrow Morning (8:00 – 10:00 AM)",
    subtitle: "Scheduled fresh farm morning drop",
  },
];

function formatMoney(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function CartPageContent() {
  const {
    items,
    cartCount,
    cartTotal,
    wishlist,
    isLoading,
    isUpdatingItemId,
    isClearing,
    errorMessage,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    refreshCart,
    toggleWishlist,
    clearError,
  } = useCart();

  const [promoInput, setPromoInput] = useState("");
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [promoFeedback, setPromoFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const [deliveryWindow, setDeliveryWindow] =
    useState<DeliveryWindow>("express-2hr");
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<CompletedOrder | null>(
    null
  );

  // Checkout form state
  const [customerName, setCustomerName] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Live recommended products from SQLite
  const [recommendations, setRecommendations] = useState<Product[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/products?inStockOnly=true&limit=10", {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: Product[] } | null) => {
        if (data && Array.isArray(data.items)) {
          setRecommendations(data.items);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  const summary = useMemo(
    () => calculateCheckoutSummary(cartTotal, appliedCode),
    [cartTotal, appliedCode]
  );

  const cartItemIds = useMemo(() => new Set(items.map((i) => i.id)), [items]);

  const suggestedAddOns = useMemo(
    () =>
      recommendations.filter((p) => !cartItemIds.has(p.id)).slice(0, 4),
    [recommendations, cartItemIds]
  );

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput, cartTotal);
    if (!res.ok) {
      setPromoFeedback({ type: "error", text: res.message });
      return;
    }
    setAppliedCode(res.promo.code);
    setPromoInput("");
    setPromoFeedback({
      type: "success",
      text: `${res.promo.code} applied — you save ${formatMoney(res.promo.discountAmount)}.`,
    });
  };

  const handleRemovePromo = () => {
    setAppliedCode(null);
    setPromoFeedback(null);
  };

  const handleConfirmClearCart = async () => {
    const ok = await clearCart();
    if (ok) {
      setAppliedCode(null);
      setPromoFeedback(null);
      setIsClearDialogOpen(false);
    }
  };

  const handlePlaceOrder = async () => {
    const name = customerName.trim();
    const address = deliveryAddress.trim();
    const phoneTrimmed = phone.trim();

    if (name.length < 2) {
      setCheckoutError("Please enter the recipient's full name.");
      return;
    }
    if (address.length < 6) {
      setCheckoutError("Please enter a valid street address for cold-chain delivery.");
      return;
    }
    if (phoneTrimmed.length < 6) {
      setCheckoutError("Please enter a contact phone number for delivery updates.");
      return;
    }

    setCheckoutError(null);
    setIsPlacingOrder(true);

    const itemsSnapshot = items.map((i) => ({ ...i }));
    const summarySnapshot = { ...summary };
    const selectedDelivery =
      DELIVERY_OPTIONS.find((opt) => opt.id === deliveryWindow) ??
      DELIVERY_OPTIONS[0];

    const cleared = await clearCart();
    setIsPlacingOrder(false);

    if (!cleared) {
      setCheckoutError("Could not finalize your order. Please try again.");
      return;
    }

    const orderNumber = `FM-${Math.floor(100000 + Math.random() * 900000)}`;
    setCompletedOrder({
      orderNumber,
      placedAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      customerName: name,
      deliveryAddress: address,
      deliveryWindowLabel: selectedDelivery.title,
      items: itemsSnapshot,
      subtotal: summarySnapshot.subtotal,
      discountAmount: summarySnapshot.discountAmount,
      deliveryFee: summarySnapshot.deliveryFee,
      total: summarySnapshot.total,
      promoCode: summarySnapshot.appliedPromo?.code ?? null,
    });

    setAppliedCode(null);
    setPromoFeedback(null);
    setIsCheckoutOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] flex flex-col font-sans selection:bg-amber-200 selection:text-amber-900">
      <Header />

      <main className="flex-1 pb-16">
        {/* Breadcrumb Bar */}
        <div className="bg-white border-b border-gray-200/80">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
            <Breadcrumbs items={[{ label: "Shopping Cart" }]} />
          </div>
        </div>

        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 space-y-8">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                Shopping Cart
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                {isLoading
                  ? "Syncing your fresh grocery basket..."
                  : cartCount === 0
                    ? "Your basket is currently empty."
                    : `${cartCount} ${cartCount === 1 ? "item" : "items"} ready for cold-chain delivery.`}
              </p>
            </div>

            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-amber-700 transition-colors w-fit"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Continue Shopping</span>
            </Link>
          </div>

          {/* API Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs text-red-800"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span className="font-semibold">{errorMessage}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    clearError();
                    refreshCart();
                  }}
                  className="font-bold text-red-900 underline hover:no-underline cursor-pointer"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={clearError}
                  aria-label="Dismiss error"
                  className="p-1 text-red-600 hover:text-red-900 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Completed Order Confirmation Receipt */}
          {completedOrder && (
            <section
              aria-label="Order confirmation"
              className="bg-white rounded-2xl border border-emerald-200 shadow-sm overflow-hidden"
            >
              <div className="bg-emerald-50/80 border-b border-emerald-200/80 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-emerald-950">
                      Order confirmed — {completedOrder.orderNumber}
                    </h2>
                    <p className="text-xs text-emerald-800 mt-0.5">
                      Placed at {completedOrder.placedAt} for{" "}
                      <strong>{completedOrder.customerName}</strong> •{" "}
                      {completedOrder.deliveryWindowLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCompletedOrder(null)}
                  className="text-xs font-bold text-emerald-900 bg-white hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-lg transition-colors cursor-pointer w-fit"
                >
                  Dismiss Receipt
                </button>
              </div>

              <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 text-xs">
                <div className="md:col-span-7 space-y-2.5">
                  <h3 className="font-bold text-gray-900 flex items-center gap-1.5">
                    <Receipt className="w-4 h-4 text-emerald-600" />
                    <span>Items Ordered ({completedOrder.items.length})</span>
                  </h3>
                  <ul className="divide-y divide-gray-100 border border-gray-100 rounded-xl">
                    {completedOrder.items.map((item) => (
                      <li
                        key={item.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <span className="font-semibold text-gray-800 truncate">
                          {item.name}{" "}
                          <span className="text-gray-500 font-mono">
                            ×{item.quantity}
                          </span>
                        </span>
                        <span className="font-mono font-bold text-gray-900 tabular-nums shrink-0">
                          {formatMoney(item.price * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="md:col-span-5 space-y-2 bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <p className="font-bold text-gray-900">Delivery Address</p>
                  <p className="text-gray-600 leading-relaxed">
                    {completedOrder.deliveryAddress}
                  </p>
                  <div className="pt-3 mt-3 border-t border-gray-200 space-y-1.5 font-mono tabular-nums">
                    <div className="flex justify-between text-gray-600">
                      <span className="font-sans">Subtotal</span>
                      <span>{formatMoney(completedOrder.subtotal)}</span>
                    </div>
                    {completedOrder.discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span className="font-sans">
                          Voucher ({completedOrder.promoCode})
                        </span>
                        <span>-{formatMoney(completedOrder.discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-gray-600">
                      <span className="font-sans">Delivery</span>
                      <span>
                        {completedOrder.deliveryFee === 0
                          ? "FREE"
                          : formatMoney(completedOrder.deliveryFee)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-black text-gray-900 pt-2 border-t border-gray-200">
                      <span className="font-sans">Total Paid</span>
                      <span>{formatMoney(completedOrder.total)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Main Cart Grid or Loading / Empty States */}
          {isLoading ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200/80 p-6 space-y-5">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="flex items-center gap-4 animate-pulse py-3 border-b border-gray-100 last:border-0"
                  >
                    <div className="w-20 h-20 rounded-xl bg-gray-100 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-100 rounded w-1/2" />
                      <div className="h-3 bg-gray-100 rounded w-1/4" />
                    </div>
                    <div className="h-8 w-24 bg-gray-100 rounded-lg" />
                  </div>
                ))}
              </div>
              <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200/80 p-6 space-y-4 animate-pulse">
                <div className="h-5 bg-gray-100 rounded w-1/2" />
                <div className="h-10 bg-gray-100 rounded-lg w-full" />
                <div className="h-24 bg-gray-100 rounded-lg w-full" />
                <div className="h-12 bg-gray-100 rounded-lg w-full" />
              </div>
            </div>
          ) : items.length === 0 ? (
            /* Empty Cart State */
            <section className="bg-white rounded-2xl border border-gray-200/80 p-8 sm:p-12 text-center shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center mx-auto mb-5">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">
                Your shopping cart is empty
              </h2>
              <p className="text-sm text-gray-600 mt-2 max-w-md mx-auto leading-relaxed">
                Explore organic produce, artisan breads, wild-caught seafood, and
                daily deals — or add a fresh pick below to get started.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 bg-[#fab528] hover:bg-[#e59d12] text-gray-900 font-bold text-xs uppercase tracking-wider px-6 py-3.5 rounded-lg transition-colors shadow-2xs"
                >
                  <span>Browse All Groceries</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/products?onSale=true"
                  className="inline-flex items-center gap-2 bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 hover:border-gray-900 font-bold text-xs uppercase tracking-wider px-5 py-3.5 rounded-lg transition-colors"
                >
                  <Tag className="w-3.5 h-3.5 text-amber-600" />
                  <span>Shop Deals Today</span>
                </Link>
              </div>
            </section>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Free Delivery Bar + Items List */}
              <div className="lg:col-span-8 space-y-5">
                {/* Free Express Delivery Progress Banner */}
                <div className="bg-white rounded-2xl border border-gray-200/80 px-5 py-4 shadow-2xs space-y-2.5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-gray-800">
                      <Truck
                        className={`w-4 h-4 shrink-0 ${
                          summary.freeDeliveryRemaining === 0
                            ? "text-emerald-600"
                            : "text-amber-600"
                        }`}
                      />
                      {summary.freeDeliveryRemaining === 0 ? (
                        <span className="text-emerald-800">
                          You unlocked{" "}
                          <strong className="font-bold">
                            Free Express Cold-Chain Delivery
                          </strong>
                          !
                        </span>
                      ) : (
                        <span>
                          Add{" "}
                          <strong className="font-mono font-bold text-gray-900 tabular-nums">
                            {formatMoney(summary.freeDeliveryRemaining)}
                          </strong>{" "}
                          more to unlock{" "}
                          <strong className="text-gray-900">
                            Free Express Delivery
                          </strong>{" "}
                          (orders ${FREE_DELIVERY_THRESHOLD}+).
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] font-bold text-gray-500 tabular-nums shrink-0">
                      {summary.freeDeliveryProgress}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        summary.freeDeliveryRemaining === 0
                          ? "bg-emerald-500"
                          : "bg-[#fab528]"
                      }`}
                      style={{ width: `${summary.freeDeliveryProgress}%` }}
                    />
                  </div>
                </div>

                {/* Cart Items Table / List Surface */}
                <section
                  aria-label="Cart items"
                  className="bg-white rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden"
                >
                  {/* Column Headers (Desktop) */}
                  <div className="hidden sm:grid sm:grid-cols-12 gap-4 px-6 py-3.5 bg-gray-50/90 border-b border-gray-200/70 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                    <span className="col-span-6">Product</span>
                    <span className="col-span-3 text-center">Quantity</span>
                    <span className="col-span-3 text-right">Subtotal</span>
                  </div>

                  {/* Line Items */}
                  <ul className="divide-y divide-gray-100">
                    {items.map((item) => {
                      const isRowBusy = isUpdatingItemId === item.id;
                      const isSaved = wishlist.includes(item.id);
                      const lineTotal = item.price * item.quantity;

                      return (
                        <li
                          key={item.id}
                          className={`p-5 sm:px-6 transition-opacity ${
                            isRowBusy ? "opacity-70" : ""
                          }`}
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                            {/* Product Thumbnail + Title + Unit Price */}
                            <div className="sm:col-span-6 flex items-start gap-4 min-w-0">
                              <Link
                                href={`/products/${encodeURIComponent(item.id)}`}
                                className="relative w-20 h-20 rounded-xl bg-gray-50 border border-gray-200/80 shrink-0 overflow-hidden hover:border-amber-400 transition-colors"
                              >
                                <Image
                                  src={item.image}
                                  alt={item.name}
                                  fill
                                  sizes="80px"
                                  className="object-contain p-2"
                                />
                              </Link>

                              <div className="min-w-0 flex-1 space-y-1.5">
                                <Link
                                  href={`/products/${encodeURIComponent(item.id)}`}
                                  className="text-sm font-bold text-gray-900 hover:text-amber-700 transition-colors line-clamp-2 leading-snug"
                                >
                                  {item.name}
                                </Link>
                                <p className="font-mono text-xs font-semibold text-gray-600 tabular-nums">
                                  {formatMoney(item.price)} each
                                </p>

                                {/* Row Quick Actions */}
                                <div className="flex items-center gap-3 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => toggleWishlist(item.id)}
                                    className={`inline-flex items-center gap-1 text-xs font-semibold transition-colors cursor-pointer ${
                                      isSaved
                                        ? "text-rose-600"
                                        : "text-gray-500 hover:text-rose-600"
                                    }`}
                                  >
                                    <Heart
                                      className={`w-3.5 h-3.5 ${
                                        isSaved ? "fill-rose-500 text-rose-500" : ""
                                      }`}
                                    />
                                    <span>{isSaved ? "Saved" : "Save"}</span>
                                  </button>

                                  <span className="text-gray-200">|</span>

                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    onClick={() => removeFromCart(item.id)}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-red-600 disabled:opacity-40 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Remove</span>
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Quantity Stepper */}
                            <div className="sm:col-span-3 flex items-center justify-between sm:justify-center gap-3">
                              <span className="text-xs font-semibold text-gray-500 sm:hidden">
                                Quantity
                              </span>
                              <div className="flex items-center gap-2">
                                <QuantityStepper
                                  value={item.quantity}
                                  min={1}
                                  max={99}
                                  size="md"
                                  disabled={isRowBusy}
                                  ariaLabel={`Quantity for ${item.name}`}
                                  onChange={(nextQty) => {
                                    updateQuantity(item.id, nextQty);
                                  }}
                                />
                                {isRowBusy && (
                                  <Loader2 className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                                )}
                              </div>
                            </div>

                            {/* Line Subtotal */}
                            <div className="sm:col-span-3 flex items-center justify-between sm:justify-end">
                              <span className="text-xs font-semibold text-gray-500 sm:hidden">
                                Subtotal
                              </span>
                              <span className="font-mono text-base font-black text-gray-900 tabular-nums">
                                {formatMoney(lineTotal)}
                              </span>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {/* List Footer Bar */}
                  <div className="px-6 py-4 bg-gray-50/70 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                    <Link
                      href="/products"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-amber-700 transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Add More Groceries</span>
                    </Link>

                    <button
                      type="button"
                      disabled={isClearing}
                      onClick={() => setIsClearDialogOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Cart</span>
                    </button>
                  </div>
                </section>
              </div>

              {/* Right Column: Order Summary & Checkout */}
              <aside
                aria-label="Order summary"
                className="lg:col-span-4 lg:sticky lg:top-28 bg-white rounded-2xl border border-gray-200/80 shadow-xs p-6 space-y-6"
              >
                <h2 className="text-lg font-bold text-gray-900 tracking-tight">
                  Order Summary
                </h2>

                {/* Promo Code Form */}
                <div className="space-y-2.5">
                  <label
                    htmlFor="promo-code-input"
                    className="text-xs font-bold text-gray-700 block"
                  >
                    Promo or Voucher Code
                  </label>
                  <form
                    onSubmit={handleApplyPromo}
                    className="flex items-center gap-2"
                  >
                    <input
                      id="promo-code-input"
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="WELCOME15 or NEWSLETTER10"
                      className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-mono uppercase text-gray-900 placeholder:normal-case placeholder:font-sans placeholder-gray-400 focus:bg-white focus:border-amber-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="bg-gray-900 hover:bg-black text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-lg transition-colors cursor-pointer shrink-0"
                    >
                      Apply
                    </button>
                  </form>

                  {/* Active Applied Voucher Pill */}
                  {summary.appliedPromo && (
                    <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-xs text-emerald-900">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Tag className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="font-mono font-bold">
                          {summary.appliedPromo.code}
                        </span>
                        <span className="text-emerald-700 truncate">
                          ({summary.appliedPromo.label})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemovePromo}
                        aria-label="Remove voucher"
                        className="text-emerald-700 hover:text-emerald-950 p-0.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {promoFeedback && !summary.appliedPromo && (
                    <p
                      className={`text-xs font-medium ${
                        promoFeedback.type === "error"
                          ? "text-red-600"
                          : "text-emerald-700"
                      }`}
                    >
                      {promoFeedback.text}
                    </p>
                  )}
                </div>

                {/* Delivery Window Selector */}
                <fieldset className="space-y-2">
                  <legend className="text-xs font-bold text-gray-700 mb-1.5">
                    Delivery Window
                  </legend>
                  {DELIVERY_OPTIONS.map((opt) => {
                    const selected = deliveryWindow === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-start gap-2.5 p-3 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? "bg-amber-50/70 border-amber-400"
                            : "bg-white border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="deliveryWindow"
                          value={opt.id}
                          checked={selected}
                          onChange={() => setDeliveryWindow(opt.id)}
                          className="mt-0.5 accent-[#fab528] cursor-pointer"
                        />
                        <div className="text-xs">
                          <span className="font-bold text-gray-900 block">
                            {opt.title}
                          </span>
                          <span className="text-gray-600">{opt.subtitle}</span>
                        </div>
                      </label>
                    );
                  })}
                </fieldset>

                {/* Price Breakdown */}
                <dl className="space-y-2.5 pt-4 border-t border-gray-100 text-xs">
                  <div className="flex items-center justify-between text-gray-600">
                    <dt>Subtotal ({cartCount} items)</dt>
                    <dd className="font-mono font-semibold text-gray-900 tabular-nums">
                      {formatMoney(summary.subtotal)}
                    </dd>
                  </div>

                  {summary.discountAmount > 0 && (
                    <div className="flex items-center justify-between text-emerald-700">
                      <dt>Voucher Discount</dt>
                      <dd className="font-mono font-bold tabular-nums">
                        -{formatMoney(summary.discountAmount)}
                      </dd>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-gray-600">
                    <dt>Cold-Chain Delivery</dt>
                    <dd
                      className={`font-mono font-bold tabular-nums ${
                        summary.deliveryFee === 0
                          ? "text-emerald-700"
                          : "text-gray-900"
                      }`}
                    >
                      {summary.deliveryFee === 0
                        ? "FREE"
                        : formatMoney(summary.deliveryFee)}
                    </dd>
                  </div>

                  <div className="flex items-baseline justify-between pt-3 border-t border-gray-200">
                    <dt className="text-sm font-bold text-gray-900">
                      Estimated Total
                    </dt>
                    <dd className="font-mono text-2xl font-black text-gray-900 tabular-nums">
                      {formatMoney(summary.total)}
                    </dd>
                  </div>
                </dl>

                {/* Primary Checkout CTA */}
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutError(null);
                    setIsCheckoutOpen(true);
                  }}
                  className="w-full flex items-center justify-center gap-2 bg-[#fab528] hover:bg-[#e59d12] text-gray-900 font-bold text-xs uppercase tracking-wider py-3.5 px-6 rounded-lg transition-all shadow-2xs cursor-pointer active:scale-[0.99]"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {/* Assurance Note */}
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    100% Freshness Guarantee
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    2hr Cold-Chain
                  </span>
                </div>
              </aside>
            </div>
          )}

          {/* Live Quick-Add Fresh Picks (from SQLite) */}
          {suggestedAddOns.length > 0 && (
            <section
              aria-label="Fresh picks to add"
              className="pt-4 space-y-4"
            >
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-gray-900">
                  {items.length === 0
                    ? "Popular Fresh Picks to Start Your Basket"
                    : "Frequently Added Before Checkout"}
                </h2>
                <Link
                  href="/products"
                  className="text-xs font-bold text-gray-700 hover:text-amber-700 inline-flex items-center gap-1 transition-colors"
                >
                  <span>View Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {suggestedAddOns.map((prod) => {
                  const isAdding = isUpdatingItemId === prod.id;
                  return (
                    <div
                      key={prod.id}
                      className="bg-white rounded-xl border border-gray-200/80 p-4 flex flex-col justify-between gap-3 hover:border-amber-400 transition-colors"
                    >
                      <Link
                        href={`/products/${encodeURIComponent(prod.id)}`}
                        className="group space-y-2.5"
                      >
                        <div className="relative w-full h-32 rounded-lg bg-gray-50 overflow-hidden">
                          <Image
                            src={prod.image}
                            alt={prod.name}
                            fill
                            sizes="(max-width: 768px) 50vw, 240px"
                            className="object-contain p-3 group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold text-gray-500">
                            {prod.brand}
                          </p>
                          <h3 className="text-xs font-bold text-gray-900 group-hover:text-amber-700 line-clamp-2 leading-snug mt-0.5">
                            {prod.name}
                          </h3>
                        </div>
                      </Link>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
                        <span className="font-mono text-sm font-black text-amber-700 tabular-nums">
                          {formatMoney(prod.price)}
                        </span>
                        <button
                          type="button"
                          disabled={isAdding}
                          onClick={() =>
                            addToCart(
                              {
                                id: prod.id,
                                name: prod.name,
                                price: prod.price,
                                image: prod.image,
                              },
                              1
                            )
                          }
                          className="inline-flex items-center gap-1 bg-[#fab528] hover:bg-[#e59d12] disabled:opacity-50 text-gray-900 font-bold text-[11px] uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          {isAdding ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Plus className="w-3 h-3" />
                          )}
                          <span>Add</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Service Guarantees */}
          <div className="pt-2">
            <TrustBadges />
          </div>
        </div>
      </main>

      <Footer />
      <CartToast />

      {/* Clear Cart Confirmation Dialog */}
      <Dialog
        isOpen={isClearDialogOpen}
        onClose={() => setIsClearDialogOpen(false)}
        title="Clear your shopping cart?"
        description={`This removes all ${cartCount} ${cartCount === 1 ? "item" : "items"} from your basket. You can add them again anytime.`}
        icon={<Trash2 className="w-6 h-6" />}
        iconVariant="danger"
        confirmVariant="danger"
        size="sm"
        confirmText={isClearing ? "Clearing..." : "Clear Cart"}
        cancelText="Keep Items"
        onConfirm={handleConfirmClearCart}
      />

      {/* Checkout Dialog */}
      <Dialog
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        title="Complete Your Delivery Order"
        description={`Total due: ${formatMoney(summary.total)} (${cartCount} items • ${
          DELIVERY_OPTIONS.find((o) => o.id === deliveryWindow)?.title ?? ""
        })`}
        icon={<ShoppingBag className="w-6 h-6" />}
        iconVariant="brand"
        size="md"
        footer={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsCheckoutOpen(false)}
              className="border border-gray-200 hover:border-gray-900 bg-white text-gray-800 font-semibold px-4 py-2.5 rounded-lg text-xs tracking-wider uppercase transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isPlacingOrder}
              onClick={handlePlaceOrder}
              className="bg-[#fab528] hover:bg-[#e59d12] disabled:opacity-60 text-gray-900 font-bold px-5 py-2.5 rounded-lg text-xs tracking-wider uppercase transition-all cursor-pointer inline-flex items-center gap-2"
            >
              {isPlacingOrder && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {isPlacingOrder
                  ? "Placing Order..."
                  : `Place Order • ${formatMoney(summary.total)}`}
              </span>
            </button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label
              htmlFor="checkout-name"
              className="font-bold text-gray-700 block mb-1"
            >
              Recipient Full Name
            </label>
            <input
              id="checkout-name"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Eleanor Vance"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-gray-900 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="checkout-address"
              className="font-bold text-gray-700 block mb-1"
            >
              Delivery Street Address
            </label>
            <textarea
              id="checkout-address"
              rows={2}
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="510 Market Street, Suite 400, San Francisco, CA"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-gray-900 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="checkout-phone"
              className="font-bold text-gray-700 block mb-1"
            >
              Contact Phone Number
            </label>
            <input
              id="checkout-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (415) 555-0192"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-gray-900 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {checkoutError && (
            <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {checkoutError}
            </p>
          )}
        </div>
      </Dialog>
    </div>
  );
}

export default function CartPage() {
  return (
    <CartProvider>
      <CartPageContent />
    </CartProvider>
  );
}
