// ExploreScreen - Browse all available recipes with search functionality
// Allows users to search and save/unsave recipes
// Now fetches real recipes from TheMealDB API

import React, {useState, useMemo, useEffect} from 'react';
import {View, StyleSheet, ActivityIndicator, Text, TouchableOpacity} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {SearchBar} from '../components/SearchBar';
import {RecipeGrid} from '../components/RecipeGrid';
import {useSavedRecipes} from '../context/SavedRecipesContext';
import {Recipe} from '../types/recipe';
import {Colors} from '../styles/colors';

const BACKEND_URL = 'http://localhost:3000';

interface ExploreScreenProps {
  navigation: any;
}

export function ExploreScreen({navigation}: ExploreScreenProps) {
  const [searchText, setSearchText] = useState('');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const {addRecipe, removeRecipe, isSaved} = useSavedRecipes();

  // Fetch random recipes on mount
  useEffect(() => {
    fetchRandomRecipes();
  }, []);

  const fetchRandomRecipes = async () => {
    try {
      setIsLoading(true);
      console.log('🔄 Fetching random recipes...');

      const response = await fetch(`${BACKEND_URL}/api/recipes/random?count=20`);
      const data = await response.json();

      console.log(`✅ Loaded ${data.recipes.length} recipes from API`);
      setRecipes(data.recipes);
    } catch (error) {
      console.error('❌ Error fetching recipes:', error);
      // Keep empty array on error
    } finally {
      setIsLoading(false);
    }
  };

  // Filter recipes based on search text
  // useMemo prevents re-filtering on every render
  const filteredRecipes = useMemo(() => {
    if (searchText.trim().length === 0) {
      return recipes; // Show all recipes if no search
    }

    const lowerSearch = searchText.toLowerCase();

    // Search in title, description, and ingredients
    return recipes.filter(recipe => {
      const titleMatch = recipe.title.toLowerCase().includes(lowerSearch);
      const descMatch = recipe.description.toLowerCase().includes(lowerSearch);
      const ingredientMatch = recipe.ingredients.some(ingredient =>
        ingredient.toLowerCase().includes(lowerSearch),
      );

      return titleMatch || descMatch || ingredientMatch;
    });
  }, [searchText, recipes]);

  // Handle save/unsave toggle
  const handleToggleSave = (recipe: Recipe) => {
    if (isSaved(recipe.id)) {
      removeRecipe(recipe.id); // Unsave if already saved
    } else {
      addRecipe(recipe); // Save if not saved
    }
  };

  // Handle tapping to view recipe
  const handleViewRecipe = (recipe: Recipe) => {
    navigation.navigate('RecipeDetail', {recipe});
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Search Bar */}
      <View style={styles.headerContainer}>
        <SearchBar value={searchText} onChangeText={setSearchText} />

        {/* Refresh Button */}
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={fetchRandomRecipes}
          disabled={isLoading}>
          <Text style={styles.refreshButtonText}>
            {isLoading ? '🔄' : '🔄 New Recipes'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Loading Indicator */}
      {isLoading && recipes.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading delicious recipes...</Text>
        </View>
      ) : (
        /* Recipe Grid */
        <RecipeGrid
          recipes={filteredRecipes}
          isSaved={isSaved}
          onToggleSave={handleToggleSave}
          onPress={handleViewRecipe}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  refreshButton: {
    marginTop: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    alignItems: 'center',
  },
  refreshButtonText: {
    color: Colors.textLight,
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
});
