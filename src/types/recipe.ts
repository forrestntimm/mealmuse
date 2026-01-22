// Recipe type definition
// This interface defines the structure of a recipe object used throughout the app

export type RecipeCategory = 'breakfast' | 'lunch' | 'dinner' | 'dessert' | 'uncategorized';

export interface Recipe {
  id: string;              // Unique identifier for the recipe
  title: string;           // Recipe name (e.g., "Spaghetti Carbonara")
  image: string;           // URL to recipe image
  description: string;     // Brief description of the recipe
  prepTime: string;        // Preparation time (e.g., "20 mins", "1 hour")
  servings: number;        // Number of servings the recipe makes
  ingredients: string[];   // List of ingredients needed
  instructions: string[];  // Step-by-step cooking instructions
  category?: RecipeCategory; // Recipe category (breakfast, lunch, dinner, dessert, uncategorized)

  // Attribution fields - Required for proper source credit
  sourceUrl: string;       // URL to the original recipe source
  sourceName: string;      // Name of the recipe source (e.g., "Allrecipes", "BBC Good Food")
  license?: string;        // License type (e.g., "CC BY-SA 4.0", "Public Domain")
  attributionText?: string; // Additional attribution text if required
}
