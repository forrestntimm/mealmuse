// SavedRecipesContext - Manages saved recipes state across the app
// Uses React Context API to share saved recipes between Explore and Saved tabs

import React, {createContext, useContext, useState, ReactNode} from 'react';
import {Recipe, RecipeCategory} from '../types/recipe';

// Define the shape of our context
interface SavedRecipesContextType {
  savedRecipes: Recipe[];                  // Array of saved recipes
  addRecipe: (recipe: Recipe) => void;     // Function to save a recipe
  removeRecipe: (recipeId: string) => void; // Function to unsave a recipe
  isSaved: (recipeId: string) => boolean;  // Check if a recipe is saved
  updateRecipeCategory: (recipeId: string, category: RecipeCategory) => void; // Update recipe category
}

// Create the context (initially undefined)
const SavedRecipesContext = createContext<SavedRecipesContextType | undefined>(
  undefined,
);

// Provider component that wraps the app
export function SavedRecipesProvider({children}: {children: ReactNode}) {
  // State to hold the list of saved recipes
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);

  // Add a recipe to saved list
  const addRecipe = (recipe: Recipe) => {
    console.log('📖 Adding recipe to cookbook:', recipe.title);
    setSavedRecipes(prev => {
      // Prevent duplicates
      if (prev.some(r => r.id === recipe.id)) {
        console.log('⚠️  Recipe already saved:', recipe.title);
        return prev;
      }
      const updated = [...prev, recipe];
      console.log('✅ Recipe added! Total saved recipes:', updated.length);
      return updated;
    });
  };

  // Remove a recipe from saved list by ID
  const removeRecipe = (recipeId: string) => {
    setSavedRecipes(prev => prev.filter(recipe => recipe.id !== recipeId));
  };

  // Check if a recipe is already saved
  const isSaved = (recipeId: string): boolean => {
    return savedRecipes.some(recipe => recipe.id === recipeId);
  };

  // Update a recipe's category
  const updateRecipeCategory = (recipeId: string, category: RecipeCategory) => {
    console.log(`📂 Updating recipe ${recipeId} to category: ${category}`);
    setSavedRecipes(prev =>
      prev.map(recipe =>
        recipe.id === recipeId ? {...recipe, category} : recipe
      )
    );
  };

  // Provide the context value to children
  return (
    <SavedRecipesContext.Provider
      value={{savedRecipes, addRecipe, removeRecipe, isSaved, updateRecipeCategory}}>
      {children}
    </SavedRecipesContext.Provider>
  );
}

// Custom hook to use the SavedRecipes context
// This makes it easy to access saved recipes from any component
export function useSavedRecipes() {
  const context = useContext(SavedRecipesContext);

  // Throw error if used outside of provider
  if (!context) {
    throw new Error(
      'useSavedRecipes must be used within a SavedRecipesProvider',
    );
  }

  return context;
}
