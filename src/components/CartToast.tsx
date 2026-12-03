"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, X, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function CartToast() {
  const { toastMessage, closeToast } = useCart();

  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-gray-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-gray-700 animate-in fade-in slide-in-from-bottom-4 duration-300 max-w-md"
    >
      <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />
      <span className="text-xs font-semibold leading-snug flex-1">
        {toastMessage}
      </span>
      <Link
        href="/cart"
        onClick={closeToast}
        className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-900 bg-[#fab528] hover:bg-[#e59d12] px-2.5 py-1 rounded-md transition-colors shrink-0"
      >
        <ShoppingBag className="w-3 h-3" />
        <span>View Cart</span>
      </Link>
      <button
        type="button"
        onClick={closeToast}
        className="text-gray-400 hover:text-white transition-colors p-1 cursor-pointer"
        aria-label="Close notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
