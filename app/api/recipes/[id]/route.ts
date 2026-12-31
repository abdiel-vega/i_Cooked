import { spoonacularResponse } from "@/lib/spoonacular-server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return Response.json({ message: "Invalid recipe id." }, { status: 400 });
  }
  return spoonacularResponse(`/recipes/${id}/information`, {
    includeNutrition: "false",
  });
}
