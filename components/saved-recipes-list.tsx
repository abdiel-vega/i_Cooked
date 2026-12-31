'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { 
  Recipe as SpoonacularRecipe, 
  getRecipeDetails 
} from '@/lib/spoonacular'; 
import { DETECTABLE_ALLERGENS, getAllergenWarnings } from '@/lib/allergens';
import { useRecipeDetails } from '@/lib/use-recipe-details';
import { toggleOnShoppingList, toggleSavedRecipe, useAllergies, useSavedRecipes } from '@/lib/user-data';
import { AlertTriangle, ImageIcon, ShoppingCart } from 'lucide-react';
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RecipeDetailModal } from '@/components/recipe-detail-modal';
import Image from 'next/image';

export default function SavedRecipesList() {
  const savedRecipes = useSavedRecipes();
  const allergies = useAllergies();

  // details cost spoonacular quota, so only fetch them if a warning could come out of it
  const canWarn = allergies.some(allergen => DETECTABLE_ALLERGENS.includes(allergen));
  const { details, failed: allergenCheckFailed } = useRecipeDetails(
    canWarn ? savedRecipes.map(recipe => recipe.id) : []
  );

  // state for recipe details modal
  const [selectedRecipeDetail, setSelectedRecipeDetail] = useState<SpoonacularRecipe | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const handleRecipeCardClick = async (recipeId: number) => {
    if (isModalOpen) return; // prevent opening if already open / loading

    setSelectedRecipeDetail(null);
    setModalLoading(true);
    setModalError(null);
    setIsModalOpen(true);
    try {
      const details = await getRecipeDetails(recipeId); // fetch fresh details
      if (details) {
        setSelectedRecipeDetail(details);
      } else {
        setModalError('Could not fetch recipe details. The recipe might not exist or there was an API issue.');
      }
    } catch (err: unknown) {
      console.error(`Failed to load recipe details for ${recipeId}:`, err);
      if (err instanceof Error) {
        setModalError(err.message || 'Could not fetch recipe details. Please try again later.');
      } else {
        setModalError('Could not fetch recipe details. Please try again later.');
      }
    } finally {
      setModalLoading(false);
    }
  };

  if (savedRecipes.length === 0) {
    return (
        <div className="text-center py-10">
            <p className="text-foreground">You haven&apos;t saved any recipes yet.</p>
            <Link href="/" className="text-accent hover:underline mt-2 inline-block">
                Discover recipes
            </Link>
        </div>
    );
  }

  return (
    <div className="space-y-8">
      <h2 className="text-3xl font-semibold text-foreground mb-6">Your Saved Recipes</h2>
      {allergenCheckFailed && (
        <p className="text-sm text-destructive">Could not check these recipes for your allergens. Open a recipe to see its ingredients.</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10"> {/* updated gap to match recipegrid */}
        {savedRecipes.map(recipe => {
          const recipeDetails = details.get(recipe.id);
          const allergenWarningsOnCard = recipeDetails ? getAllergenWarnings(recipeDetails, allergies) : [];
          return (
          <div // recipe card container
            key={recipe.id} 
            className="bg-muted rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 ease-in-out transform hover:-translate-y-1 flex flex-col group recipe-card-fade-in"
          >
            <div onClick={() => handleRecipeCardClick(recipe.id)} className="cursor-pointer">
              <div className="relative h-56 w-full overflow-hidden"> {/* image container, matches recipegrid */}
                {recipe.image ? (
                  <Image 
                    src={recipe.image} 
                    alt={recipe.title} 
                    layout="fill"
                    objectFit="cover"
                    className="transition-transform duration-500 group-hover:scale-110" 
                  />
                ) : (
                  <div className="w-full h-full bg-muted flex flex-col items-center justify-center text-muted-foreground p-3 transition-transform duration-500 group-hover:scale-110"> {/* placeholder for missing image, matches recipegrid */}
                    <ImageIcon size={40} className="mb-2" />
                    <p className="text-sm text-center font-semibold">{recipe.title}</p>
                  </div>
                )}
              </div>
              <div className="p-5 flex-grow"> {/* content area, matches recipegrid */}
                <h3 
                  className="font-semibold text-lg mb-2 text-foreground truncate group-hover:text-accent transition-colors" /* recipe title, matches recipegrid */
                  title={recipe.title}
                >
                  {recipe.title}
                </h3>

                {allergenWarningsOnCard.length > 0 && (
                  <div className="mb-2 text-xs text-destructive bg-destructive-foreground p-1.5 rounded-md border border-destructive flex items-center">
                    <AlertTriangle size={14} className="mr-1.5 flex-shrink-0" />
                    <span className="font-medium">Allergy Alert:</span>&nbsp;
                    <span className="truncate">{allergenWarningsOnCard.join(', ')}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="mt-auto pt-3 p-5 border-t border-background"> {/* footer, matches recipegrid button container + padding */}
              <div className="flex items-center space-x-2 w-full p-2 rounded-md hover:bg-background transition-colors mb-2"> {/* spacing for shopping list checkbox */}
                <Checkbox
                  id={`shopping-list-${recipe.id}`}
                  checked={recipe.onShoppingList}
                  onCheckedChange={() => toggleOnShoppingList(recipe.id)}
                  aria-label={`Select ${recipe.title} for shopping list`}
                />
                <Label htmlFor={`shopping-list-${recipe.id}`} className="text-sm font-medium text-foreground cursor-pointer flex-grow">
                  Add to Shopping List
                </Label>
                <ShoppingCart size={16} className="text-foreground" />
              </div>
              <Button 
                variant="destructive" 
                size="sm" /* small button size for consistency */
                className="w-full"
                onClick={(e) => {
                    e.stopPropagation(); 
                    toggleSavedRecipe(recipe);
                }}
              >
                Unsave
              </Button>
            </div>
          </div>
        )})}
      </div>

      <RecipeDetailModal
        isOpen={isModalOpen}
        onOpenChange={setIsModalOpen}
        selectedRecipe={selectedRecipeDetail}
        modalLoading={modalLoading}
        modalError={modalError}
      />
    </div>
  );
}
