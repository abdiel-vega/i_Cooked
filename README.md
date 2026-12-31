# i_Cooked - Motivate yourself to cook your next delicious meals!

**i_Cooked**, a web application made to help you discover, save, and organize your favorite recipes. Motivate yourself
to find and cook new food!

![Home Page](docs/home-page.png)
_Home Page - "Prepare Your Next Meal"_

## Overview

i_Cooked is a platform for food and cooking enthusiasts. Whether you're looking for inspiration for your next meal, trying to manage specific dietary needs, or want an easy way to create shopping lists, i_Cooked has you covered. There is no account to create: every feature is open to everyone, and your saved recipes and preferences stay in your browser. It leverages the Spoonacular API to provide a vast database of recipes.

## Key Features

### 1. Recipe Discovery & Personalized Suggestions

- **Dynamic Home Page:** Get inspired with a fresh batch of random recipe suggestions every time you visit.
- **Personalized Recommendations:** i_Cooked looks at the recipes you saved most recently and suggests cuisines, diets, and meal types to browse.
- **Browse by Cuisine:** Explore diverse culinary traditions by browsing recipes from various cuisines like Italian, Mexican, Indian, and more.

### 2. Advanced Recipe Search & Filtering

- **Comprehensive Search:** Find recipes by keywords, ingredients, or specific dish names.
- **Powerful Filters:** Narrow down your search results by:
  - Diet (e.g., Vegetarian, Vegan, Gluten-Free)
  - Cuisine
  - Maximum ready time
  - Meal type (e.g., breakfast, main course, dessert)
- **Clear Results Display:** View search results in an easy-to-navigate grid, complete with essential recipe information.

![Search Page](docs/search-page.png)
_Discover Recipes page with search and filter options._

### 3. Allergy Preferences

- **Your Allergies:** Select common allergies (e.g., Dairy, Gluten, Peanut, Shellfish) on your profile page. Your browser remembers them.
- **Warnings:** Recipes that may contain dairy, gluten, or wheat show a clear alert if you selected them. The recipe data does not cover the other allergens, so check the ingredient list for those.

![Profile Page](docs/profile-page.png)
_Profile Page showing allergy preferences._

### 4. Save & Organize Recipes

- **Save Favorites:** Easily save any recipe you like to your personal collection with a single click.
- **My Saved Recipes:** Access all your saved recipes on your profile page, making it simple to find them again, even after you close the browser.

### 5. Shopping List Generator

- **Smart Aggregation:** Select one or more recipes from your saved list to generate a consolidated shopping list.
- **Ingredient Consolidation:** i_Cooked automatically combines identical ingredients from different recipes, summing up quantities.
- **Easy Management:**
  - View the generated list with clear item names, quantities, and units.
  - See which recipes each ingredient belongs to.
  - Your recipe selection is remembered, so you can regenerate the list on your next visit.
  - Options to **Copy** the list to your clipboard, **Print** it for offline use, or **Clear** the list.

![Shopping List Page](docs/shopping-list-page.png)
_Shopping List Generator with a generated list._

### 6. Interactive Recipe Viewing

- **Detailed Modals:** Click on any recipe card to open a detailed view in a modal, showing:
  - Recipe image
  - Title
  - Summary
  - Allergen warnings (if applicable based on your allergy preferences)
  - Full ingredient list
  - Step-by-step cooking instructions
- **Seamless Browsing:** View recipe details without navigating away from your current page (e.g., search results, home page).

## How Your Data Is Stored

i_Cooked has no user database. These are kept in your browser's `localStorage`:

| Key                     | Contents                                                                          |
| ----------------------- | --------------------------------------------------------------------------------- |
| `i_cooked.savedRecipes` | Each saved recipe's id, title, image URL, and whether it is on your shopping list |
| `i_cooked.allergies`    | The allergies you selected                                                        |

This means your data does not follow you to another browser or device, and clearing your browser's site data deletes it.

Ingredients, instructions, and other recipe details are fetched again when they are needed. [Spoonacular's terms](https://spoonacular.com/food-api/terms) only allow the id, title, and image URL to be stored indefinitely.

## Running Locally

```
npm install
npm run dev
```

Then open http://localhost:3000. You need the environment variable below for recipes to load.

## Environment Variables

Create a `.env.local` file:

```
SPOONACULAR_API_KEY=
```

`SPOONACULAR_API_KEY` is a secret that only the server reads. Never add the `NEXT_PUBLIC_` prefix to it, because that publishes it to every visitor.

## Technologies Used

- **Frontend:** Next.js (React), TypeScript, Tailwind CSS
- **Backend:** Next.js route handlers (keep the Spoonacular key on the server)
- **Storage:** Browser `localStorage` (saved recipes and preferences)
- **API:** Spoonacular API (for recipe data)
- **UI Components:** Shadcn/ui
- **Styling:** Tailwind CSS
