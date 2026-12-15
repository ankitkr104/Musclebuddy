"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CHECKOUT_CONFIG } from "@/config/checkoutConfig";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

export function CartDrawer() {
  const { profile, openAuthModal } = useAuth();
  const {
    items,
    isCartOpen,
    closeCart,
    orderType,
    setOrderType,
    subtotalInr,
    deliveryFeeInr,
    totalInr,
    totalItems,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  useEffect(() => {
    if (!isCartOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  const amountRemainingForMin = Math.max(
    0,
    CHECKOUT_CONFIG.minimumOrderInr - subtotalInr
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      className="fixed inset-0 z-50 flex justify-end bg-mb-charcoal/55 backdrop-blur-xs"
      onClick={closeCart}
    >
      <div
        className="w-full max-w-md h-full bg-mb-white border-l border-mb-border shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-mb-border flex items-center justify-between bg-mb-white">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-mb-tint text-mb-forest flex items-center justify-center">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-mb-forest leading-none">
                Your Cart
              </h2>
              <p className="text-xs text-mb-muted mt-1">
                {totalItems} {totalItems === 1 ? "item" : "items"} selected
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-medium text-mb-muted hover:text-red-700 px-2 py-1 rounded-lg cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={closeCart}
              aria-label="Close cart"
              className="h-9 w-9 rounded-xl border border-mb-border text-mb-forest hover:bg-mb-tint flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Cart Body */}
        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="h-16 w-16 rounded-2xl bg-mb-cream border border-mb-border flex items-center justify-center text-mb-leaf mb-4">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h3 className="font-heading text-xl font-bold text-mb-forest">
              Your cart is empty
            </h3>
            <p className="mt-2 text-sm text-mb-muted max-w-xs leading-relaxed">
              Explore our menu and add bowls, oats, or snacks to your cart.
            </p>
            <Link href="/#menu" onClick={closeCart} className="mt-6">
              <Button variant="primary" size="md">
                Explore Menu
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Order Type Switcher */}
            <div className="px-5 pt-4 pb-2">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-mb-cream border border-mb-border">
                <button
                  type="button"
                  onClick={() => setOrderType("delivery")}
                  className={`h-9 rounded-lg text-xs font-heading font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    orderType === "delivery"
                      ? "bg-mb-forest text-mb-white shadow-xs"
                      : "text-mb-charcoal hover:text-mb-forest"
                  }`}
                >
                  <Truck className="h-3.5 w-3.5" />
                  Home Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType("pickup")}
                  className={`h-9 rounded-lg text-xs font-heading font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    orderType === "pickup"
                      ? "bg-mb-forest text-mb-white shadow-xs"
                      : "text-mb-charcoal hover:text-mb-forest"
                  }`}
                >
                  <Store className="h-3.5 w-3.5" />
                  Kitchen Pickup
                </button>
              </div>
            </div>

            {/* Items List */}
            <div className="flex-1 overflow-y-auto px-5 py-3 space-y-3">
              {items.map((item) => (
                <div
                  key={item.cartItemId}
                  className="rounded-2xl border border-mb-border bg-mb-cream/40 p-3.5 flex gap-3.5"
                >
                  <div className="relative h-18 w-18 rounded-xl overflow-hidden border border-mb-border shrink-0 bg-mb-cream">
                    <Image
                      src={item.meal.imageUrl}
                      alt={item.meal.name}
                      fill
                      sizes="72px"
                      className="object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-heading text-sm font-bold text-mb-forest truncate">
                          {item.meal.name}
                        </h3>
                        {item.selectedSize && (
                          <span className="inline-block mt-0.5 text-[11px] font-semibold text-mb-green bg-mb-tint px-2 py-0.5 rounded-full">
                            Size: {item.selectedSize.label}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.cartItemId)}
                        aria-label={`Remove ${item.meal.name}`}
                        className="text-mb-muted hover:text-red-700 p-1 -mr-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {item.selectedCustomizations &&
                      item.selectedCustomizations.length > 0 && (
                        <ul className="mt-1 space-y-0.5">
                          {item.selectedCustomizations.map((opt) => (
                            <li
                              key={`${opt.groupId}-${opt.optionId}`}
                              className="text-[11px] text-mb-muted flex items-center justify-between gap-2"
                            >
                              <span className="truncate">• {opt.label}</span>
                              {opt.priceDeltaInr > 0 && (
                                <span className="shrink-0 font-medium text-mb-forest">
                                  +₹{opt.priceDeltaInr}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}

                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="mb-price text-sm">
                        ₹{item.unitPriceInr * item.quantity}
                      </span>

                      <div className="inline-flex items-center gap-1 rounded-lg bg-mb-white border border-mb-border p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.cartItemId, item.quantity - 1)
                          }
                          aria-label={`Decrease quantity of ${item.meal.name}`}
                          className="h-6 w-6 inline-flex items-center justify-center rounded-md text-mb-forest hover:bg-mb-tint cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center font-heading text-xs font-bold text-mb-forest">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.cartItemId, item.quantity + 1)
                          }
                          aria-label={`Increase quantity of ${item.meal.name}`}
                          className="h-6 w-6 inline-flex items-center justify-center rounded-md text-mb-forest hover:bg-mb-tint cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary & Checkout Footer */}
            <div className="border-t border-mb-border bg-mb-white p-5 space-y-3">
              {amountRemainingForMin > 0 && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-amber-900">
                  Add <span className="font-bold">₹{amountRemainingForMin}</span>{" "}
                  more to reach the minimum order of ₹
                  {CHECKOUT_CONFIG.minimumOrderInr}.
                </div>
              )}

              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-mb-muted">
                  <span>Subtotal</span>
                  <span className="font-medium text-mb-charcoal">
                    ₹{subtotalInr}
                  </span>
                </div>
                <div className="flex justify-between text-mb-muted">
                  <span>
                    {orderType === "pickup"
                      ? "Pickup Fee"
                      : "Delivery Charge"}
                  </span>
                  <span className="font-medium text-mb-charcoal">
                    {deliveryFeeInr === 0 ? "Free" : `₹${deliveryFeeInr}`}
                  </span>
                </div>
                <div className="pt-2 border-t border-mb-border flex justify-between items-baseline">
                  <span className="font-heading font-bold text-mb-forest">
                    Total
                  </span>
                  <span className="mb-price text-xl">₹{totalInr}</span>
                </div>
              </div>

              <Link href="/checkout" onClick={closeCart} className="block">
                <Button variant="primary" size="lg" fullWidth>
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>

              {!profile && (
                <p className="text-[11px] text-center text-mb-muted">
                  Guest checkout supported, or{" "}
                  <button
                    type="button"
                    onClick={() => {
                      closeCart();
                      openAuthModal("signin");
                    }}
                    className="font-semibold text-mb-green hover:underline cursor-pointer"
                  >
                    login to autofill details
                  </button>
                  .
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
