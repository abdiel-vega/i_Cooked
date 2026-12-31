"use client";

import { Button } from '@/components/ui/button';
import SavedRecipesList from '@/components/saved-recipes-list';
import { useState } from 'react';
import { COMMON_ALLERGENS } from '@/lib/allergens';
import { useIsHydrated } from '@/lib/local-store';
import { clearShoppingListSelection, setAllergy, useAllergies, useSavedRecipes } from '@/lib/user-data';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from 'sonner';
import { getRecipesDetails } from '@/lib/spoonacular';
import { ClipboardCopy, Printer, RefreshCw, Trash2 } from 'lucide-react';

export interface ShoppingListItem {
  id: string; // unique key: nameclean_unit
  displayName: string; // user name
  nameClean: string; // the version of the name used for aggregation
  totalAmount: number; // sum of numeric amounts. if all indeterminate, this will be 0.
  unit: string; // the unit for display. empty if not specified.
  recipeSources: Array<{ recipeTitle: string; originalEntry: string }>;
  hasIndeterminateAmount: boolean; // true if any source for this item had an indeterminate amount
}

// helper function to capitalize each word
function capitalizeEachWord(str: string): string {
  if (!str) return "";
  return str.toLowerCase().replace(/\b\w/g, char => char.toUpperCase());
}

// helper function to render shopping list item amount and unit
function renderShoppingListItemAmountUnit(item: ShoppingListItem): string {
  const { totalAmount, unit, hasIndeterminateAmount } = item;
  let displayString = "";

  if (totalAmount > 0) {
    // use tolocalestring for potentially better formatting of numbers, e.g., 0.5 vs .5
    displayString = totalAmount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    if (unit) {
      displayString += ` ${unit}`;
    }
  }

  if (hasIndeterminateAmount) {
    if (displayString) {
      // if there's a numeric part, append something to indicate more or unspecified amounts
      displayString += " (+ some)"; 
    } else {
      // if no numeric part, it's entirely indeterminate
      displayString = "As needed / To taste"; 
    }
  }
  return displayString;
}

