import { Recipe } from "@/lib/spoonacular";

export const COMMON_ALLERGENS = [
  "Dairy",
  "Egg",
  "Gluten",
  "Peanut",
  "Tree Nut",
  "Soy",
  "Shellfish",
  "Fish",
  "Wheat",
] as const;

export type Allergen = (typeof COMMON_ALLERGENS)[number];

// recipes only say whether they are dairy free and gluten free,
// so these are the only allergens we can warn about.
export const DETECTABLE_ALLERGENS: readonly Allergen[] = [
  "Dairy",
  "Gluten",
  "Wheat",
];

// returns the visitor's allergens that the recipe may contain
export function getAllergenWarnings(
  recipe: Recipe,
  allergies: Allergen[]
): Allergen[] {
  return allergies.filter((allergen) => {
    switch (allergen) {
      case "Dairy":
        return recipe.dairyFree === false;
      case "Gluten":
      case "Wheat": // not gluten free may mean wheat. this is an assumption.
        return recipe.glutenFree === false;
      default:
        return false;
    }
  });
}
