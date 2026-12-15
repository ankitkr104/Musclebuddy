import { MEALS } from "@/data/meals";
import type { DietaryPreference, Meal, MealCategory } from "@/types";

export interface MealQueryParams {
  category?: MealCategory;
  dietary?: DietaryPreference | "all";
  search?: string;
  sortBy?: "featured" | "price-asc" | "price-desc";
}

/**
 * Backend-ready meal catalog service.
 * Currently backed by local catalog data; swap the implementation
 * to `fetch('/api/meals')` when connecting a live database.
 */
export async function getMeals(params: MealQueryParams = {}): Promise<Meal[]> {
  const {
    category = "all",
    dietary = "all",
    search = "",
    sortBy = "featured",
  } = params;
  const normalizedSearch = search.trim().toLowerCase();

  const filtered = MEALS.filter((meal) => {
    const matchesCategory =
      category === "all" || meal.categories.includes(category);
    const matchesDietary = dietary === "all" || meal.dietary === dietary;
    const matchesSearch =
      !normalizedSearch ||
      meal.name.toLowerCase().includes(normalizedSearch) ||
      meal.shortDescription.toLowerCase().includes(normalizedSearch) ||
      (meal.subtitle?.toLowerCase().includes(normalizedSearch) ?? false) ||
      meal.tags.some((tag) => tag.toLowerCase().includes(normalizedSearch));

    return matchesCategory && matchesDietary && matchesSearch;
  });

  if (sortBy === "price-asc") {
    return [...filtered].sort((a, b) => a.priceInr - b.priceInr);
  }
  if (sortBy === "price-desc") {
    return [...filtered].sort((a, b) => b.priceInr - a.priceInr);
  }
  return filtered;
}

export async function getMealBySlug(slug: string): Promise<Meal | undefined> {
  return MEALS.find((meal) => meal.slug === slug);
}
