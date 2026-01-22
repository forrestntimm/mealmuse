// ChatBubble - Displays a single message bubble in the chat
// Props: text (message content) and isSentByUser (boolean to determine styling)
// Enhanced: Shows recipes in clean RecipeView format with timer buttons

import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet, ActivityIndicator} from 'react-native';
import {Colors} from '../styles/colors';
import {extractTimers} from '../utils/timerHelper';
import {RecipeView} from './RecipeView';
import {Recipe} from '../types/recipe';

interface ChatBubbleProps {
  text: string;
  isSentByUser: boolean;
  isLoading?: boolean;
  onStartTimer?: (duration: number, label: string) => void;
}

// Parse recipe from text
const parseRecipeFromText = async (text: string): Promise<Recipe | null> => {
  try {
    // Extract title
    let title = 'Recipe';
    const headingMatch = text.match(/^#\s+([^#\n]+)/m);
    if (headingMatch) {
      title = headingMatch[1];
    } else {
      const emojiHeadingMatch = text.match(/^[🍕🍝🍔🍗🍖🥗🍜🍲🥘🌮🌯🥙🍱🍛🍣🍤🥟🥥🥔🍖🥓🥩🍗🍤]\s*([^\n]+)/m);
      if (emojiHeadingMatch) {
        title = emojiHeadingMatch[1];
      } else {
        const firstLineMatch = text.match(/^([A-Z][^\n]+?)(?:\n|$)/m);
        if (firstLineMatch) {
          title = firstLineMatch[1];
        }
      }
    }

    // Remove ALL emojis, special characters, and formatting
    title = title.replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, ''); // Remove emojis
    title = title.replace(/[📝🔥⏱️👨‍🍳🍝*#]/g, ''); // Remove specific characters
    title = title.replace(/^[:\-–—\s]+|[:\-–—\s]+$/g, ''); // Remove leading/trailing punctuation
    title = title.trim();

    // Fetch image
    let recipeImage = 'https://via.placeholder.com/400x300/4CAF50/FFFFFF?text=Recipe';
    try {
      const imageResponse = await fetch(
        `http://localhost:3000/api/recipe-image/${encodeURIComponent(title)}`
      );
      const imageData = await imageResponse.json();
      if (imageData.found) {
        recipeImage = imageData.image;
      }
    } catch (error) {
      console.error('Error fetching recipe image:', error);
    }

    // Extract ingredients
    const ingredientsSection = text.match(/📝.*?Ingredients.*?\n([\s\S]*?)(?=\n(?:🔥|🔪|⏱️|👨‍🍳|📖|$))/i);
    let ingredients: string[] = [];
    if (ingredientsSection) {
      ingredients = ingredientsSection[1]
        .split('\n')
        .map(line => line.replace(/^[-•*]\s*/, '').trim())
        .filter(line => {
          if (line.length === 0) return false;
          // Exclude section headers and formatting
          if (line.startsWith('📝') || line.startsWith('🔥') || line.startsWith('**')) return false;
          if (line.startsWith('##') || line.startsWith('###')) return false;
          // Exclude numbered steps (cooking instructions)
          if (/^\d+\./.test(line)) return false;
          // Exclude lines with timer markers (cooking steps)
          if (line.includes('⏱️')) return false;
          // Exclude instruction-like language
          if (/^(mix|stir|cook|bake|heat|add|pour|whisk|beat|fold|place|set|chill|freeze)/i.test(line)) return false;
          return true;
        });
    }
    if (ingredients.length === 0) {
      ingredients = ['Ingredients not specified'];
    }

    // Extract instructions - KEEP timer markers!
    // Match the 🔥 Cooking Steps section
    const stepsSection = text.match(/🔥.*?(?:Cooking Steps?|Cooking).*?\n([\s\S]*?)(?=\n(?:👨‍🍳|📏|🎨|📖|Need adjustments|$))/i);
    let instructions: string[] = [];
    if (stepsSection) {
      const lines = stepsSection[1].split('\n');
      let currentInstruction = '';
      for (const line of lines) {
        const trimmed = line.trim();
        // Skip empty lines, markdown headers, bold formatting, or intro lines
        if (!trimmed || trimmed.startsWith('**') || trimmed.startsWith('##') || trimmed.startsWith('###')) {
          continue;
        }
        // Skip intro/area lines (e.g., "chill area", "prep area")
        if (/^(chill|prep|cook|bake)\s+(area|zone|section)/i.test(trimmed) && !trimmed.match(/^\d+\./)) {
          continue;
        }
        const stepMatch = trimmed.match(/^(\d+)\.\s*(.+)/);
        if (stepMatch) {
          if (currentInstruction) {
            instructions.push(currentInstruction);
          }
          currentInstruction = stepMatch[2];
        } else if (trimmed.startsWith('⏱️')) {
          currentInstruction += ' ' + trimmed;
        } else if (currentInstruction) {
          currentInstruction += ' ' + trimmed;
        } else if (trimmed.match(/^\d+\./)) {
          // If it's a numbered step, add it
          currentInstruction = trimmed.replace(/^[-•*]\s*/, '');
        }
      }
      if (currentInstruction) {
        instructions.push(currentInstruction);
      }
    }
    if (instructions.length === 0) {
      instructions = ['Instructions not specified'];
    }

    // Extract description
    let description = 'Recipe from MealMuse AI';
    const descMatch = text.match(/^([^#\n]+?)(?:\n|$)/);
    if (descMatch && !descMatch[1].includes('📝') && !descMatch[1].includes('🔥')) {
      description = descMatch[1].trim().substring(0, 150);
    }

    // Extract prep time and servings
    let prepTime = '30-45 mins';
    let servings = 4;
    const prepTimeMatch = text.match(/⏱️.*?(\d+(?:-\d+)?)\s*(?:minute|min|hour|hr)s?/i);
    if (prepTimeMatch) {
      prepTime = prepTimeMatch[1] + ' mins';
    }
    const servingsMatch = text.match(/(?:serves|servings).*?(\d+)/i);
    if (servingsMatch) {
      servings = parseInt(servingsMatch[1], 10);
    }

    return {
      id: Date.now().toString(),
      title,
      image: recipeImage,
      description,
      prepTime,
      servings,
      ingredients,
      instructions,
      sourceUrl: '',
      sourceName: 'MealMuse AI Chat',
      attributionText: 'Recipe created by MealMuse AI',
    };
  } catch (error) {
    console.error('Error parsing recipe:', error);
    return null;
  }
};

export function ChatBubble({text, isSentByUser, isLoading, onStartTimer}: ChatBubbleProps) {
  const [parsedRecipe, setParsedRecipe] = useState<Recipe | null>(null);
  const [isParsing, setIsParsing] = useState(false);

  // Extract timers
  const timers = !isSentByUser ? extractTimers(text) : [];

  // Check if this looks like a recipe
  const looksLikeRecipe = !isSentByUser && !isLoading && (
    text.toLowerCase().includes('ingredients') ||
    text.toLowerCase().includes('instructions') ||
    text.toLowerCase().includes('steps') ||
    text.includes('⏱️') ||
    timers.length > 0 ||
    text.match(/\d+\s*(cup|tbsp|tsp|oz|gram|g|ml|lb)/i)
  );

  // Parse recipe when detected
  useEffect(() => {
    if (looksLikeRecipe && !parsedRecipe && !isParsing) {
      setIsParsing(true);
      parseRecipeFromText(text).then(recipe => {
        if (recipe) {
          setParsedRecipe(recipe);
        }
        setIsParsing(false);
      }).catch(error => {
        console.error('Error parsing recipe in useEffect:', error);
        setIsParsing(false);
      });
    }
  }, [looksLikeRecipe, text, parsedRecipe, isParsing]);

  // If it's a recipe and we have parsed it, show RecipeView
  if (looksLikeRecipe && parsedRecipe) {
    return (
      <View style={styles.recipeContainer}>
        <RecipeView
          recipe={parsedRecipe}
          onStartTimer={onStartTimer}
        />
      </View>
    );
  }

  // If parsing, show loading
  if (looksLikeRecipe && isParsing) {
    return (
      <View style={[styles.container, styles.assistantContainer]}>
        <View style={[styles.bubble, styles.assistantBubble]}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={[styles.text, styles.assistantText, {marginTop: 8}]}>
            Formatting recipe...
          </Text>
        </View>
      </View>
    );
  }

  // Regular message bubble for non-recipes
  return (
    <View
      style={[
        styles.container,
        isSentByUser ? styles.userContainer : styles.assistantContainer,
      ]}>
      <View
        style={[
          styles.bubble,
          isSentByUser ? styles.userBubble : styles.assistantBubble,
        ]}>
        <Text
          style={[
            styles.text,
            isSentByUser ? styles.userText : styles.assistantText,
          ]}>
          {text}
        </Text>
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    paddingHorizontal: 16,
  },
  recipeContainer: {
    marginVertical: 8,
    paddingHorizontal: 8,
  },
  userContainer: {
    alignItems: 'flex-end',
  },
  assistantContainer: {
    alignItems: 'flex-start',
  },
  bubble: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
  },
  userBubble: {
    maxWidth: '80%',
    backgroundColor: Colors.userBubble,
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    maxWidth: '95%',
    backgroundColor: Colors.assistantBubble,
    borderBottomLeftRadius: 4,
  },
  text: {
    fontSize: 16,
    lineHeight: 22,
  },
  userText: {
    color: Colors.textLight,
  },
  assistantText: {
    color: Colors.textPrimary,
  },
});
