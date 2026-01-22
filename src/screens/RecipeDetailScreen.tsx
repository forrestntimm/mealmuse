// RecipeDetailScreen - Shows full recipe details
// Displays ingredients, instructions, timers, and source attribution

import React, {useState} from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Recipe, RecipeCategory} from '../types/recipe';
import {Colors} from '../styles/colors';
import {useSavedRecipes} from '../context/SavedRecipesContext';
import {TimerOverlay, ActiveTimer} from '../components/TimerOverlay';

interface RecipeDetailScreenProps {
  route: {
    params: {
      recipe: Recipe;
    };
  };
  navigation: any;
}

// Extract timer information from text
interface TimerInfo {
  minutes: number;
  label: string;
  fullText: string;
}

function extractTimers(instructions: string[]): TimerInfo[] {
  const timers: TimerInfo[] = [];
  const timerRegex = /⏱️\s*SET TIMER:\s*(\d+)\s*minutes?(?:\s+for\s+(.+?))?(?:\.|$)/gi;

  instructions.forEach(instruction => {
    let match;
    while ((match = timerRegex.exec(instruction)) !== null) {
      const minutes = parseInt(match[1], 10);
      const label = match[2]?.trim() || 'cooking';
      timers.push({
        minutes,
        label,
        fullText: match[0],
      });
    }
  });

  return timers;
}

