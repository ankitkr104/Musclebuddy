"use client";

import { useState } from "react";
import Image from "next/image";
import { Eye, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useCart } from "@/context/CartContext";
import type { Meal, MealSizeOption } from "@/types";

interface MealCardProps {
  meal: Meal;
  onSelectMeal: (meal: Meal, initialSize?: MealSizeOption) => void;
}

export function MealCard({ meal, onSelectMeal }: MealCardProps) {
  const { addItem, getItemQuantity, isHydrated } = useCart();
  const [selectedSizeId, setSelectedSizeId] = useState<string | undefined>(
    meal.sizes?.[0]?.id
  );

  const quantity = isHydrated ? getItemQuantity(meal.id) : 0;
  const isVeg = meal.dietary === "veg";
  const activeSize =
    meal.sizes?.find((s) => s.id === selectedSizeId) ?? meal.sizes?.[0];
  const displayPrice = activeSize ? activeSize.priceInr : meal.priceInr;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addItem(meal, 1, undefined, activeSize);
  };

  return (
    <Card
      interactive
      padding="none"
      className="flex flex-col justify-between h-full overflow-hidden group"
    >
      <div>
        {/* Product Image */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelectMeal(meal, activeSize)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelectMeal(meal, activeSize);
            }
          }}
          className="relative aspect-[4/3] w-full bg-mb-cream overflow-hidden border-b border-mb-border cursor-pointer focus:outline-none"
        >
          <Image
            src={meal.imageUrl}
            alt={meal.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />

          {/* Bestseller / New / Feature Badge */}
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {meal.badge && (
              <Badge
                variant={meal.badge === "bestseller" ? "forest" : "leaf"}
                className="shadow-sm"
              >
                {meal.badge === "bestseller" ? "Bestseller" : "New"}
              </Badge>
            )}
            {meal.additionalFeature && (
              <Badge variant="leaf" className="shadow-sm">
                {meal.additionalFeature}
              </Badge>
            )}
          </div>

          {/* Veg / Non-Veg Indicator */}
          <div
            title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
            aria-label={isVeg ? "Vegetarian" : "Non-Vegetarian"}
            className="absolute top-3 right-3 h-7 w-7 rounded-lg bg-mb-white/95 backdrop-blur-xs border border-mb-border flex items-center justify-center shadow-xs"
          >
            <span
              className={`h-4 w-4 rounded-[3px] border-[1.5px] flex items-center justify-center ${
                isVeg ? "border-emerald-700" : "border-red-700"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isVeg ? "bg-emerald-700" : "bg-red-700"
                }`}
              />
            </span>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-5 pb-4">
          {meal.subtitle && (
            <p className="text-[11px] font-semibold uppercase tracking-wider text-mb-green mb-1">
              {meal.subtitle}
            </p>
          )}

          <div className="flex items-start justify-between gap-2">
            <h3
              onClick={() => onSelectMeal(meal, activeSize)}
              className="font-heading text-lg font-bold text-mb-forest leading-snug group-hover:text-mb-green transition-colors cursor-pointer"
            >
              {meal.name}
            </h3>
            <span className="mb-price text-xl shrink-0">₹{displayPrice}</span>
          </div>

          <p className="mt-1.5 text-sm text-mb-muted leading-relaxed line-clamp-2">
            {meal.shortDescription}
          </p>

          {/* Half / Full Size Selector (Only for Half/Full products) */}
          {meal.sizes && meal.sizes.length > 0 && (
            <div className="mt-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-mb-muted mb-1.5">
                Select Size
              </p>
              <div className="grid grid-cols-2 gap-2">
                {meal.sizes.map((size) => {
                  const isSelected = activeSize?.id === size.id;
                  return (
                    <button
                      key={size.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSizeId(size.id);
                      }}
                      aria-pressed={isSelected}
                      className={`h-9 px-3 rounded-xl border text-xs font-heading font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-mb-tint border-mb-forest text-mb-forest"
                          : "bg-mb-white border-mb-border text-mb-charcoal hover:bg-mb-cream/70"
                      }`}
                    >
                      <span>{size.label}</span>
                      <span>₹{size.priceInr}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Nutritional Estimates Strip */}
          <div className="mt-4 rounded-xl bg-mb-cream/85 border border-mb-border p-2.5">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-[10px] font-semibold uppercase text-mb-muted">
                  Protein
                </p>
                <p className="font-heading text-xs font-bold text-mb-forest">
                  {meal.nutrition.protein}
                </p>
              </div>
              <div className="border-x border-mb-border px-1">
                <p className="text-[10px] font-semibold uppercase text-mb-muted">
                  {meal.nutrition.energyLabel}
                </p>
                <p className="font-heading text-xs font-semibold text-mb-charcoal">
                  {meal.nutrition.energy}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-mb-muted">
                  Carbs
                </p>
                <p className="font-heading text-xs font-semibold text-mb-charcoal">
                  {meal.nutrition.carbs}
                </p>
              </div>
            </div>
            <p className="mt-1.5 text-[10px] text-mb-muted text-center">
              *Estimated values per serving
            </p>
          </div>
        </div>
      </div>

      {/* Actions Footer: View Details & Add to Cart */}
      <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-3 border-t border-mb-border flex items-center gap-2 sm:gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onSelectMeal(meal, activeSize)}
          className="flex-1 whitespace-nowrap px-2.5 sm:px-4"
        >
          <Eye className="h-3.5 w-3.5 shrink-0" />
          <span>Details</span>
        </Button>

        <Button
          variant="primary"
          size="sm"
          onClick={handleAddToCart}
          className="flex-1 whitespace-nowrap px-2.5 sm:px-4"
          aria-label={`Add ${meal.name} to cart`}
        >
          <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
          <span>{quantity > 0 ? `Add (${quantity})` : "Add to Cart"}</span>
        </Button>
      </div>
    </Card>
  );
}
