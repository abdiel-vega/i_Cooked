import "server-only";

const BASE_URL = "https://api.spoonacular.com";
const MAX_RECIPES_PER_REQUEST = 50;

// calls spoonacular with the secret key, which must never reach the browser
export async function spoonacularResponse(
  path: string,
  params: Record<string, string>
): Promise<Response> {
  const apiKey = process.env.SPOONACULAR_API_KEY;
  if (!apiKey) {
    console.error("SPOONACULAR_API_KEY is not set.");
    return Response.json(
      { message: "Recipe service is not configured." },
      { status: 503 }
    );
  }

  try {
    const response = await fetch(
      `${BASE_URL}${path}?${new URLSearchParams(params)}`,
      { headers: { "x-api-key": apiKey }, cache: "no-store" }
    );
    const data = await response.json();
    if (!response.ok) {
      return Response.json(
        { message: data.message || response.statusText },
        { status: response.status }
      );
    }
    return Response.json(data);
  } catch (error) {
    console.error(`Spoonacular request to ${path} failed:`, error);
    return Response.json(
      { message: "Recipe service is unavailable." },
      { status: 502 }
    );
  }
}

// copies only the allowed params, so callers cannot reach other api options
export function pickParams(
  source: URLSearchParams,
  allowed: string[]
): Record<string, string> {
  const params: Record<string, string> = {};
  for (const name of allowed) {
    const value = source.get(name);
    if (value) params[name] = value;
  }
  const count = Number.parseInt(params.number ?? "", 10) || 12;
  params.number = String(Math.min(Math.max(count, 1), MAX_RECIPES_PER_REQUEST));
  return params;
}
