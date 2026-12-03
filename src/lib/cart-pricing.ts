export const FREE_DELIVERY_THRESHOLD = 35;
export const STANDARD_DELIVERY_FEE = 4.99;

export interface AppliedPromo {
  code: string;
  label: string;
  discountAmount: number;
}

export type PromoValidationResult =
  | { ok: true; promo: AppliedPromo }
  | { ok: false; message: string };

export interface CheckoutSummary {
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  freeDeliveryRemaining: number;
  freeDeliveryProgress: number;
  total: number;
  appliedPromo: AppliedPromo | null;
}

export function applyPromoCode(
  rawCode: string,
  subtotal: number
): PromoValidationResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { ok: false, message: "Enter a voucher code to apply." };
  }

  if (subtotal <= 0) {
    return { ok: false, message: "Add items to your cart before applying a voucher." };
  }

  if (code === "WELCOME15") {
    const discountAmount = Number((subtotal * 0.15).toFixed(2));
    return {
      ok: true,
      promo: {
        code: "WELCOME15",
        label: "15% Member Welcome Discount",
        discountAmount,
      },
    };
  }

  if (code === "NEWSLETTER10") {
    const discountAmount = Number(Math.min(10, subtotal).toFixed(2));
    return {
      ok: true,
      promo: {
        code: "NEWSLETTER10",
        label: "$10.00 Newsletter Voucher",
        discountAmount,
      },
    };
  }

  return {
    ok: false,
    message: `Code "${code}" is not valid. Try WELCOME15 or NEWSLETTER10.`,
  };
}

export function calculateCheckoutSummary(
  subtotal: number,
  promoCode?: string | null
): CheckoutSummary {
  const safeSubtotal = Math.max(0, Number(subtotal.toFixed(2)));
  let appliedPromo: AppliedPromo | null = null;
  let discountAmount = 0;

  if (promoCode && safeSubtotal > 0) {
    const res = applyPromoCode(promoCode, safeSubtotal);
    if (res.ok) {
      appliedPromo = res.promo;
      discountAmount = res.promo.discountAmount;
    }
  }

  const afterDiscount = Math.max(0, Number((safeSubtotal - discountAmount).toFixed(2)));
  const qualifiesForFreeDelivery =
    safeSubtotal === 0 || safeSubtotal >= FREE_DELIVERY_THRESHOLD;
  const deliveryFee =
    safeSubtotal === 0 ? 0 : qualifiesForFreeDelivery ? 0 : STANDARD_DELIVERY_FEE;

  const freeDeliveryRemaining =
    safeSubtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : Number((FREE_DELIVERY_THRESHOLD - safeSubtotal).toFixed(2));
  const freeDeliveryProgress = Math.min(
    100,
    Math.round((safeSubtotal / FREE_DELIVERY_THRESHOLD) * 100)
  );

  const total = Number((afterDiscount + deliveryFee).toFixed(2));

  return {
    subtotal: safeSubtotal,
    discountAmount,
    deliveryFee,
    freeDeliveryRemaining,
    freeDeliveryProgress,
    total,
    appliedPromo,
  };
}