export function RecipeDetailScreen({route, navigation}: RecipeDetailScreenProps) {
  const {recipe} = route.params;
  const {isSaved, addRecipe, removeRecipe, updateRecipeCategory} = useSavedRecipes();
  const saved = isSaved(recipe.id);
  const [activeTimers, setActiveTimers] = useState<ActiveTimer[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<RecipeCategory>(
    recipe.category || 'uncategorized'
  );
  const [checkedIngredients, setCheckedIngredients] = useState<Set<number>>(new Set());

  // Extract timers from instructions
  const availableTimers = React.useMemo(
    () => extractTimers(recipe.instructions),
    [recipe.instructions]
  );

  const handleToggleSave = () => {
    if (saved) {
      removeRecipe(recipe.id);
      Alert.alert('Removed', 'Recipe removed from Cookbook');
    } else {
      addRecipe({...recipe, category: selectedCategory});
      Alert.alert('Saved!', 'Recipe added to Cookbook 📖');
    }
  };

  const handleCategoryChange = (category: RecipeCategory) => {
    setSelectedCategory(category);
    if (saved) {
      updateRecipeCategory(recipe.id, category);
    }
  };

  const toggleIngredient = (index: number) => {
    setCheckedIngredients(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const handleStartTimer = (timerInfo: TimerInfo) => {
    const newTimer: ActiveTimer = {
      id: `${Date.now()}-${Math.random()}`,
      label: timerInfo.label,
      totalSeconds: timerInfo.minutes * 60,
      startTime: Date.now(),
    };
    setActiveTimers(prev => [...prev, newTimer]);
    console.log('⏱️  Started timer:', newTimer);
  };

  const handleDismissTimer = (timerId: string) => {
    console.log('🗑️  Dismissing timer:', timerId);
    setActiveTimers(prev => prev.filter(t => t.id !== timerId));
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Timer Overlay */}
      <TimerOverlay timers={activeTimers} onDismiss={handleDismissTimer} />

      <ScrollView>
        {/* Recipe Image */}
        <Image source={{uri: recipe.image}} style={styles.image} />

        {/* Content */}
        <View style={styles.content}>
          {/* Title and Save Button */}
          <View style={styles.header}>
            <Text style={styles.title}>{recipe.title}</Text>
            <TouchableOpacity style={styles.saveButton} onPress={handleToggleSave}>
              <Text style={styles.saveIcon}>{saved ? '❤️' : '🤍'}</Text>
            </TouchableOpacity>
          </View>

          {/* Description */}
          <Text style={styles.description}>{recipe.description}</Text>

          {/* Meta Info */}
          <View style={styles.metaContainer}>
            <Text style={styles.metaText}>⏱️ {recipe.prepTime}</Text>
            <Text style={styles.metaText}>🍽️ {recipe.servings} servings</Text>
          </View>

          {/* Category Selector */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📂 Category</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryContainer}>
              {(['breakfast', 'lunch', 'dinner', 'dessert'] as RecipeCategory[]).map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.categoryChip,
                    selectedCategory === cat && styles.categoryChipActive,
                  ]}
                  onPress={() => handleCategoryChange(cat)}>
                  <Text
                    style={[
                      styles.categoryChipText,
                      selectedCategory === cat && styles.categoryChipTextActive,
                    ]}>
                    {cat === 'breakfast' ? '🍳' : cat === 'lunch' ? '🥗' : cat === 'dinner' ? '🍽️' : '🍰'}{' '}
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Ingredients Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📝 Ingredients</Text>
            {recipe.ingredients.map((ingredient, index) => {
              const isChecked = checkedIngredients.has(index);
              return (
                <TouchableOpacity
                  key={index}
                  style={styles.ingredientRow}
                  onPress={() => toggleIngredient(index)}
                  activeOpacity={0.7}>
                  {/* Checkbox Bubble */}
                  <View style={[
                    styles.checkbox,
                    isChecked && styles.checkboxChecked
                  ]}>
                    {isChecked && (
                      <Text style={styles.checkmark}>✓</Text>
                    )}
                  </View>
                  {/* Ingredient Text */}
                  <Text style={[
                    styles.ingredientText,
                    isChecked && styles.ingredientTextChecked
                  ]}>
                    {ingredient}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Instructions Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Instructions</Text>
            {recipe.instructions.map((instruction, index) => {
              // Check if this instruction has a timer marker
              const timerMatch = /⏱️\s*SET TIMER:\s*(\d+)\s*minutes?(?:\s+for\s+(.+?))?(?:\.|$)/i.exec(instruction);

              // Remove timer marker from instruction text for clean display
              const cleanInstruction = timerMatch
                ? instruction.replace(timerMatch[0], '').trim()
                : instruction;

              return (
                <View key={index} style={styles.instructionContainer}>
                  <View style={styles.instructionItem}>
                    {/* Step Number */}
                    <Text style={styles.stepNumber}>{index + 1}</Text>
                    {/* Instruction Text */}
                    <Text style={styles.listText}>{cleanInstruction}</Text>
                  </View>

                  {/* Timer Button if timer marker found */}
                  {timerMatch && (
                    <TouchableOpacity
                      style={styles.timerButton}
                      onPress={() => {
                        const minutes = parseInt(timerMatch[1], 10);
                        const label = timerMatch[2]?.trim() || 'cooking';
                        handleStartTimer({minutes, label, fullText: timerMatch[0]});
                      }}>
                      <Text style={styles.timerButtonIcon}>⏱️</Text>
                      <Text style={styles.timerButtonText}>
                        Set Timer ({timerMatch[1]} min)
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>

          {/* Attribution */}
          <View style={styles.attribution}>
            <Text style={styles.attributionTitle}>📖 Source</Text>
            <Text style={styles.attributionText}>{recipe.sourceName}</Text>
            {recipe.license && (
              <Text style={styles.attributionLicense}>{recipe.license}</Text>
            )}
            {recipe.attributionText && (
              <Text style={styles.attributionNote}>{recipe.attributionText}</Text>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  image: {
    width: '100%',
    height: 250,
    backgroundColor: Colors.lightGray,
  },
  content: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  title: {
    flex: 1,
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginRight: 12,
  },
  saveButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 24,
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  saveIcon: {
    fontSize: 24,
  },
  description: {
    fontSize: 16,
    color: Colors.textSecondary,
    lineHeight: 24,
    marginBottom: 16,
  },
  metaContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.border,
  },
  metaText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  bullet: {
    fontSize: 16,
    color: Colors.primary,
    marginRight: 8,
    fontWeight: '700',
  },
  listText: {
    flex: 1,
    fontSize: 16,
    color: Colors.textPrimary,
    lineHeight: 24,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    minHeight: 40,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.primary,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkmark: {
    color: Colors.textLight,
    fontSize: 16,
    fontWeight: '700',
  },
  ingredientText: {
    flex: 1,
    fontSize: 15,
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  ingredientTextChecked: {
    opacity: 0.5,
    textDecorationLine: 'line-through',
    color: Colors.textSecondary,
  },
  instructionContainer: {
    marginBottom: 16,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
  },
  stepNumber: {
    width: 28,
    height: 28,
    backgroundColor: Colors.primary,
    color: Colors.textLight,
    borderRadius: 14,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 28,
    marginRight: 12,
  },
  stepNumberChecked: {
    opacity: 0.5,
    backgroundColor: Colors.textSecondary,
  },
  categoryContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.lightGray,
    marginRight: 8,
  },
  categoryChipActive: {
    backgroundColor: Colors.primary,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  categoryChipTextActive: {
    color: Colors.textLight,
  },
  timerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 8,
    marginLeft: 64,
    alignSelf: 'flex-start',
  },
  timerButtonIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  timerButtonText: {
    color: Colors.textLight,
    fontSize: 14,
    fontWeight: '600',
  },
  attribution: {
    marginTop: 16,
    padding: 16,
    backgroundColor: Colors.lightGray,
    borderRadius: 12,
  },
  attributionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  attributionText: {
    fontSize: 14,
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  attributionLicense: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  attributionNote: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 8,
  },
});
