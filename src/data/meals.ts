import type { CategoryConfig, Meal } from "@/types";

/**
 * Official MuscleBuddy Menu Categories.
 */
export const MENU_CATEGORIES: CategoryConfig[] = [
  { id: "all", label: "All Items", isAvailable: true },
  { id: "complete-meals", label: "Complete Meals", isAvailable: true },
  { id: "protein-rich", label: "Protein-Rich Options", isAvailable: true },
  { id: "healthy-snacks", label: "Healthy Snacks", isAvailable: true },
];

/**
 * Official MuscleBuddy 6-Product Catalog.
 * Nutritional ranges are preserved from the official menu and marked as estimates.
 * Customizations are configurable per product.
 */
export const MEALS: Meal[] = [
  {
    id: "mb-choco-comfort-bowl",
    slug: "choco-comfort-bowl",
    name: "Choco Comfort Bowl",
    subtitle: "Hormone & Energy Support with Cocoa",
    additionalDescription: "Dark Chocolate",
    shortDescription:
      "A nutrient-rich, anti-inflammatory bowl designed to support hormone balance, reduce cramps and boost energy during your period.",
    fullDescription:
      "A nutrient-rich, anti-inflammatory bowl designed to support hormone balance, reduce cramps and boost energy during your period.",
    servingSuggestion: "Serve with Yogurt & Dark Chocolate.",
    categories: ["complete-meals", "protein-rich"],
    dietary: "veg",
    priceInr: 109,
    sizes: [
      { id: "half", label: "Half", priceInr: 109 },
      { id: "full", label: "Full", priceInr: 149 },
    ],
    imageUrl: "/images/choco-comfort-bowl.jpg",
    badge: "bestseller",
    nutrition: {
      protein: "23–26 g",
      energy: "300–350 kcal",
      carbs: "35–45 g",
      energyLabel: "Calories",
      isEstimate: true,
    },
    customizations: [
      {
        id: "toppings",
        title: "Additional Toppings",
        type: "multiple",
        options: [
          { id: "extra-dark-choco", label: "Extra Dark Chocolate", priceDeltaInr: 20 },
          { id: "extra-yogurt", label: "Extra Yogurt Drizzle", priceDeltaInr: 15 },
        ],
      },
      {
        id: "extra-protein",
        title: "Extra Protein",
        type: "multiple",
        options: [
          { id: "whey-boost", label: "Chocolate Whey Boost", priceDeltaInr: 45 },
        ],
      },
    ],
    tags: ["Dark Chocolate", "Cocoa", "Hormone & Energy Support"],
  },
  {
    id: "mb-triple-power-banana-sandwich",
    slug: "triple-power-banana-sandwich",
    name: "Triple-Power Banana Sandwich",
    shortDescription:
      "Three slices of brown bread layered with creamy peanut butter, fresh banana, crunchy dry fruits, seeds and a drizzle of honey, served with chocolate syrup.",
    fullDescription:
      "Three slices of brown bread layered with creamy peanut butter, fresh banana, crunchy dry fruits, seeds and a drizzle of honey, served with chocolate syrup.",
    categories: ["complete-meals", "protein-rich"],
    dietary: "veg",
    priceInr: 99,
    imageUrl: "/images/triple-power-banana-sandwich.jpg",
    badge: "bestseller",
    nutrition: {
      protein: "18–20 g",
      energy: "500–600 kcal",
      carbs: "65–80 g",
      energyLabel: "Energy",
      isEstimate: true,
    },
    customizations: [
      {
        id: "preferences",
        title: "Ingredient Preferences",
        type: "multiple",
        options: [
          { id: "no-choco-syrup", label: "Without Chocolate Syrup", priceDeltaInr: 0 },
          { id: "no-honey", label: "Without Honey", priceDeltaInr: 0 },
        ],
      },
      {
        id: "extra-protein",
        title: "Extra Protein",
        type: "multiple",
        options: [
          { id: "extra-pb", label: "Extra Peanut Butter Layer", priceDeltaInr: 20 },
        ],
      },
    ],
    tags: ["Peanut Butter", "Banana", "Brown Bread", "Dry Fruits"],
  },
  {
    id: "mb-chia-pudding",
    slug: "chia-pudding",
    name: "Chia Pudding",
    subtitle: "Superfood Power",
    additionalFeature: "High Fiber Rich",
    shortDescription:
      "Creamy overnight-soaked chia seeds with milk, fresh fruits, crunchy dry fruits and a drizzle of honey.",
    fullDescription:
      "Creamy overnight-soaked chia seeds with milk, fresh fruits, crunchy dry fruits and a drizzle of honey.",
    categories: ["complete-meals", "protein-rich", "healthy-snacks"],
    dietary: "veg",
    priceInr: 99,
    sizes: [
      { id: "half", label: "Half", priceInr: 99 },
      { id: "full", label: "Full", priceInr: 149 },
    ],
    imageUrl: "/images/chia-pudding.jpg",
    badge: "new",
    nutrition: {
      protein: "17–19 g",
      energy: "450–500 kcal",
      carbs: "50–55 g",
      energyLabel: "Energy",
      isEstimate: true,
    },
    customizations: [
      {
        id: "toppings",
        title: "Additional Toppings",
        type: "multiple",
        options: [
          { id: "extra-dry-fruits", label: "Extra Dry Fruits", priceDeltaInr: 25 },
        ],
      },
      {
        id: "preferences",
        title: "Ingredient Preferences",
        type: "multiple",
        options: [
          { id: "light-honey", label: "Light Honey Drizzle", priceDeltaInr: 0 },
        ],
      },
    ],
    tags: ["Superfood Power", "High Fiber Rich", "Chia Seeds"],
  },
  {
    id: "mb-overnight-oats",
    slug: "overnight-oats",
    name: "Overnight Oats",
    subtitle: "Loaded with Dry Fruits",
    shortDescription:
      "Creamy oats soaked in full-cream milk, topped with banana, apple, pomegranate, mixed dry fruits, seeds and a drizzle of honey.",
    fullDescription:
      "Creamy oats soaked in full-cream milk, topped with banana, apple, pomegranate, mixed dry fruits, seeds and a drizzle of honey.",
    categories: ["complete-meals", "protein-rich"],
    dietary: "veg",
    priceInr: 99,
    sizes: [
      { id: "half", label: "Half", priceInr: 99 },
      { id: "full", label: "Full", priceInr: 139 },
    ],
    imageUrl: "/images/overnight-oats.jpg",
    badge: "bestseller",
    nutrition: {
      protein: "22–25 g",
      energy: "450–550 kcal",
      carbs: "55–75 g",
      energyLabel: "Energy",
      isEstimate: true,
    },
    customizations: [
      {
        id: "toppings",
        title: "Additional Toppings",
        type: "multiple",
        options: [
          { id: "extra-seeds", label: "Extra Seeds & Dry Fruits", priceDeltaInr: 25 },
        ],
      },
      {
        id: "preferences",
        title: "Ingredient Preferences",
        type: "multiple",
        options: [
          { id: "no-honey", label: "Skip Honey", priceDeltaInr: 0 },
        ],
      },
    ],
    tags: ["Overnight Oats", "Dry Fruits", "Fresh Fruits"],
  },
  {
    id: "mb-high-protein-chocolate-oats",
    slug: "high-protein-chocolate-oats",
    name: "High Protein Chocolate Oats",
    shortDescription:
      "Chocolate protein oats blended with fresh milk, topped with banana, apple, pomegranate and crunchy dry fruits for a delicious, nutritious boost.",
    fullDescription:
      "Chocolate protein oats blended with fresh milk, topped with banana, apple, pomegranate and crunchy dry fruits for a delicious, nutritious boost.",
    categories: ["complete-meals", "protein-rich"],
    dietary: "veg",
    priceInr: 109,
    sizes: [
      { id: "half", label: "Half", priceInr: 109 },
      { id: "full", label: "Full", priceInr: 159 },
    ],
    imageUrl: "/images/high-protein-chocolate-oats.jpg",
    nutrition: {
      protein: "17–19 g",
      energy: "450–500 kcal",
      carbs: "50–55 g",
      energyLabel: "Energy",
      isEstimate: true,
    },
    customizations: [
      {
        id: "extra-protein",
        title: "Extra Protein",
        type: "multiple",
        options: [
          { id: "extra-protein-scoop", label: "Extra Chocolate Protein Boost", priceDeltaInr: 45 },
        ],
      },
      {
        id: "toppings",
        title: "Additional Toppings",
        type: "multiple",
        options: [
          { id: "extra-dry-fruits", label: "Extra Crunchy Dry Fruits", priceDeltaInr: 25 },
        ],
      },
    ],
    tags: ["Chocolate", "Protein Oats", "Pomegranate"],
  },
  {
    id: "mb-crunchy-choco-rice-cake",
    slug: "crunchy-choco-rice-cake",
    name: "Crunchy Choco Rice Cake",
    shortDescription:
      "Rice cake loaded with peanut butter, fresh banana, crunchy dry fruits, a touch of honey and chocolate syrup.",
    fullDescription:
      "Rice cake loaded with peanut butter, fresh banana, crunchy dry fruits, a touch of honey and chocolate syrup.",
    categories: ["healthy-snacks"],
    dietary: "veg",
    priceInr: 59,
    imageUrl: "/images/crunchy-choco-rice-cake.jpg",
    nutrition: {
      protein: "7–8 g",
      energy: "230–280 kcal",
      carbs: "28–35 g",
      energyLabel: "Energy",
      isEstimate: true,
    },
    customizations: [
      {
        id: "preferences",
        title: "Ingredient Preferences",
        type: "multiple",
        options: [
          { id: "no-choco-syrup", label: "Without Chocolate Syrup", priceDeltaInr: 0 },
        ],
      },
    ],
    tags: ["Rice Cake", "Peanut Butter", "Quick Snack"],
  },
];
