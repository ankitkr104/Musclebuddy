"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpDown,
  RotateCcw,
  Search,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { MealCard } from "@/components/menu/MealCard";
import { ProductDetailModal } from "@/components/menu/ProductDetailModal";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { MEALS, MENU_CATEGORIES } from "@/data/meals";
import type { Meal, MealCategory, MealSizeOption } from "@/types";

type SortOption = "featured" | "price-asc" | "price-desc";

export function MenuSection() {
  const [selectedCategory, setSelectedCategory] = useState<MealCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [activeSelection, setActiveSelection] = useState<{
    meal: Meal;
    size?: MealSizeOption;
  } | null>(null);

  const filteredMeals = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = MEALS.filter((meal) => {
      const matchesCategory =
        selectedCategory === "all" ||
        meal.categories.includes(selectedCategory);
      const matchesSearch =
        !query ||
        meal.name.toLowerCase().includes(query) ||
        meal.shortDescription.toLowerCase().includes(query) ||
        (meal.subtitle?.toLowerCase().includes(query) ?? false) ||
        meal.tags.some((tag) => tag.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.priceInr - b.priceInr);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.priceInr - a.priceInr);
    }
    return list;
  }, [selectedCategory, searchQuery, sortBy]);

  const resetFilters = () => {
    setSelectedCategory("all");
    setSearchQuery("");
    setSortBy("featured");
  };

  return (
    <section id="menu" className="bg-mb-cream py-16 border-b border-mb-border">
      <div className="mb-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <SectionHeading
            eyebrow="Official Menu"
            title="Fresh Bowls, Oats & Healthy Snacks"
            description="Select Half or Full portions where available, inspect estimated nutrition, and customize your order before adding to cart."
          />
          <p className="text-xs text-mb-muted bg-mb-white px-3.5 py-1.5 rounded-full border border-mb-border self-start md:self-auto">
            Showing {filteredMeals.length} of {MEALS.length} official items
          </p>
        </div>

        {/* Category Filter Pills */}
        <div
          role="tablist"
          aria-label="Menu Categories"
          className="mt-8 flex items-center gap-2.5 overflow-x-auto pb-2"
        >
          {MENU_CATEGORIES.map((category) => {
            const isActive = selectedCategory === category.id;
            return (
              <button
                key={category.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setSelectedCategory(category.id)}
                className={`inline-flex items-center gap-2 whitespace-nowrap px-4 py-2.5 rounded-full text-sm font-heading font-semibold transition-colors cursor-pointer border ${
                  isActive
                    ? "bg-mb-forest text-mb-white border-mb-forest shadow-[var(--mb-shadow-button)]"
                    : "bg-mb-white text-mb-charcoal border-mb-border hover:border-mb-forest hover:bg-mb-tint"
                }`}
              >
                <span>{category.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search & Price Sort */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-8 relative">
            <Search className="h-4 w-4 text-mb-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Choco Comfort Bowl, Chia Pudding, Oats, Sandwich..."
              aria-label="Search menu items"
              className="w-full h-11 pl-10 pr-9 rounded-xl bg-mb-white border border-mb-border text-sm text-mb-charcoal placeholder:text-mb-muted focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-mb-muted hover:text-mb-forest cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-4 relative">
            <ArrowUpDown className="h-4 w-4 text-mb-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort menu items by price"
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-mb-white border border-mb-border text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Responsive Product Grid */}
        {filteredMeals.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMeals.map((meal) => (
              <MealCard
                key={meal.id}
                meal={meal}
                onSelectMeal={(selectedMeal, size) =>
                  setActiveSelection({ meal: selectedMeal, size })
                }
              />
            ))}
          </div>
        ) : (
          <Card padding="lg" className="mt-8 text-center max-w-lg mx-auto">
            <div className="h-14 w-14 rounded-2xl bg-mb-tint text-mb-forest flex items-center justify-center mx-auto mb-4">
              <UtensilsCrossed className="h-7 w-7 text-mb-green" />
            </div>
            <h3 className="font-heading text-xl font-bold text-mb-forest">
              No Matching Meals Found
            </h3>
            <p className="mt-2 text-sm text-mb-muted leading-relaxed">
              Try clearing your search term or resetting the category filter to
              view all six official MuscleBuddy items.
            </p>
            <div className="mt-5">
              <Button variant="primary" size="md" onClick={resetFilters}>
                <RotateCcw className="h-4 w-4" />
                Reset Filters
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* Product Detail & Customization Modal */}
      {activeSelection && (
        <ProductDetailModal
          key={`${activeSelection.meal.id}-${activeSelection.size?.id ?? "default"}`}
          meal={activeSelection.meal}
          initialSize={activeSelection.size}
          onClose={() => setActiveSelection(null)}
        />
      )}
    </section>
  );
}
