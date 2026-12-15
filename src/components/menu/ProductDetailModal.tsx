"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  Check,
  Dumbbell,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/context/CartContext";
import type { Meal, MealSizeOption, SelectedCustomization } from "@/types";

interface ProductDetailModalProps {
  meal: Meal | null;
  initialSize?: MealSizeOption;
  onClose: () => void;
}

function getInitialSelections(meal: Meal): Record<string, string[]> {
  const initial: Record<string, string[]> = {};
  for (const group of meal.customizations ?? []) {
    if (group.type === "single") {
      const defaultOpt =
        group.options.find((opt) => opt.isDefault) ?? group.options[0];
      if (defaultOpt) {
        initial[group.id] = [defaultOpt.id];
      }
    } else {
      const defaults = group.options
        .filter((opt) => opt.isDefault)
        .map((opt) => opt.id);
      initial[group.id] = defaults;
    }
  }
  return initial;
}

export function ProductDetailModal({
  meal,
  initialSize,
  onClose,
}: ProductDetailModalProps) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedSizeId, setSelectedSizeId] = useState<string | undefined>(
    () => initialSize?.id ?? meal?.sizes?.[0]?.id
  );
  const [selections, setSelections] = useState<Record<string, string[]>>(() =>
    meal ? getInitialSelections(meal) : {}
  );

  useEffect(() => {
    if (!meal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [meal, onClose]);

  const selectedCustomizations = useMemo<SelectedCustomization[]>(() => {
    if (!meal?.customizations) return [];
    const list: SelectedCustomization[] = [];
    for (const group of meal.customizations) {
      const chosenIds = selections[group.id] ?? [];
      for (const opt of group.options) {
        if (chosenIds.includes(opt.id)) {
          list.push({
            groupId: group.id,
            groupTitle: group.title,
            optionId: opt.id,
            label: opt.label,
            priceDeltaInr: opt.priceDeltaInr,
          });
        }
      }
    }
    return list;
  }, [meal, selections]);

  if (!meal) return null;

  const isVeg = meal.dietary === "veg";
  const activeSize =
    meal.sizes?.find((s) => s.id === selectedSizeId) ?? meal.sizes?.[0];
  const basePriceInr = activeSize ? activeSize.priceInr : meal.priceInr;
  const customizationDelta = selectedCustomizations.reduce(
    (sum, opt) => sum + opt.priceDeltaInr,
    0
  );
  const unitPriceInr = basePriceInr + customizationDelta;
  const totalPriceInr = unitPriceInr * quantity;

  const toggleOption = (
    groupId: string,
    optionId: string,
    type: "single" | "multiple"
  ) => {
    setSelections((prev) => {
      if (type === "single") {
        return { ...prev, [groupId]: [optionId] };
      }
      const current = prev[groupId] ?? [];
      const exists = current.includes(optionId);
      return {
        ...prev,
        [groupId]: exists
          ? current.filter((id) => id !== optionId)
          : [...current, optionId],
      };
    });
  };

  const handleAddToCart = () => {
    addItem(meal, quantity, selectedCustomizations, activeSize);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-mb-charcoal/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[92vh] bg-mb-white rounded-t-3xl sm:rounded-3xl border border-mb-border shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 h-9 w-9 rounded-full bg-mb-white/95 border border-mb-border text-mb-forest hover:bg-mb-tint flex items-center justify-center shadow-sm cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1">
          <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full bg-mb-cream border-b border-mb-border">
            <Image
              src={meal.imageUrl}
              alt={meal.name}
              fill
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
            <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
              {meal.badge && (
                <Badge variant={meal.badge === "bestseller" ? "forest" : "leaf"}>
                  {meal.badge === "bestseller" ? "Bestseller" : "New"}
                </Badge>
              )}
              {meal.additionalFeature && (
                <Badge variant="leaf">{meal.additionalFeature}</Badge>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-mb-white/95 px-2.5 py-1 text-xs font-semibold text-mb-charcoal border border-mb-border">
                <span
                  className={`h-3.5 w-3.5 rounded-[3px] border-[1.5px] flex items-center justify-center ${
                    isVeg ? "border-emerald-700" : "border-red-700"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isVeg ? "bg-emerald-700" : "bg-red-700"
                    }`}
                  />
                </span>
                {isVeg ? "Vegetarian" : "Non-Vegetarian"}
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-7 space-y-6">
            <div>
              {meal.subtitle && (
                <p className="text-xs font-semibold uppercase tracking-wider text-mb-green mb-1">
                  {meal.subtitle}
                  {meal.additionalDescription
                    ? ` · ${meal.additionalDescription}`
                    : ""}
                </p>
              )}

              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2
                  id="product-modal-title"
                  className="font-heading text-2xl sm:text-3xl font-bold text-mb-forest"
                >
                  {meal.name}
                </h2>
                <span className="mb-price text-2xl">₹{unitPriceInr}</span>
              </div>

              <p className="mt-3 text-sm sm:text-base text-mb-muted leading-relaxed">
                {meal.fullDescription}
              </p>

              {meal.servingSuggestion && (
                <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-mb-forest bg-mb-tint px-3 py-1.5 rounded-full border border-mb-leaf/35">
                  <Sparkles className="h-3.5 w-3.5 text-mb-green" />
                  {meal.servingSuggestion}
                </p>
              )}
            </div>

            {/* Official Nutritional Information (Marked as Estimate) */}
            <div className="rounded-2xl bg-mb-cream p-4 border border-mb-border space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-wider text-mb-forest">
                  <Dumbbell className="h-4 w-4 text-mb-green" />
                  <span>Nutritional Information</span>
                </div>
                <span className="text-[11px] font-medium text-mb-muted">
                  Estimated per serving
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-mb-white p-3 border border-mb-border text-center">
                  <p className="text-[11px] text-mb-muted uppercase font-semibold">
                    Protein
                  </p>
                  <p className="font-heading text-base font-bold text-mb-forest mt-0.5">
                    {meal.nutrition.protein}
                  </p>
                </div>
                <div className="rounded-xl bg-mb-white p-3 border border-mb-border text-center">
                  <p className="text-[11px] text-mb-muted uppercase font-semibold">
                    {meal.nutrition.energyLabel}
                  </p>
                  <p className="font-heading text-base font-bold text-mb-charcoal mt-0.5">
                    {meal.nutrition.energy}
                  </p>
                </div>
                <div className="rounded-xl bg-mb-white p-3 border border-mb-border text-center">
                  <p className="text-[11px] text-mb-muted uppercase font-semibold">
                    Carbs
                  </p>
                  <p className="font-heading text-base font-bold text-mb-charcoal mt-0.5">
                    {meal.nutrition.carbs}
                  </p>
                </div>
              </div>
            </div>

            {/* Half / Full Size Selector (Only when product has sizes) */}
            {meal.sizes && meal.sizes.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-mb-border">
                <p className="font-heading text-sm font-bold text-mb-forest">
                  Choose Size
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {meal.sizes.map((size) => {
                    const isSelected = activeSize?.id === size.id;
                    return (
                      <button
                        key={size.id}
                        type="button"
                        onClick={() => setSelectedSizeId(size.id)}
                        aria-pressed={isSelected}
                        className={`p-3.5 rounded-xl border flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-mb-tint border-mb-forest text-mb-forest"
                            : "bg-mb-white border-mb-border text-mb-charcoal hover:bg-mb-cream/60"
                        }`}
                      >
                        <span className="font-heading text-sm font-bold">
                          {size.label}
                        </span>
                        <span className="font-heading text-sm font-bold">
                          ₹{size.priceInr}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Configurable Per-Product Customizations */}
            {meal.customizations && meal.customizations.length > 0 && (
              <div className="space-y-5 pt-2 border-t border-mb-border">
                <h3 className="font-heading text-base font-bold text-mb-forest">
                  Customize Your Order
                </h3>

                {meal.customizations.map((group) => {
                  const chosen = selections[group.id] ?? [];
                  return (
                    <div key={group.id} className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <p className="font-heading text-sm font-semibold text-mb-charcoal">
                          {group.title}
                        </p>
                        <span className="text-xs text-mb-muted">
                          {group.type === "single"
                            ? "Select 1"
                            : "Optional · Select any"}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {group.options.map((opt) => {
                          const isSelected = chosen.includes(opt.id);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                toggleOption(group.id, opt.id, group.type)
                              }
                              aria-pressed={isSelected}
                              className={`flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-mb-tint border-mb-forest text-mb-forest"
                                  : "bg-mb-white border-mb-border text-mb-charcoal hover:bg-mb-cream/60"
                              }`}
                            >
                              <span className="flex items-center gap-2.5 text-sm font-medium">
                                <span
                                  className={`h-4 w-4 flex items-center justify-center border shrink-0 ${
                                    group.type === "single"
                                      ? "rounded-full"
                                      : "rounded"
                                  } ${
                                    isSelected
                                      ? "bg-mb-forest border-mb-forest text-mb-white"
                                      : "border-mb-muted/50 bg-mb-white"
                                  }`}
                                >
                                  {isSelected && <Check className="h-3 w-3" />}
                                </span>
                                <span>{opt.label}</span>
                              </span>

                              <span className="text-xs font-heading font-semibold text-mb-forest shrink-0">
                                {opt.priceDeltaInr > 0
                                  ? `+₹${opt.priceDeltaInr}`
                                  : "Included"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Modal Footer */}
        <div className="border-t border-mb-border bg-mb-white px-5 sm:px-7 py-4 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 rounded-xl bg-mb-cream border border-mb-border p-1">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-mb-white text-mb-forest hover:bg-mb-tint transition-colors cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-8 text-center font-heading text-base font-bold text-mb-forest">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="Increase quantity"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-mb-white text-mb-forest hover:bg-mb-tint transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <Button
            variant="primary"
            size="lg"
            onClick={handleAddToCart}
            className="flex-1 sm:flex-initial sm:min-w-[230px]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Add to Cart · ₹{totalPriceInr}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
