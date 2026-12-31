import { type NextRequest } from "next/server";
import { pickParams, spoonacularResponse } from "@/lib/spoonacular-server";

export async function GET(request: NextRequest) {
  const params = pickParams(request.nextUrl.searchParams, [
    "number",
    "tags",
    "intolerances",
  ]);
  return spoonacularResponse("/recipes/random", {
    ...params,
    addRecipeInformation: "true", // ensure we get details like glutenFree, dairyFree
  });
}
