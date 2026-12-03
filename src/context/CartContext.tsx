"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

interface CartApiResponse {
  items: CartItem[];
  cartCount: number;
  cartTotal: number;
}

interface CartContextType {
  items: CartItem[];
  cartCount: number;
  cartTotal: number;
  wishlistCount: number;
  wishlist: string[];
  isLoading: boolean;
  isUpdatingItemId: string | null;
  isClearing: boolean;
  errorMessage: string | null;
  toastMessage: string | null;
  addToCart: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => Promise<boolean>;
  removeFromCart: (productId: string) => Promise<boolean>;
  clearCart: () => Promise<boolean>;
  refreshCart: () => Promise<void>;
  toggleWishlist: (id: string) => boolean;
  closeToast: () => void;
  clearError: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [cartCount, setCartCount] = useState(0);
  const [cartTotal, setCartTotal] = useState(0);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingItemId, setIsUpdatingItemId] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  const applyCartPayload = useCallback((data: CartApiResponse) => {
    setItems(Array.isArray(data.items) ? data.items : []);
    setCartCount(typeof data.cartCount === "number" ? data.cartCount : 0);
    setCartTotal(typeof data.cartTotal === "number" ? data.cartTotal : 0);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Could not load shopping cart.");
      }
      const data: CartApiResponse = await res.json();
      applyCartPayload(data);
      setErrorMessage(null);
    } catch {
      setErrorMessage("Could not load your cart from the server. Please retry.");
    } finally {
      setIsLoading(false);
    }
  }, [applyCartPayload]);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetch("/api/cart", { cache: "no-store", signal: controller.signal })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: CartApiResponse | null) => {
          if (data) applyCartPayload(data);
        }),
      fetch("/api/wishlist", { cache: "no-store", signal: controller.signal })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { wishlistIds?: string[] } | null) => {
          if (data && Array.isArray(data.wishlistIds)) {
            setWishlist(data.wishlistIds);
          }
        }),
    ])
      .catch(() => {
        if (!controller.signal.aborted) {
          setErrorMessage("Could not sync your cart. Please retry.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, [applyCartPayload]);

  const addToCart = useCallback(
    (item: Omit<CartItem, "quantity">, quantity = 1) => {
      const safeQty = Math.max(1, Math.floor(quantity));
      setIsUpdatingItemId(item.id);
      setErrorMessage(null);

      fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [{ productId: item.id, quantity: safeQty }],
        }),
      })
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.message || "Unable to add item to cart.");
          }
          applyCartPayload(data);
          showToast(`Added "${item.name}" (×${safeQty}) to your cart.`);
        })
        .catch((err: unknown) => {
          const msg =
            err instanceof Error ? err.message : "Unable to add item to cart.";
          setErrorMessage(msg);
          showToast(msg);
        })
        .finally(() => {
          setIsUpdatingItemId((current) =>
            current === item.id ? null : current
          );
        });
    },
    [applyCartPayload, showToast]
  );

  const updateQuantity = useCallback(
    async (productId: string, quantity: number): Promise<boolean> => {
      const safeQty = Math.max(1, Math.floor(quantity));
      setIsUpdatingItemId(productId);
      setErrorMessage(null);

      try {
        const res = await fetch(
          `/api/cart/items/${encodeURIComponent(productId)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ quantity: safeQty }),
          }
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Could not update item quantity.");
        }
        applyCartPayload(data);
        return true;
      } catch (err: unknown) {
        setErrorMessage(
          err instanceof Error ? err.message : "Could not update item quantity."
        );
        return false;
      } finally {
        setIsUpdatingItemId((current) =>
          current === productId ? null : current
        );
      }
    },
    [applyCartPayload]
  );

  const removeFromCart = useCallback(
    async (productId: string): Promise<boolean> => {
      setIsUpdatingItemId(productId);
      setErrorMessage(null);

      try {
        const res = await fetch(
          `/api/cart/items/${encodeURIComponent(productId)}`,
          { method: "DELETE" }
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Could not remove item from cart.");
        }
        applyCartPayload(data);
        showToast("Item removed from your cart.");
        return true;
      } catch (err: unknown) {
        setErrorMessage(
          err instanceof Error ? err.message : "Could not remove item from cart."
        );
        return false;
      } finally {
        setIsUpdatingItemId((current) =>
          current === productId ? null : current
        );
      }
    },
    [applyCartPayload, showToast]
  );

  const clearCart = useCallback(async (): Promise<boolean> => {
    setIsClearing(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/cart", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Could not clear shopping cart.");
      }
      applyCartPayload(data);
      return true;
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not clear shopping cart."
      );
      return false;
    } finally {
      setIsClearing(false);
    }
  }, [applyCartPayload]);

  const toggleWishlist = useCallback(
    (id: string) => {
      const willAdd = !wishlist.includes(id);
      setWishlist((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );

      fetch(`/api/wishlist/${encodeURIComponent(id)}/toggle`, {
        method: "POST",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { wishlisted?: boolean } | null) => {
          if (!data || typeof data.wishlisted !== "boolean") return;
          setWishlist((prev) => {
            if (data.wishlisted) {
              return prev.includes(id) ? prev : [...prev, id];
            }
            return prev.filter((item) => item !== id);
          });
        })
        .catch(() => {
          // Revert optimistic update on failure
          setWishlist((prev) =>
            willAdd
              ? prev.filter((item) => item !== id)
              : prev.includes(id)
                ? prev
                : [...prev, id]
          );
        });

      return willAdd;
    },
    [wishlist]
  );

  const closeToast = useCallback(() => {
    setToastMessage(null);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
  }, []);

  const clearError = useCallback(() => setErrorMessage(null), []);

  return (
    <CartContext.Provider
      value={{
        items,
        cartCount,
        cartTotal,
        wishlistCount: wishlist.length,
        wishlist,
        isLoading,
        isUpdatingItemId,
        isClearing,
        errorMessage,
        toastMessage,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        refreshCart,
        toggleWishlist,
        closeToast,
        clearError,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
