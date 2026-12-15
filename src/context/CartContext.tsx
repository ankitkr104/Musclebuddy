"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { calculateDeliveryFee } from "@/config/checkoutConfig";
import type {
  CartItem,
  Meal,
  MealSizeOption,
  OrderType,
  SelectedCustomization,
} from "@/types";

const CART_STORAGE_KEY = "musclebuddy_cart_v2";
const emptySubscribe = () => () => {};

function buildCartItemId(
  mealId: string,
  sizeId?: string,
  customizations?: SelectedCustomization[]
): string {
  const base = sizeId ? `${mealId}__size:${sizeId}` : mealId;
  if (!customizations || customizations.length === 0) {
    return base;
  }
  const key = [...customizations]
    .sort((a, b) => a.optionId.localeCompare(b.optionId))
    .map((c) => `${c.groupId}:${c.optionId}`)
    .join("|");
  return `${base}__${key}`;
}

function loadStoredCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && item.meal && item.quantity > 0)
      .map((item) => ({
        ...item,
        cartItemId:
          item.cartItemId ??
          buildCartItemId(
            item.meal.id,
            item.selectedSize?.id,
            item.selectedCustomizations
          ),
        unitPriceInr:
          item.unitPriceInr ??
          item.selectedSize?.priceInr ??
          item.meal.priceInr,
      }));
  } catch {
    return [];
  }
}

interface CartContextValue {
  items: CartItem[];
  isHydrated: boolean;
  isCartOpen: boolean;
  orderType: OrderType;
  totalItems: number;
  subtotalInr: number;
  deliveryFeeInr: number;
  totalInr: number;
  openCart: () => void;
  closeCart: () => void;
  setOrderType: (type: OrderType) => void;
  addItem: (
    meal: Meal,
    quantity?: number,
    selectedCustomizations?: SelectedCustomization[],
    selectedSize?: MealSizeOption
  ) => void;
  removeItem: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  getItemQuantity: (mealId: string) => number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [storedItems, setStoredItems] = useState<CartItem[]>(loadStoredCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orderType, setOrderType] = useState<OrderType>("delivery");

  const items = useMemo(
    () => (isHydrated ? storedItems : []),
    [isHydrated, storedItems]
  );

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(storedItems)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [storedItems, isHydrated]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const addItem = useCallback(
    (
      meal: Meal,
      quantity = 1,
      selectedCustomizations?: SelectedCustomization[],
      selectedSize?: MealSizeOption
    ) => {
      const resolvedSize = selectedSize ?? meal.sizes?.[0];
      const cartItemId = buildCartItemId(
        meal.id,
        resolvedSize?.id,
        selectedCustomizations
      );
      const basePrice = resolvedSize ? resolvedSize.priceInr : meal.priceInr;
      const customizationDelta = (selectedCustomizations ?? []).reduce(
        (sum, opt) => sum + opt.priceDeltaInr,
        0
      );
      const unitPriceInr = basePrice + customizationDelta;

      setStoredItems((prev) => {
        const existingIndex = prev.findIndex(
          (item) => item.cartItemId === cartItemId
        );
        if (existingIndex > -1) {
          return prev.map((item, idx) =>
            idx === existingIndex
              ? { ...item, quantity: item.quantity + quantity }
              : item
          );
        }
        return [
          ...prev,
          {
            cartItemId,
            meal,
            quantity,
            selectedSize: resolvedSize,
            unitPriceInr,
            selectedCustomizations,
          },
        ];
      });
    },
    []
  );

  const removeItem = useCallback((cartItemId: string) => {
    setStoredItems((prev) =>
      prev.filter((item) => item.cartItemId !== cartItemId)
    );
  }, []);

  const updateQuantity = useCallback(
    (cartItemId: string, quantity: number) => {
      if (quantity <= 0) {
        setStoredItems((prev) =>
          prev.filter((item) => item.cartItemId !== cartItemId)
        );
        return;
      }
      setStoredItems((prev) =>
        prev.map((item) =>
          item.cartItemId === cartItemId ? { ...item, quantity } : item
        )
      );
    },
    []
  );

  const clearCart = useCallback(() => {
    setStoredItems([]);
  }, []);

  const getItemQuantity = useCallback(
    (mealId: string) => {
      return items
        .filter((item) => item.meal.id === mealId)
        .reduce((sum, item) => sum + item.quantity, 0);
    },
    [items]
  );

  const summary = useMemo(() => {
    const totals = items.reduce(
      (acc, item) => {
        acc.totalItems += item.quantity;
        acc.subtotalInr += item.unitPriceInr * item.quantity;
        return acc;
      },
      {
        totalItems: 0,
        subtotalInr: 0,
      }
    );

    const deliveryFeeInr = calculateDeliveryFee(totals.subtotalInr, orderType);
    const totalInr = totals.subtotalInr + deliveryFeeInr;

    return {
      ...totals,
      deliveryFeeInr,
      totalInr,
    };
  }, [items, orderType]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      isHydrated,
      isCartOpen,
      orderType,
      ...summary,
      openCart,
      closeCart,
      setOrderType,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      getItemQuantity,
    }),
    [
      items,
      isHydrated,
      isCartOpen,
      orderType,
      summary,
      openCart,
      closeCart,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      getItemQuantity,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
