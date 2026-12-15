"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";

export function MobileStickyCartBar() {
  const pathname = usePathname();
  const { totalItems, subtotalInr, isHydrated, isCartOpen, openCart } =
    useCart();

  // Hide on checkout page, when cart drawer is open, or when cart is empty
  if (
    !isHydrated ||
    totalItems === 0 ||
    isCartOpen ||
    pathname === "/checkout"
  ) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Quick Cart Bar"
      className="md:hidden fixed bottom-3 inset-x-3 z-40 mb-animate-fade-up"
    >
      <div className="rounded-2xl bg-mb-forest text-mb-white p-2.5 pl-4 shadow-xl border border-mb-green flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={openCart}
          className="flex items-center gap-3 text-left cursor-pointer"
        >
          <span className="h-9 w-9 rounded-xl bg-mb-leaf text-mb-forest flex items-center justify-center shrink-0">
            <ShoppingBag className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] font-medium text-mb-cream/80 leading-none">
              {totalItems} {totalItems === 1 ? "item" : "items"} in cart
            </p>
            <p className="font-heading text-base font-bold text-mb-white mt-0.5">
              ₹{subtotalInr}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openCart}
            className="h-10 px-3 rounded-xl bg-mb-green text-mb-white text-xs font-heading font-semibold cursor-pointer"
          >
            View
          </button>
          <Link
            href="/checkout"
            className="h-10 px-3.5 rounded-xl bg-mb-leaf text-mb-forest text-xs font-heading font-bold inline-flex items-center gap-1"
          >
            Checkout
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
