import { type NextRequest } from "next/server";
import { pickParams, spoonacularResponse } from "@/lib/spoonacular-server";

export async function GET(request: NextRequest) {
  const params = pickParams(request.nextUrl.searchParams, [
    "number",
    "offset",
    "query",
    "cuisine",
    "diet",
    "type",
    "intolerances",
    "maxReadyTime",
  ]);
  return spoonacularResponse("/recipes/complexSearch", {
    ...params,
    addRecipeInformation: "true",
  });
}
