// ChatScreen - Main chat interface with AI recipe assistant
// Displays message history and allows users to ask questions about recipes
// Enhanced: Save recipes from chat to Cookbook

import React, {useState, useRef, useEffect} from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ChatBubble} from '../components/ChatBubble';
import {ChatInput} from '../components/ChatInput';
import {TimerOverlay, ActiveTimer} from '../components/TimerOverlay';
import {generateRecipeResponse} from '../utils/aiHelper';
import {useSavedRecipes} from '../context/SavedRecipesContext';
import {Recipe} from '../types/recipe';
import {Colors} from '../styles/colors';

// Message type definition
interface Message {
  id: string;
  text: string;
  sender: 'user' | 'assistant';
  isLoading?: boolean; // Flag for loading/crafting animation
}

export function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([
    // Initial welcome message from the assistant
    {
      id: '1',
      text: "Hi! 👋 I'm MealMuse, your AI recipe assistant. Ask me about recipes, cuisines, or cooking tips!",
      sender: 'assistant',
    },
  ]);
  const [activeTimers, setActiveTimers] = useState<ActiveTimer[]>([]);

  const flatListRef = useRef<FlatList>(null);
  const {addRecipe} = useSavedRecipes();

  // Start a new timer
  const handleStartTimer = (duration: number, label: string) => {
    console.log('🎯 handleStartTimer called:', {duration, label});

    const newTimer: ActiveTimer = {
      id: Date.now().toString(),
      label,
      totalSeconds: duration * 60, // Convert minutes to seconds
      startTime: Date.now(),
    };

    console.log('✅ Created timer:', newTimer);
    setActiveTimers(prev => {
      const updated = [...prev, newTimer];
      console.log('📋 Active timers:', updated.length);
      return updated;
    });
  };

  // Dismiss a timer
  const handleDismissTimer = (timerId: string) => {
    setActiveTimers(prev => prev.filter(timer => timer.id !== timerId));
  };

  // Parse recipe from chat text into structured Recipe object
  const parseRecipeFromText = async (text: string): Promise<Recipe | null> => {
    try {
      console.log('🔍 Parsing recipe from text (length:', text.length, 'chars)');

      // Extract title
      let title = 'Saved Recipe';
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

      console.log('📝 Extracted recipe title:', title);
      console.log('🖼️  Fetching image for recipe:', title);

      // Fetch a real image for this recipe
      let recipeImage = 'https://via.placeholder.com/400x300/4CAF50/FFFFFF?text=Recipe';
      try {
        const imageResponse = await fetch(
          `http://localhost:3000/api/recipe-image/${encodeURIComponent(title)}`
        );
        const imageData = await imageResponse.json();
        if (imageData.found) {
          recipeImage = imageData.image;
          console.log('✅ Got real image for recipe');
        } else {
          console.log('ℹ️  Using placeholder image');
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

      console.log('📝 Extracted instructions with timers:', instructions);

      // Extract description
      let description = 'Recipe saved from MealMuse AI';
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

      const recipe: Recipe = {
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

      console.log('✅ Recipe parsed successfully:', {
        id: recipe.id,
        title: recipe.title,
        image: recipe.image.substring(0, 50) + '...',
        ingredientsCount: recipe.ingredients.length,
        instructionsCount: recipe.instructions.length,
        hasTimers: recipe.instructions.some(i => i.includes('⏱️')),
      });

      return recipe;
    } catch (error) {
      console.error('Error parsing recipe:', error);
      return null;
    }
  };

  // Auto-scroll only for user messages, not AI responses
  // This lets users read recipes from the beginning
  const lastMessageRef = useRef<string>('');

  useEffect(() => {
    if (messages.length > 0) {
      const lastMessage = messages[messages.length - 1];

      // Only auto-scroll if:
      // 1. It's a user message (so they see their sent message)
      // 2. It's a loading message (so they see "Crafting your meal...")
      // Don't scroll for AI responses - let user read from the top
      if (lastMessage.sender === 'user' || lastMessage.isLoading) {
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({animated: true});
        }, 100);
      }

      lastMessageRef.current = lastMessage.id;
    }
  }, [messages]);

  // Detect manual timer commands
  const detectTimerCommand = (text: string): {duration: number; label: string} | null => {
    // Match patterns like "set timer for 10 minutes", "timer for 5 min", "10 minute timer", etc.
    const patterns = [
      /(?:set|start|create)?\s*(?:a)?\s*timer\s+(?:for\s+)?(\d+)\s*(?:minute|min|m)s?(?:\s+(?:for\s+)?(.+))?/i,
      /(\d+)\s*(?:minute|min|m)s?\s+timer(?:\s+(?:for\s+)?(.+))?/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        const duration = parseInt(match[1], 10);
        const label = match[2] ? match[2].trim() : '';
        return {duration, label};
      }
    }
    return null;
  };

  // Handle sending a message
  const handleSend = async (text: string) => {
    // Check for manual timer command first
    const timerCommand = detectTimerCommand(text);
    if (timerCommand) {
      // Create user message
      const userMessage: Message = {
        id: Date.now().toString(),
        text,
        sender: 'user',
      };
      setMessages(prev => [...prev, userMessage]);

      // Start timer immediately
      handleStartTimer(timerCommand.duration, timerCommand.label);

      // Add confirmation message
      const confirmMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: `⏱️ Timer set for ${timerCommand.duration} minute${timerCommand.duration > 1 ? 's' : ''}${timerCommand.label ? ` (${timerCommand.label})` : ''}`,
        sender: 'assistant',
      };
      setMessages(prev => [...prev, confirmMessage]);
      return;
    }

    // Create user message
    const userMessage: Message = {
      id: Date.now().toString(),
      text,
      sender: 'user',
    };

    // Add user message to chat
    setMessages(prev => [...prev, userMessage]);

    // Add "crafting" indicator message with animation
    const thinkingId = (Date.now() + 1).toString();
    const thinkingMessage: Message = {
      id: thinkingId,
      text: 'Crafting your meal...',
      sender: 'assistant',
      isLoading: true, // Trigger animation
    };
    setMessages(prev => [...prev, thinkingMessage]);

    try {
      // Build conversation history (exclude loading messages and the welcome message)
      const history = messages
        .filter(msg => !msg.isLoading && msg.id !== '1') // Exclude loading and welcome
        .map(msg => ({
          text: msg.text,
          sender: msg.sender,
        }));

      // Call backend API with conversation history
      const aiResponse = await generateRecipeResponse(text, history);

      // Remove thinking message and add actual response
      setMessages(prev => {
        const filtered = prev.filter(msg => msg.id !== thinkingId);
        return [
          ...filtered,
          {
            id: (Date.now() + 2).toString(),
            text: aiResponse,
            sender: 'assistant',
          },
        ];
      });
    } catch (error) {
      // Handle any unexpected errors
      setMessages(prev => {
        const filtered = prev.filter(msg => msg.id !== thinkingId);
        return [
          ...filtered,
          {
            id: (Date.now() + 2).toString(),
            text: '⚠️ Sorry, something went wrong. Please try again.',
            sender: 'assistant',
          },
        ];
      });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>

        {/* Messages List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={({item}) => (
            <ChatBubble
              text={item.text}
              isSentByUser={item.sender === 'user'}
              isLoading={item.isLoading}
              onStartTimer={handleStartTimer}
            />
          )}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={true}
          removeClippedSubviews={false}  // Ensure all content renders
          maintainVisibleContentPosition={{
            minIndexForVisible: 0,
          }}
        />

        {/* Input Area */}
        <ChatInput onSend={handleSend} />

        {/* Timer Overlay - Floats on right side */}
        <TimerOverlay timers={activeTimers} onDismiss={handleDismissTimer} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  messagesList: {
    paddingVertical: 16,
  },
});