export default function ProfilePage() {
  const isHydrated = useIsHydrated();
  const allergies = useAllergies();
  const selectedRecipes = useSavedRecipes().filter(recipe => recipe.onShoppingList);
  const selectionKey = selectedRecipes.map(recipe => recipe.id).join(',');

  const [generated, setGenerated] = useState<{ selectionKey: string; items: ShoppingListItem[] } | null>(null);
  const [isGeneratingList, setIsGeneratingList] = useState(false);
  // a list only counts while the selection it was made from has not changed
  const generatedShoppingList = generated?.selectionKey === selectionKey ? generated.items : null;

  const generateShoppingList = async () => {
    setIsGeneratingList(true);
    setGenerated(null);

    let recipesToProcess;
    try {
      recipesToProcess = await getRecipesDetails(selectedRecipes.map(recipe => recipe.id));
    } catch {
      toast.error("Could not fetch the ingredients. Please try again later.");
      setIsGeneratingList(false);
      return;
    }

    const missingRecipes = selectedRecipes.filter(
      selected => !recipesToProcess.some(recipe => recipe.id === selected.id && recipe.extendedIngredients?.length)
    );
    if (missingRecipes.length > 0) {
      toast.warning(`No ingredients found for ${missingRecipes.map(recipe => recipe.title).join(', ')}.`);
    }

    const aggregatedIngredients: Map<string, ShoppingListItem> = new Map();

    recipesToProcess.forEach(recipe => {
      if (recipe.extendedIngredients && recipe.extendedIngredients.length > 0) {
        recipe.extendedIngredients.forEach(ingredient => {
          // use fallbacks for name and unit if they are missing
          const nameForAggregation = (ingredient.nameClean || ingredient.name || ingredient.original || "unknown_ingredient").toLowerCase();
          const unitForAggregation = (ingredient.unit || "").toLowerCase(); // standardize to lowercase for key
          
          const key = `${nameForAggregation}_${unitForAggregation}`;
          
          // prioritize originalname, then name, then nameclean for the display name
          const baseDisplayName = ingredient.originalName || ingredient.name || ingredient.nameClean || "Unknown Ingredient";
          const displayName = capitalizeEachWord(baseDisplayName);
          const displayUnit = ingredient.unit || ""; // unit for display, could be empty

          if (aggregatedIngredients.has(key)) {
            const existing = aggregatedIngredients.get(key)!;
            if (ingredient.amount != null) {
              existing.totalAmount += ingredient.amount;
            } else {
              existing.hasIndeterminateAmount = true;
            }
            existing.recipeSources.push({ recipeTitle: recipe.title, originalEntry: ingredient.original || ingredient.name || "N/A" });
          } else {
            aggregatedIngredients.set(key, {
              id: key,
              displayName: displayName,
              nameClean: nameForAggregation,
              totalAmount: ingredient.amount != null ? ingredient.amount : 0,
              unit: displayUnit,
              recipeSources: [{ recipeTitle: recipe.title, originalEntry: ingredient.original || ingredient.name || "N/A" }],
              hasIndeterminateAmount: ingredient.amount == null,
            });
          }
        });
      }
    });

    const sortedList = Array.from(aggregatedIngredients.values()).sort((a, b) => 
      a.displayName.localeCompare(b.displayName)
    );
    
    setGenerated({ selectionKey, items: sortedList });
    setIsGeneratingList(false);

    if (sortedList.length > 0) {
      toast.success("Shopping list generated!");
    }
  };

  const handlePrintShoppingList = () => {
    if (!generatedShoppingList || generatedShoppingList.length === 0) {
      toast.error("No shopping list to print.");
      return;
    }
    window.print();
  };

  const handleCopyShoppingList = () => {
    if (!generatedShoppingList || generatedShoppingList.length === 0) {
      toast.error("No shopping list to copy.");
      return;
    }
    const listText = generatedShoppingList.map(item => {
      const amountUnitDisplay = renderShoppingListItemAmountUnit(item);
      return `${item.displayName}${amountUnitDisplay ? `: ${amountUnitDisplay}` : ''}`;
    }
    ).join('\n');

    navigator.clipboard.writeText(listText)
      .then(() => toast.success("Shopping list copied to clipboard!"))
      .catch(err => {
        console.error("Failed to copy shopping list:", err);
        toast.error("Could not copy shopping list.");
      });
  };
  
  const handleClearShoppingList = () => {
    setGenerated(null);
    clearShoppingListSelection();
    toast.info("Shopping list cleared.");
  };


  // saved data lives in the browser, so there is nothing to show until hydration
  if (!isHydrated) {
    return (
      <div className="flex justify-center items-center min-h-screen px-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent"></div>
        <p className="ml-3 text-foreground text-sm sm:text-base">Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4">
      <style jsx global>{`
        @media print {
          /* reset and hide everything first for printing */
          body * {
            visibility: hidden !important;
          }
          
          /* show only the shopping list and its contents for printing */
          .printable-shopping-list,
          .printable-shopping-list * {
            visibility: visible !important;
          }
          
          /* basic page setup for printing */
          @page {
            margin: 20mm;
            size: letter;
          }
          
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }
          
          /* main container styling for printing */
          .printable-shopping-list {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
            font-family: Arial, sans-serif !important;
            font-size: 12pt !important;
            line-height: 1.6 !important;
            color: #000 !important;
          }
          
          /* title styling for printing */
          .printable-shopping-list .print-title {
            font-size: 24pt !important;
            font-weight: bold !important;
            text-align: center !important;
            margin: 0 0 10mm 0 !important;
            padding: 5mm 0 !important;
            border-bottom: 1px solid #333 !important;
            page-break-after: avoid !important;
          }
          
          /* list container for printing */
          .printable-shopping-list ul {
            list-style: none !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          
          /* individual item styling for printing */
          .printable-shopping-list li {
            display: flex !important;
            justify-content: space-between !important;
            align-items: center !important;
            padding: 10px !important;
            margin: 0 !important;
            border: none !important;
            border-bottom: 1px solid #d4d4d4 !important;
            page-break-inside: avoid !important;
            min-height: 15mm !important;
          }
          
          .printable-shopping-list li:last-child {
            border-bottom: none !important;
          }
          
          /* item details container for printing */
          .printable-shopping-list .item-details {
            flex: 1 1 auto !important;
            padding-right: 10mm !important;
            max-width: 70% !important;
          }
          
          /* item name styling for printing */
          .printable-shopping-list .item-name {
            font-weight: bold !important;
            font-size: 14pt !important;
            margin-bottom: 2mm !important;
            color: #000 !important;
            display: block !important;
          }
          
          /* recipe source styling for printing */
          .printable-shopping-list .item-source {
            font-size: 10pt !important;
            color: #555 !important;
            font-style: italic !important;
            display: block !important;
            line-height: 1.4 !important;
          }
          
          /* quantity styling for printing */
          .printable-shopping-list .item-quantity {
            font-weight: semibold !important;
            font-size: 12pt !important;
            text-align: right !important;
            place-items: center !important;
            white-space: nowrap !important;
            min-width: 80px !important;
            flex: 0 0 auto !important;
            color: #000 !important;
          }
          
          /* hide non-printable elements */
          .no-print,
          button,
          nav,
          header,
          footer,
          .navigation,
          .sidebar,
          .toolbar {
            display: none !important;
          }
          
          /* page numbers for printing */
          @page {
            @bottom-right {
              content: counter(page) " / " counter(pages);
              font-size: 10pt;
              color: #666;
            }
          }
        }
      `}</style>
      <Card className="max-w-2xl mx-auto mb-8 sm:mb-10 no-print">
        <CardHeader>
          <CardTitle className="text-xl sm:text-2xl">Your Profile</CardTitle>
          <CardDescription className='text-muted-foreground text-sm'>Your allergies and saved recipes are kept in this browser only.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 sm:space-y-6">
          <div>
            <h3 className="text-lg font-medium mb-2 sm:mb-3">Allergy Preferences</h3>
            <p className="text-xs text-foreground mb-3 sm:text-sm">
              Select any allergies you have. Recipes can only warn you about dairy, gluten and wheat, so always check the ingredients for the others.
            </p>
            <div className="space-y-2 sm:space-y-3">
              {COMMON_ALLERGENS.map((allergen) => (
                <div key={allergen} className="flex items-center justify-between p-2.5 border border-background rounded-md bg-background transition duration-300 ease-in-out hover:-translate-y-0.5 hover:scale-102 hover:border-accent sm:p-3">
                  <Label htmlFor={`allergy-${allergen}`} className="text-sm font-medium text-foreground">
                    {allergen}
                  </Label>
                  <Switch
                    id={`allergy-${allergen}`}
                    checked={allergies.includes(allergen)}
                    onCheckedChange={(checked) => setAllergy(allergen, checked)}
                    aria-label={`Toggle ${allergen} allergy`}
                  />
                </div>
              ))}
            </div>
          </div>

        </CardContent>
      </Card>

      {/* shopping list generator section */}
      <Card className="max-w-4xl mx-auto mb-10"> 
        <CardHeader className="no-print"> 
          <CardTitle className="text-xl text-foreground sm:text-2xl">Shopping List Generator</CardTitle>
          <CardDescription className="text-sm">Select recipes from your saved list below, then generate a combined shopping list.</CardDescription>
        </CardHeader>
        <CardContent>
          {selectedRecipes.length > 0 && (
            <div className="mb-3 text-xs text-foreground no-print sm:mb-4 sm:text-sm"> 
              {selectedRecipes.length} recipe(s) selected for the shopping list.
            </div>
          )}
          <Button 
            variant="outline"
            onClick={generateShoppingList} 
            disabled={isGeneratingList || selectedRecipes.length === 0}
            className="w-full sm:w-auto no-print" 
          >
            {isGeneratingList ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : "Generate Shopping List"}
          </Button>

          {isGeneratingList && (
            <div className="mt-6 text-center no-print"> 
              <RefreshCw className="mx-auto h-8 w-8 animate-spin text-accent" />
              <p className="text-sm text-foreground mt-2">Combining ingredients...</p>
            </div>
          )}

          {generatedShoppingList && generatedShoppingList.length > 0 && (
            <div className="mt-6 printable-shopping-list">
              <div className="flex flex-col gap-2 mb-4 no-print sm:flex-row sm:justify-between sm:items-center">
                <h3 className="text-lg font-semibold sm:text-xl">Your Shopping List</h3>
                <div className="flex space-x-2 flex-wrap gap-y-2">
                  <Button variant="outline" size="sm" onClick={handleCopyShoppingList} aria-label="Copy list">
                    <ClipboardCopy className="h-4 w-4 md:mr-1" /> <span className="hidden md:inline">Copy</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={handlePrintShoppingList} aria-label="Print list">
                    <Printer className="h-4 w-4 md:mr-1" /> <span className="hidden md:inline">Print</span>
                  </Button>
                   <Button variant="destructive" size="sm" onClick={handleClearShoppingList} aria-label="Clear list">
                    <Trash2 className="h-4 w-4 md:mr-1" /> <span className="hidden md:inline">Clear</span>
                  </Button>
                </div>
              </div>
              <h3 className="hidden print:block print-title">Shopping List</h3>
              <ul className="space-y-1 sm:space-y-2">
                {generatedShoppingList.map(item => (
                  <li 
                    key={item.id} 
                    className="p-2.5 border border-background rounded-md bg-background text-sm text-foreground flex justify-between items-start transition duration-300 ease-in-out hover:border-accent sm:p-3"
                  >
                    <div className="item-details flex-grow pr-2"> {/* adjusted padding for screen */}
                      <span className="font-medium item-name block mb-0.5 text-sm sm:text-base">{item.displayName}</span>
                      <div className="text-xs text-muted-foreground item-source"> {/* screen: text-xs, gray; print: styled by .item-source */}
                        From: {item.recipeSources.map(src => src.recipeTitle).filter((v, i, a) => a.indexOf(v) === i).join(', ')}
                      </div>
                    </div>
                    <span className="text-foreground text-right item-quantity whitespace-nowrap flex-shrink-0 pl-1 text-sm sm:text-base sm:pl-2"> {/* added pl for screen if quantity is long */}
                      {renderShoppingListItemAmountUnit(item)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {generatedShoppingList && generatedShoppingList.length === 0 && !isGeneratingList && (
             <p className="mt-6 text-center text-foreground no-print">No ingredients to list. Ensure selected recipes have ingredient data.</p>
          )}
        </CardContent>
      </Card>

      <div className="no-print"> 
        <SavedRecipesList />
      </div>
    </div>
  );
}