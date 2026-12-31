"use client";

import { toast } from "sonner";
import { Allergen, COMMON_ALLERGENS } from "@/lib/allergens";
import { createLocalStore } from "@/lib/local-store";
import { Recipe } from "@/lib/spoonacular";

// spoonacular's terms only let us keep a recipe's id, title and image.
// everything else about a recipe has to be fetched again when it is needed.
export interface SavedRecipe {
  id: number;
  title: string;
  image: string;
  onShoppingList: boolean;
}

function parseSavedRecipes(stored: unknown): SavedRecipe[] {
  if (!Array.isArray(stored)) return [];
  return stored
    .filter((r) => Number.isInteger(r?.id) && typeof r.title === "string")
    .map((r) => ({
      id: r.id,
      title: r.title,
      image: typeof r.image === "string" ? r.image : "",
      onShoppingList: r.onShoppingList === true,
    }));
}

function parseAllergies(stored: unknown): Allergen[] {
  if (!Array.isArray(stored)) return [];
  return COMMON_ALLERGENS.filter((allergen) => stored.includes(allergen));
}

const savedRecipes = createLocalStore<SavedRecipe[]>(
  "i_cooked.savedRecipes",
  [],
  parseSavedRecipes
);
const allergies = createLocalStore<Allergen[]>(
  "i_cooked.allergies",
  [],
  parseAllergies
);

// both return the newest recipe first
export const useSavedRecipes = savedRecipes.useValue;
export const getSavedRecipes = savedRecipes.get;
export const useAllergies = allergies.useValue;

// runs a write and tells the visitor if the browser refused it
function store(write: () => void): boolean {
  try {
    write();
    return true;
  } catch (error) {
    console.error("Could not write to localStorage:", error);
    toast.error("Your browser did not allow this to be saved.");
    return false;
  }
}

export function toggleSavedRecipe({
  id,
  title,
  image,
}: Pick<Recipe, "id" | "title" | "image">): void {
  const current = savedRecipes.get();
  const isSaved = current.some((recipe) => recipe.id === id);
  const next = isSaved
    ? current.filter((recipe) => recipe.id !== id)
    : [{ id, title, image, onShoppingList: false }, ...current];
  if (store(() => savedRecipes.set(next))) {
    toast.success(`"${title}" ${isSaved ? "unsaved" : "saved"}!`);
  }
}

export function toggleOnShoppingList(id: number): void {
  store(() =>
    savedRecipes.set(
      savedRecipes
        .get()
        .map((recipe) =>
          recipe.id === id
            ? { ...recipe, onShoppingList: !recipe.onShoppingList }
            : recipe
        )
    )
  );
}

export function clearShoppingListSelection(): void {
  store(() =>
    savedRecipes.set(
      savedRecipes.get().map((recipe) => ({ ...recipe, onShoppingList: false }))
    )
  );
}

export function setAllergy(allergen: Allergen, isAllergic: boolean): void {
  const others = allergies.get().filter((a) => a !== allergen);
  if (
    store(() => allergies.set(isAllergic ? [...others, allergen] : others))
  ) {
    toast.success("Allergy preferences updated!");
  }
}
