// SavedScreen - Displays all saved recipes organized by categories
// Users can view and unsave recipes from this screen
// Long press to delete recipes

import React, {useState} from 'react';
import {View, Text, StyleSheet, Alert, ScrollView, TouchableOpacity} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {RecipeGrid} from '../components/RecipeGrid';
import {useSavedRecipes} from '../context/SavedRecipesContext';
import {Recipe, RecipeCategory} from '../types/recipe';
import {Colors} from '../styles/colors';

interface SavedScreenProps {
  navigation: any;
}

// Category metadata with emojis and labels
const CATEGORIES: {key: RecipeCategory; label: string; emoji: string}[] = [
  {key: 'breakfast', label: 'Breakfast', emoji: '🍳'},
  {key: 'lunch', label: 'Lunch', emoji: '🥗'},
  {key: 'dinner', label: 'Dinner', emoji: '🍽️'},
  {key: 'dessert', label: 'Dessert', emoji: '🍰'},
  {key: 'uncategorized', label: 'Uncategorized', emoji: '📝'},
];

export function SavedScreen({navigation}: SavedScreenProps) {
  const {savedRecipes, removeRecipe, isSaved, updateRecipeCategory} = useSavedRecipes();
  const [selectedCategory, setSelectedCategory] = useState<RecipeCategory | 'all'>('all');

  // Group recipes by category
  const recipesByCategory = React.useMemo(() => {
    const grouped: Record<RecipeCategory, Recipe[]> = {
      breakfast: [],
      lunch: [],
      dinner: [],
      dessert: [],
      uncategorized: [],
    };

    savedRecipes.forEach(recipe => {
      const category = recipe.category || 'uncategorized';
      grouped[category].push(recipe);
    });

    return grouped;
  }, [savedRecipes]);

  // Get filtered recipes based on selected category
  const filteredRecipes = React.useMemo(() => {
    if (selectedCategory === 'all') {
      return savedRecipes;
    }
    return recipesByCategory[selectedCategory];
  }, [selectedCategory, savedRecipes, recipesByCategory]);

  // Handle unsaving a recipe
  const handleToggleSave = (recipe: Recipe) => {
    removeRecipe(recipe.id);
  };

  // Handle tapping to view recipe
  const handleViewRecipe = (recipe: Recipe) => {
    navigation.navigate('RecipeDetail', {recipe});
  };

  // Handle long press to delete
  const handleDeleteRecipe = (recipe: Recipe) => {
    Alert.alert(
      'Delete Recipe?',
      `Are you sure you want to remove "${recipe.title}" from your Cookbook?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            removeRecipe(recipe.id);
            Alert.alert('Deleted', 'Recipe removed from Cookbook');
          },
        },
      ],
    );
  };

  // Show empty state if no recipes are saved
  if (savedRecipes.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>❤️</Text>
          <Text style={styles.emptyTitle}>No Saved Recipes Yet</Text>
          <Text style={styles.emptyText}>
            Explore recipes and tap the heart icon to save your favorites here!
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Show saved recipes organized by categories
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Cookbook</Text>
        <Text style={styles.headerSubtitle}>
          {savedRecipes.length} {savedRecipes.length === 1 ? 'recipe' : 'recipes'}
        </Text>
      </View>

      {/* Category Filter Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScrollView}
        contentContainerStyle={styles.categoryContainer}>
        <TouchableOpacity
          style={[
            styles.categoryTab,
            selectedCategory === 'all' && styles.categoryTabActive,
          ]}
          onPress={() => setSelectedCategory('all')}>
          <Text
            style={[
              styles.categoryTabText,
              selectedCategory === 'all' && styles.categoryTabTextActive,
            ]}>
            All ({savedRecipes.length})
          </Text>
        </TouchableOpacity>

        {CATEGORIES.map(cat => {
          const count = recipesByCategory[cat.key].length;
          if (count === 0) return null; // Hide empty categories

          return (
            <TouchableOpacity
              key={cat.key}
              style={[
                styles.categoryTab,
                selectedCategory === cat.key && styles.categoryTabActive,
              ]}
              onPress={() => setSelectedCategory(cat.key)}>
              <Text
                style={[
                  styles.categoryTabText,
                  selectedCategory === cat.key && styles.categoryTabTextActive,
                ]}>
                {cat.emoji} {cat.label} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Recipe Grid */}
      <RecipeGrid
        recipes={filteredRecipes}
        isSaved={isSaved}
        onToggleSave={handleToggleSave}
        onPress={handleViewRecipe}
        onLongPress={handleDeleteRecipe}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  categoryScrollView: {
    flexGrow: 0,
    maxHeight: 50,
  },
  categoryContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.lightGray,
    marginRight: 8,
  },
  categoryTabActive: {
    backgroundColor: Colors.primary,
  },
  categoryTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  categoryTabTextActive: {
    color: Colors.textLight,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
});
