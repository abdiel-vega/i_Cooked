'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { CUISINES, DIETS, MEAL_TYPES, getRandomRecipes, Recipe, getRecipeDetails, getRecipesDetails } from '@/lib/spoonacular'
import { Button } from '@/components/ui/button'
import { RecipeGrid } from '@/components/recipe-grid';
import { getSavedRecipes } from '@/lib/user-data';
import { RecipeDetailModal } from '@/components/recipe-detail-modal';
import Link from 'next/link'

const INITIAL_RECIPE_COUNT = 12;
const MORE_RECIPE_COUNT = 8;
// each recipe we look at for suggestions costs spoonacular quota
const RECIPES_FOR_SUGGESTIONS = 5;

interface Suggestions {
  cuisines: string[];
  diets: string[];
  mealTypes: string[];
}

// returns the most common values, skipping any the search page does not support
function mostCommon(values: string[], supported: string[], count: number): string[] {
  const counts = new Map<string, number>();
  values.forEach(value => {
    const match = supported.find(option => option.toLowerCase() === value.toLowerCase());
    if (match) counts.set(match, (counts.get(match) ?? 0) + 1);
  });
  return [...counts]
    .sort(([, a], [, b]) => b - a)
    .slice(0, count)
    .map(([value]) => value);
}

function suggestFrom(recipes: Recipe[]): Suggestions {
  return {
    cuisines: mostCommon(recipes.flatMap(recipe => recipe.cuisines ?? []), CUISINES, 2),
    diets: mostCommon(recipes.flatMap(recipe => recipe.diets ?? []), DIETS, 1),
    mealTypes: mostCommon(recipes.flatMap(recipe => recipe.dishTypes ?? []), MEAL_TYPES, 2),
  };
}

