// RecipeGrid - Displays recipes in a 2-column grid layout
// Used by both Explore and Saved screens

import React from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {Recipe} from '../types/recipe';
import {RecipeCard} from './RecipeCard';

interface RecipeGridProps {
  recipes: Recipe[];                       // Array of recipes to display
  isSaved: (recipeId: string) => boolean; // Function to check if saved
  onToggleSave: (recipe: Recipe) => void; // Function to save/unsave
  onPress?: (recipe: Recipe) => void;     // Optional: Handle tap to view
  onLongPress?: (recipe: Recipe) => void; // Optional: Handle long press
}

export function RecipeGrid({
  recipes,
  isSaved,
  onToggleSave,
  onPress,
  onLongPress,
}: RecipeGridProps) {
  return (
    <FlatList
      data={recipes}
      keyExtractor={item => item.id}
      numColumns={2}                     // 2-column grid layout
      columnWrapperStyle={styles.row}    // Spacing between columns
      contentContainerStyle={styles.container}
      renderItem={({item}) => (
        <View style={styles.cardWrapper}>
          <RecipeCard
            recipe={item}
            isSaved={isSaved(item.id)}
            onToggleSave={() => onToggleSave(item)}
            onPress={onPress ? () => onPress(item) : undefined}
            onLongPress={onLongPress ? () => onLongPress(item) : undefined}
          />
        </View>
      )}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 8,
  },
  row: {
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  cardWrapper: {
    flex: 1,
    marginHorizontal: 4,
    maxWidth: '48%',  // Ensure two columns fit nicely
  },
});
