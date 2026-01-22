// RecipeCard - Displays a single recipe card with image, title, and save button
// Used in both Explore and Saved screens

import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import {Recipe} from '../types/recipe';
import {Colors} from '../styles/colors';
import {getImageSource} from '../utils/imageHelper';

interface RecipeCardProps {
  recipe: Recipe;                    // Recipe data to display
  isSaved: boolean;                  // Whether this recipe is saved
  onToggleSave: () => void;         // Callback to save/unsave
  onPress?: () => void;             // Callback to view recipe details
  onLongPress?: () => void;         // Callback for long press (delete)
}

export function RecipeCard({recipe, isSaved, onToggleSave, onPress, onLongPress}: RecipeCardProps) {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}>
      {/* Recipe Image */}
      <Image source={getImageSource(recipe.image)} style={styles.image} />

      {/* Heart button for save/unsave */}
      <TouchableOpacity style={styles.heartButton} onPress={onToggleSave}>
        <Text style={styles.heartIcon}>{isSaved ? '❤️' : '🤍'}</Text>
      </TouchableOpacity>

      {/* Recipe Info */}
      <View style={styles.infoContainer}>
        <Text style={styles.title} numberOfLines={2}>
          {recipe.title}
        </Text>
        <Text style={styles.description} numberOfLines={2}>
          {recipe.description}
        </Text>

        {/* Prep Time and Servings */}
        <View style={styles.metaContainer}>
          <Text style={styles.metaText}>⏱️ {recipe.prepTime}</Text>
          <Text style={styles.metaText}>🍽️ {recipe.servings} servings</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,        // Shadow for Android
  },
  image: {
    width: '100%',
    height: 120,
    backgroundColor: Colors.lightGray, // Fallback while loading
  },
  heartButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heartIcon: {
    fontSize: 20,
  },
  infoContainer: {
    padding: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 8,
    lineHeight: 18,
  },
  metaContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
});
