"use client";

import { useEffect, useState } from "react";
import { getRecipesDetails, Recipe } from "@/lib/spoonacular";

// details of the given recipes, fetched again on every page visit because
// spoonacular's terms do not let us keep them. pass no ids to fetch nothing.
export function useRecipeDetails(ids: number[]): {
  details: Map<number, Recipe>;
  failed: boolean;
} {
  const [details, setDetails] = useState<Map<number, Recipe>>(new Map());
  const [failed, setFailed] = useState(false);

  // a string, so the effect only runs when the set of missing recipes changes
  const missingIds = ids.filter((id) => !details.has(id)).join(",");

  useEffect(() => {
    if (!missingIds) return;
    let isCurrent = true;
    getRecipesDetails(missingIds.split(",").map(Number))
      .then((recipes) => {
        if (!isCurrent) return;
        setFailed(false);
        setDetails(
          (known) => new Map([...known, ...recipes.map((r) => [r.id, r] as const)])
        );
      })
      .catch((error) => {
        console.error("Failed to get details of saved recipes:", error);
        if (isCurrent) setFailed(true);
      });
    return () => {
      isCurrent = false;
    };
  }, [missingIds]);

  return { details, failed };
}
