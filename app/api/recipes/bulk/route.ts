import { type NextRequest } from "next/server";
import { spoonacularResponse } from "@/lib/spoonacular-server";

// details for several recipes in one request
export async function GET(request: NextRequest) {
  const ids = request.nextUrl.searchParams.get("ids") ?? "";
  if (!/^\d+(,\d+){0,99}$/.test(ids)) {
    return Response.json({ message: "Invalid recipe ids." }, { status: 400 });
  }
  return spoonacularResponse("/recipes/informationBulk", {
    ids,
    includeNutrition: "false",
  });
}