export default function HomePage() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true) // page content loading state
  const [error, setError] = useState<string | null>(null)
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalLoading, setModalLoading] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [initialLoadAnimationComplete, setInitialLoadAnimationComplete] = useState(false);

  const [suggestions, setSuggestions] = useState<Suggestions>({ cuisines: [], diets: [], mealTypes: [] });
  const hasSuggestions = Object.values(suggestions).some(values => values.length > 0);

  const fetchData = useCallback(async (isInitialLoad: boolean) => {
    if (isInitialLoad) {
      setLoading(true);
      setError(null);
      setInitialLoadAnimationComplete(false);
      setRecipes([]); // clear recipes for a fresh load
    } else {
      if (isFetchingMore || !hasMore) return;
      setIsFetchingMore(true);
    }

    const recipeCount = isInitialLoad ? INITIAL_RECIPE_COUNT : MORE_RECIPE_COUNT;
    let newRawRecipes: Recipe[] = [];

    try {
      // fetch random recipes for the main grid (no allergy filtering here, warnings are shown)
      newRawRecipes = await getRandomRecipes(recipeCount + 5); // fetch a bit more for de-duplication

      const seenIdsForRaw = new Set<number>();
      const deDupedNewRawRecipes = newRawRecipes.filter(r => {
        if (r.id == null) return false;
        if (seenIdsForRaw.has(r.id)) return false;
        seenIdsForRaw.add(r.id);
        return true;
      });

      const currentDisplayedRecipeIds = new Set(isInitialLoad ? [] : recipes.map(r => r.id!));
      const uniqueNewRecipes = deDupedNewRawRecipes
        .filter(r => r.id != null && !currentDisplayedRecipeIds.has(r.id!))
        .slice(0, recipeCount);

      if (isInitialLoad) {
        setRecipes(uniqueNewRecipes);
      } else {
        setRecipes(prev => [...prev, ...uniqueNewRecipes]);
      }
      
      // assume more random recipes are available unless api returns empty/fails.
      // ensure correct count after de-duplication.
      setHasMore(uniqueNewRecipes.length > 0 && uniqueNewRecipes.length === recipeCount); 

    } catch (err: unknown) { // Changed from any to unknown
      console.error("Failed to fetch recipes:", err);
      if (err instanceof Error) { // Type guard
        setError(err.message || 'Could not fetch recipes.');
      } else {
        setError('Could not fetch recipes.');
      }
      setHasMore(false);
    } finally {
      if (isInitialLoad) {
        setLoading(false);
        setTimeout(() => setInitialLoadAnimationComplete(true), 50);
      } else {
        setIsFetchingMore(false);
      }
    }
  }, [
    recipes, // keep recipes to check currentdisplayedrecipeids when loading more
    hasMore, 
    isFetchingMore
  ]);

  // effect for initial data load. the ref stops repeated requests, which would cost quota
  const initialFetchStarted = useRef(false);
  useEffect(() => {
    if (initialFetchStarted.current) return;
    initialFetchStarted.current = true;
    fetchData(true);

    const recentlySavedIds = getSavedRecipes().slice(0, RECIPES_FOR_SUGGESTIONS).map(recipe => recipe.id);
    getRecipesDetails(recentlySavedIds)
      .then(recentlySaved => setSuggestions(suggestFrom(recentlySaved)))
      .catch(error => console.error("Failed to load suggestions:", error));
  }, [fetchData]);

  // effect for infinite scrolling
  useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 500 && !isFetchingMore && hasMore && !loading) {
        fetchData(false); // load more recipes
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [fetchData, isFetchingMore, hasMore, loading]); // fetchdata is a dependency

  const handleRecipeClick = async (recipeId: number) => {
    setSelectedRecipe(null); 
    setModalLoading(true);
    setModalError(null);
    setIsModalOpen(true);
    try {
      const details = await getRecipeDetails(recipeId);
      if (details) {
        setSelectedRecipe(details);
      } else {
        setModalError('Could not fetch recipe details. The recipe might not exist or there was an API issue.');
      }
    } catch (err: unknown) { 
      console.error(`Failed to load recipe details for ${recipeId}:`, err);
      if (err instanceof Error) { // type guard
        setModalError(err.message || 'Could not fetch recipe details. Please try again later.');
      } else {
        setModalError('Could not fetch recipe details. Please try again later.');
      }
    } finally {
      setModalLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen text-center px-4">
        <p className="text-xl font-semibold text-foreground mb-4 sm:text-2xl">Loading delicious recipes...</p>
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen text-center px-4">
        <h2 className="text-xl font-semibold text-destructive mb-3 sm:text-2xl">Oops! Something went wrong.</h2>
        <p className="text-base text-foreground mb-6 max-w-md sm:text-md">{error}</p>
        <Button onClick={() => window.location.reload()}>Try Again</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4">
      {/* personalized suggestions section */}
      {hasSuggestions && (
        <div className="mb-8 p-4 border border-accent rounded-lg bg-muted no-print">
          <h2 className="text-xl font-semibold mb-3 text-accent">Browse Recipes For You</h2>
          <div className="flex flex-wrap gap-2">
            {suggestions.cuisines.map(cuisine => (
              <Button key={`cuisine-${cuisine}`} variant="outline" size="sm" asChild>
                <Link href={`/search/results?cuisine=${encodeURIComponent(cuisine)}`}>{cuisine}</Link>
              </Button>
            ))}
            {suggestions.diets.map(diet => (
              <Button key={`diet-${diet}`} variant="outline" size="sm" asChild>
                <Link href={`/search/results?diet=${encodeURIComponent(diet)}`}>{diet}</Link>
              </Button>
            ))}
            {suggestions.mealTypes.map(mealType => (
              <Button key={`mealType-${mealType}`} variant="outline" size="sm" asChild>
                <Link href={`/search/results?type=${encodeURIComponent(mealType)}`}>{mealType}</Link>
              </Button>
            ))}
          </div>
        </div>
      )}

      <h1 className="text-3xl font-extrabold mb-8 text-center text-foreground tracking-tight sm:text-4xl sm:mb-12">
        {/* main page title */}
        Prepare Your Next Meal
      </h1>
      
      {recipes.length === 0 && !loading && !isFetchingMore && (
        <div className="text-center text-muted-foreground py-10">
            <p className="text-lg mb-2 sm:text-xl">No recipes found at the moment.</p>
            <p className="text-sm sm:text-base">This might be due to an API key issue or network problem.</p>
        </div>
      )}

      <RecipeGrid
        recipes={recipes}
        onRecipeClick={handleRecipeClick}
        gridOverallLoading={loading && recipes.length === 0}
        animationType={!initialLoadAnimationComplete && !isFetchingMore ? 'initial' : 'subsequent'}
      />

      {isFetchingMore && (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-accent"></div>
          <p className="ml-3 text-foreground">Loading more recipes...</p>
        </div>
      )}

      {!hasMore && recipes.length > 0 && !isFetchingMore && (
         <p className="text-center text-muted-foreground py-8">You&apos;ve seen all available random recipes for now!</p>
      )}

      <RecipeDetailModal
        isOpen={isModalOpen}
        onOpenChange={setIsModalOpen}
        selectedRecipe={selectedRecipe}
        modalLoading={modalLoading}
        modalError={modalError}
      />

    </div>
  )
}