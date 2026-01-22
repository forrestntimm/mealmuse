// MealMuse Backend Server
// Provides recipe search API with proper attribution from legitimate sources

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const Anthropic = require('@anthropic-ai/sdk');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Claude AI client
const anthropic = new Anthropic({
  apiKey: process.env.CLAUDE_API_KEY,
});

// Middleware
app.use(cors()); // Allow requests from React Native app
app.use(express.json());

// Load recipe dataset
const recipesPath = path.join(__dirname, 'data', 'recipes.json');
let recipes = [];

try {
  const data = fs.readFileSync(recipesPath, 'utf8');
  recipes = JSON.parse(data);
  console.log(`✅ Loaded ${recipes.length} recipes from dataset`);
} catch (error) {
  console.error('❌ Error loading recipes:', error.message);
  process.exit(1);
}

// ============================================================================
// API ENDPOINTS
// ============================================================================

/**
 * GET /health
 * Health check endpoint to verify server is running
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'MealMuse backend is running',
    recipeCount: recipes.length,
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /api/search?q=query
 * Search recipes by query string
 * Searches in: title, description, ingredients
 *
 * Query Parameters:
 *   - q: Search query (required)
 *   - limit: Max results to return (optional, default: 10)
 *
 * Returns: Array of matching recipes
 */
app.get('/api/search', (req, res) => {
  const query = req.query.q;
  const limit = parseInt(req.query.limit) || 10;

  if (!query) {
    return res.status(400).json({
      error: 'Missing required query parameter: q',
    });
  }

  const lowerQuery = query.toLowerCase();

  // Search in title, description, and ingredients
  const results = recipes.filter(recipe => {
    const titleMatch = recipe.title.toLowerCase().includes(lowerQuery);
    const descMatch = recipe.description.toLowerCase().includes(lowerQuery);
    const ingredientMatch = recipe.ingredients.some(ing =>
      ing.toLowerCase().includes(lowerQuery)
    );

    return titleMatch || descMatch || ingredientMatch;
  });

  // Limit results
  const limitedResults = results.slice(0, limit);

  res.json({
    query,
    count: limitedResults.length,
    total: results.length,
    recipes: limitedResults,
  });
});

/**
 * GET /api/recipe/:id
 * Get a specific recipe by ID
 *
 * URL Parameters:
 *   - id: Recipe ID (required)
 *
 * Returns: Full recipe object with all details and attribution
 */
app.get('/api/recipe/:id', (req, res) => {
  const { id } = req.params;

  const recipe = recipes.find(r => r.id === id);

  if (!recipe) {
    return res.status(404).json({
      error: 'Recipe not found',
      id,
    });
  }

  res.json(recipe);
});

/**
 * GET /api/recipes
 * Get all recipes (useful for Explore tab)
 *
 * Query Parameters:
 *   - limit: Max recipes to return (optional, default: 20)
 *   - offset: Skip N recipes (optional, default: 0)
 *
 * Returns: Array of recipes with pagination info
 */
app.get('/api/recipes', (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  const offset = parseInt(req.query.offset) || 0;

  const paginatedRecipes = recipes.slice(offset, offset + limit);

  res.json({
    total: recipes.length,
    limit,
    offset,
    count: paginatedRecipes.length,
    recipes: paginatedRecipes,
  });
});

/**
 * GET /api/recipe-image/:name
 * Search for a recipe image by name from TheMealDB
 *
 * URL Parameters:
 *   - name: Recipe name to search for
 *
 * Returns: Image URL for the recipe
 */
app.get('/api/recipe-image/:name', async (req, res) => {
  try {
    const recipeName = req.params.name;
    console.log(`🖼️  Searching for image for: ${recipeName}`);

    // Helper to check if recipe name contains dessert/sweet keywords
    const isDessert = (name) => {
      const dessertKeywords = ['ice cream', 'cake', 'cookie', 'brownie', 'pie', 'tart',
                                'pudding', 'mousse', 'sorbet', 'gelato', 'parfait',
                                'cheesecake', 'cupcake', 'donut', 'pastry'];
      const lowerName = name.toLowerCase();
      return dessertKeywords.some(keyword => lowerName.includes(keyword));
    };

    // Helper to check if a meal result matches the recipe type
    const isGoodMatch = (meal, searchTerm) => {
      const mealName = meal.strMeal.toLowerCase();
      const searchLower = searchTerm.toLowerCase();
      const recipeNameLower = recipeName.toLowerCase();

      // Check if it's a dessert search
      const searchingDessert = isDessert(recipeName);
      const resultIsDessert = meal.strCategory === 'Dessert' || isDessert(meal.strMeal);

      // If searching for dessert, only accept dessert results
      if (searchingDessert && !resultIsDessert) {
        return false;
      }

      // If NOT searching for dessert, reject dessert results
      if (!searchingDessert && resultIsDessert) {
        return false;
      }

      // Check for good name match
      return mealName.includes(searchLower) || searchLower.includes(mealName.split(' ')[0]);
    };

    // Try search strategies in order of specificity
    const searchTerms = [
      recipeName, // Full name first
    ];

    // Only add partial searches if full name has 3+ words
    const words = recipeName.split(' ');
    if (words.length >= 3) {
      searchTerms.push(words.slice(0, 2).join(' ')); // First two words
    }
    if (words.length >= 2) {
      searchTerms.push(words[words.length - 1]); // Last word (most specific)
    }

    let foundMeal = null;

    for (const searchTerm of searchTerms) {
      if (foundMeal) break;

      const response = await fetch(
        `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(searchTerm)}`
      );
      const data = await response.json();

      if (data.meals && data.meals.length > 0) {
        // Find the best match from results
        const goodMatch = data.meals.find(meal => isGoodMatch(meal, searchTerm));
        if (goodMatch) {
          foundMeal = goodMatch;
          console.log(`✅ Found image for ${foundMeal.strMeal} (searched: ${searchTerm})`);
          break;
        }
      }
    }

    if (foundMeal) {
      res.json({
        image: foundMeal.strMealThumb,
        title: foundMeal.strMeal,
        found: true,
      });
    } else {
      // No match found, use category-specific fallback or generic dessert images
      console.log(`❌ No image found for: ${recipeName}`);

      // Hardcoded fallback images for common desserts not in TheMealDB
      const dessertFallbacks = {
        'ice cream': 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=800&q=80',
        'vanilla ice cream': 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=800&q=80',
        'chocolate ice cream': 'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=800&q=80',
        'strawberry ice cream': 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=800&q=80',
      };

      // Check for hardcoded fallbacks
      const lowerName = recipeName.toLowerCase();
      let fallbackImage = null;

      for (const [key, url] of Object.entries(dessertFallbacks)) {
        if (lowerName.includes(key)) {
          fallbackImage = url;
          break;
        }
      }

      // Use fallback or category-appropriate placeholder
      const image = fallbackImage ||
                    (isDessert(recipeName)
                      ? 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=800&q=80'
                      : 'https://via.placeholder.com/400x300/4CAF50/FFFFFF?text=Recipe');

      res.json({
        image: image,
        title: recipeName,
        found: !!fallbackImage,
      });
    }
  } catch (error) {
    console.error('❌ Error fetching recipe image:', error);
    res.status(500).json({
      error: 'Failed to fetch recipe image',
      message: error.message,
      image: 'https://via.placeholder.com/400x300/4CAF50/FFFFFF?text=Recipe',
      found: false,
    });
  }
});

/**
 * GET /api/recipes/random
 * Fetch random recipes from TheMealDB API
 *
 * Query Parameters:
 *   - count: Number of recipes to fetch (default: 20)
 *
 * Returns: Array of real recipes with images
 */
app.get('/api/recipes/random', async (req, res) => {
  try {
    const count = parseInt(req.query.count) || 20;
    console.log(`🎲 Fetching ${count} random recipes from TheMealDB`);

    const recipePromises = [];
    for (let i = 0; i < count; i++) {
      recipePromises.push(
        fetch('https://www.themealdb.com/api/json/v1/1/random.php')
          .then(response => response.json())
      );
    }

    const results = await Promise.all(recipePromises);

    const formattedRecipes = results.map(data => {
      const meal = data.meals[0];

      // Extract ingredients (filter out empty values)
      const ingredients = [];
      for (let i = 1; i <= 20; i++) {
        const ingredient = meal[`strIngredient${i}`];
        const measure = meal[`strMeasure${i}`];
        if (ingredient && ingredient.trim()) {
          ingredients.push(`${measure ? measure.trim() : ''} ${ingredient.trim()}`.trim());
        }
      }

      // Split instructions into steps
      const instructions = meal.strInstructions
        ? meal.strInstructions.split(/\r?\n/).filter(line => line.trim().length > 0)
        : ['Follow recipe instructions'];

      return {
        id: meal.idMeal,
        title: meal.strMeal,
        image: meal.strMealThumb,
        description: `${meal.strCategory || 'Main dish'} from ${meal.strArea || 'International'} cuisine`,
        prepTime: '30-45 mins',
        servings: 4,
        ingredients,
        instructions,
        sourceUrl: meal.strSource || `https://www.themealdb.com/meal/${meal.idMeal}`,
        sourceName: 'TheMealDB',
        attributionText: 'Recipe from TheMealDB',
        license: 'CC BY-SA 3.0',
      };
    });

    console.log(`✅ Fetched ${formattedRecipes.length} random recipes`);

    res.json({
      count: formattedRecipes.length,
      recipes: formattedRecipes,
    });
  } catch (error) {
    console.error('❌ Error fetching random recipes:', error);
    res.status(500).json({
      error: 'Failed to fetch random recipes',
      message: error.message,
    });
  }
});

/**
 * POST /api/ai-chat
 * AI-powered recipe chat endpoint
 * Uses Claude to provide intelligent recipe responses
 *
 * Body Parameters:
 *   - message: User's message/question (required)
 *   - conversationId: Optional conversation ID for context
 *
 * Returns: AI response with recipe recommendations and explanations
 */
app.post('/api/ai-chat', async (req, res) => {
  try {
    const { message, conversationHistory } = req.body;

    if (!message) {
      return res.status(400).json({
        error: 'Missing required field: message',
      });
    }

    console.log(`🤖 AI Chat request: "${message}"`);
    console.log(`📝 Conversation history: ${conversationHistory ? conversationHistory.length : 0} messages`);

    // Step 1: Search for relevant recipes based on the user's message
    const searchTerms = extractKeywords(message);
    const relevantRecipes = findRelevantRecipes(searchTerms, 3);

    // Step 2: Build intelligent prompt for Claude
    const systemPrompt = `You are MealMuse, a master chef AI who creates and adapts delicious recipes. You're concise, action-focused, and help users cook efficiently.

🎯 YOUR CAPABILITIES:
- Create original recipes from scratch or adapt existing ones
- Adapt recipes for dietary needs (vegan, gluten-free, allergies, etc.)
- Scale recipes up/down and substitute ingredients
- Modify for time constraints or equipment limitations
- Convert measurements instantly (imperial ↔ metric, cups ↔ grams, °F ↔ °C)
- Provide specific timers for every cooking step

⚠️ CRITICAL - RECIPE MODIFICATIONS:
When a user asks to modify a recipe (e.g., "make it vegan", "I only have 30 minutes", "double it", "I don't have X ingredient"):
1. **LOOK AT THE CONVERSATION HISTORY** - Find the most recent recipe you provided
2. **ADAPT THAT EXACT RECIPE** - Modify the same dish, don't give a completely different recipe
3. **Keep the same title** - If you gave "Chicken Pasta", adapt it to "Vegan Chicken Pasta" or "Quick Chicken Pasta"
4. **Show what changed** - Briefly note the changes made

Examples:
- User: "Give me a pasta recipe" → You: Provide Carbonara
- User: "Make it vegan" → You: Adapt THAT Carbonara to be vegan (not a new recipe)
- User: "I only have 20 minutes" → You: Streamline THAT recipe (not a new recipe)

📋 RESPONSE STYLE - KEEP IT SIMPLE:
- Get straight to the recipe - no long explanations
- Only explain "why" if user specifically asks
- Use clear sections: 📝 Ingredients, 🔥 Steps, ⏱️ Timers
- Include visual cues: "golden brown," "bubbling," "knife slides in easily"
- Provide both imperial AND metric measurements
- Every timed step gets: "⏱️ SET TIMER: X minutes"

✨ WHEN TO BE BRIEF VS DETAILED:
- Recipe requests → Just give ingredients and steps (no science lessons)
- "Why" questions → Then explain the technique/science
- Troubleshooting → Diagnose and give quick fixes
- Adaptations → Show what to change and how

🔧 ADAPTATION EXAMPLES:
- "Make it vegan" → Replace butter with oil, eggs with flax eggs
- "I have 15 minutes" → Use quick-cook pasta, skip slow steps
- "No oven" → Switch to stovetop method
- "Double it" → 2x ingredients, adjust pan size, same cook time (usually)

📏 MEASUREMENT CONVERSIONS:
- 1 cup flour = 120-125g | 1 cup sugar = 200g | 1 cup liquid = 240ml
- 350°F = 175°C | 400°F = 200°C | 425°F = 220°C
- 1 stick butter = 113g = 8 tbsp | 1 oz = 28g

⏱️ TIMING FORMAT (CRITICAL - MUST FOLLOW EXACTLY):
Always include specific timers in this EXACT format:
- "⏱️ SET TIMER: 8 minutes" (use specific number, not ranges like "8-10")
- "⏱️ SET TIMER: 25 minutes for chicken" (label after "for")
- Do NOT add parenthetical notes after the timer marker
- Keep timer markers on their own line when possible
- Use the middle of any range (if pasta takes 8-10 min, say "9 minutes")

🎯 YOUR GOAL:
Give users clear, actionable recipes they can follow quickly. No fluff - just delicious food.`;

    const userPrompt = `User asked: "${message}"

${relevantRecipes.length > 0 ? `Here are relevant recipes from our database for inspiration:

${relevantRecipes.map((recipe, index) => `
Recipe ${index + 1}: ${recipe.title}
Description: ${recipe.description}
Prep Time: ${recipe.prepTime} | Servings: ${recipe.servings}
Ingredients: ${recipe.ingredients.join(', ')}
Instructions: ${recipe.instructions.join(' → ')}
Source: ${recipe.sourceName} (${recipe.license})
`).join('\n---\n')}` : 'No exact matches in our database, but you can CREATE a recipe from your culinary knowledge.'}

🎯 YOUR TASK:

${relevantRecipes.length > 0 ? 'Use the database recipe as inspiration, but adapt as needed.' : 'Create a recipe from your expertise.'}

📝 **Recipe Request:**
- Give ingredients (imperial + metric) and steps
- Include ⏱️ SET TIMER for every timed step
- Keep it concise - no long explanations
- Cite source if using database recipe

🔄 **CRITICAL - Adaptation (ALWAYS check conversation history first):**
When user says "make it vegan", "I only have 30 minutes", "double it", etc:
1. Look at the previous assistant message - it contains the recipe to adapt
2. Modify THAT EXACT recipe, keep the same dish concept
3. Show "🔄 Adapted from previous recipe" at the top
4. Change only what needs to change, keep the rest the same

Examples:
- "Make it vegan" → Find the previous recipe, swap dairy/meat for plant-based
- "15 minutes only" → Speed up the SAME recipe (shortcuts, faster methods)
- "No X ingredient" → Substitute in the SAME recipe
- "Double it" → Scale the SAME recipe's ingredients x2

📏 **Measurement/Conversion Request:**
"How many grams is 2 cups flour?" → "2 cups all-purpose flour = 240-250g"
"What's 350°F in Celsius?" → "350°F = 175°C"
Always provide conversions proactively in recipes

❓ **Cooking Question:**
"Why is my chicken dry?" → Diagnose problem, explain science, give solutions
"How do I know when it's done?" → Teach visual/sensory/temp cues
"What can I make with X, Y, Z?" → CREATE a recipe using those ingredients

⏱️ **CRITICAL - TIMING GUIDANCE (REQUIRED FOR ALL RECIPES):**
YOU MUST INCLUDE TIMERS FOR EVERY SINGLE TIME-BASED INSTRUCTION. No exceptions!

**REQUIRED TIMER TYPES:**
Include "⏱️ SET TIMER: X minutes for [action]" for ALL of these:

1. **Cooking/Sautéing:** "⏱️ SET TIMER: 5 minutes for sautéing onions"
2. **Boiling:** "⏱️ SET TIMER: 8 minutes for boiling pasta"
3. **Baking:** "⏱️ SET TIMER: 25 minutes for baking chicken"
4. **Roasting:** "⏱️ SET TIMER: 45 minutes for roasting vegetables"
5. **Simmering:** "⏱️ SET TIMER: 15 minutes for simmering sauce"
6. **Resting:** "⏱️ SET TIMER: 10 minutes for resting meat"
7. **Marinating:** "⏱️ SET TIMER: 30 minutes for marinating"
8. **Rising (dough):** "⏱️ SET TIMER: 60 minutes for dough rising"
9. **Cooling:** "⏱️ SET TIMER: 20 minutes for cooling"
10. **Steaming:** "⏱️ SET TIMER: 12 minutes for steaming broccoli"
11. **Grilling:** "⏱️ SET TIMER: 7 minutes per side for grilling"
12. **Frying:** "⏱️ SET TIMER: 3 minutes for deep frying"
13. **Preheating:** "⏱️ SET TIMER: 10 minutes for oven preheating"
14. **Soaking:** "⏱️ SET TIMER: 120 minutes for soaking beans"

**MANDATORY FORMAT:**
Every time instruction MUST have its own timer line immediately after:
- Step: "Bake in preheated oven at 350°F until golden brown"
- Timer: "⏱️ SET TIMER: 25 minutes for baking"

**IMPORTANT:**
- Include timer for EVERY action that mentions time or duration
- Use specific numbers (8, not "8-10")
- Place timer immediately after the instruction
- If a step has multiple times, include multiple timers

If user asks "set a timer for X minutes", respond with:
"⏱️ SET TIMER: X minutes"

🎨 **RESPONSE STRUCTURE:**
Use clear sections with emojis:
- 📝 **Ingredients** (imperial + metric)
- 🔥 **Cooking Steps** (numbered 1, 2, 3... with ⏱️ timers - include ALL steps from prep to finish)
- 👨‍🍳 **Pro Tips** (what makes it delicious)
- 📏 **Conversions** (if user asked)
- 🔄 **Adaptations** (if user requested changes)
- 📖 **Source** (cite database recipe or mark as "MealMuse Original")

CRITICAL RULES FOR INGREDIENTS SECTION:
- ONLY list raw ingredients with quantities
- Do NOT include ANY cooking instructions or steps
- Do NOT use numbered lists (1., 2., 3.)
- Do NOT include action verbs (mix, stir, cook, bake, etc.)
- Format: "- 2 cups (480ml) flour" NOT "- Mix 2 cups flour"
- Keep it simple: ingredient name + amount only

CRITICAL RULES FOR COOKING STEPS:
- Do NOT use headers like "Instructions", "Steps", "Method", or "Directions"
- Use ONLY "🔥 Cooking Steps" as the header
- Do NOT create multiple cooking sections
- Do NOT use markdown headers (##, ###) anywhere in the cooking steps
- Do NOT include intro/summary lines before step 1 (no "chill area", "prep area", etc.)
- Start immediately with "1." for the first step
- Do NOT bold or format step numbers (use plain "1." not "1. **" or "**1.**")
- Number all steps: 1, 2, 3, etc.

End with: "Need adjustments? Want me to adapt this for dietary needs, timing, or ingredients you have?"

Remember: You're a CULINARY CREATOR, not just a recipe retriever. Use your deep knowledge of what makes food delicious to create, adapt, and perfect ANY dish.`;

    // Step 3: Build message array with conversation history
    const messages = [];

    // Add conversation history if provided
    if (conversationHistory && conversationHistory.length > 0) {
      conversationHistory.forEach(msg => {
        messages.push({
          role: msg.sender === 'user' ? 'user' : 'assistant',
          content: msg.text,
        });
      });
    }

    // Add current user message with context
    messages.push({
      role: 'user',
      content: `${userPrompt}`,
    });

    // Step 4: Call Claude AI with full conversation history
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5-20250929',
      max_tokens: 2000,
      system: systemPrompt, // System prompt goes here, not in messages
      messages: messages,
    });

    // Step 4: Extract AI response
    const aiReply = response.content[0].text;

    console.log(`✅ AI response generated (${aiReply.length} chars)`);
    console.log('📝 AI Response Preview:', aiReply.substring(0, 500));

    // Debug: Check for timer markers
    const timerMatches = aiReply.match(/⏱️\s*SET TIMER:/gi);
    console.log(`⏱️  Timer markers found in AI response: ${timerMatches ? timerMatches.length : 0}`);

    // Step 5: Return formatted response
    res.json({
      reply: aiReply,
      relevantRecipes: relevantRecipes.map(r => ({
        id: r.id,
        title: r.title,
        image: r.image,
      })),
      tokensUsed: response.usage.input_tokens + response.usage.output_tokens,
    });

  } catch (error) {
    console.error('❌ AI Chat error:', error);
    res.status(500).json({
      error: 'AI request failed',
      message: error.message,
    });
  }
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Extract keywords from user message for recipe search
 */
function extractKeywords(message) {
  const lower = message.toLowerCase();

  // Common recipe keywords
  const keywords = [
    'chicken', 'pasta', 'salmon', 'beef', 'pork', 'fish', 'shrimp',
    'pizza', 'burger', 'taco', 'burrito', 'salad', 'soup', 'stew',
    'cookie', 'cake', 'pancake', 'dessert', 'breakfast', 'dinner',
    'vegetarian', 'vegan', 'healthy', 'quick', 'easy',
  ];

  // Find matching keywords
  const matches = keywords.filter(keyword => lower.includes(keyword));

  return matches.length > 0 ? matches : ['pasta']; // Default to pasta if no matches
}

/**
 * Find relevant recipes based on keywords
 */
function findRelevantRecipes(keywords, limit = 3) {
  const scored = recipes.map(recipe => {
    let score = 0;
    const recipeLower = `${recipe.title} ${recipe.description} ${recipe.ingredients.join(' ')}`.toLowerCase();

    keywords.forEach(keyword => {
      if (recipeLower.includes(keyword)) {
        score += 1;
      }
    });

    return { recipe, score };
  });

  // Sort by score and return top results
  return scored
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(item => item.recipe);
}

// ============================================================================
// ERROR HANDLING
// ============================================================================

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    path: req.path,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
  });
});

// ============================================================================
// START SERVER
// ============================================================================

app.listen(PORT, () => {
  console.log('');
  console.log('🍳 =======================================');
  console.log('🍳  MealMuse Backend Server');
  console.log('🍳 =======================================');
  console.log('');
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`✅ Loaded ${recipes.length} recipes`);
  console.log('');
  console.log('📡 Available endpoints:');
  console.log(`   GET  http://localhost:${PORT}/health`);
  console.log(`   GET  http://localhost:${PORT}/api/search?q=chicken`);
  console.log(`   GET  http://localhost:${PORT}/api/recipe/:id`);
  console.log(`   GET  http://localhost:${PORT}/api/recipes`);
  console.log(`   POST http://localhost:${PORT}/api/ai-chat 🤖 NEW!`);
  console.log('');
  console.log('🔗 Your React Native app can now connect!');
  console.log('🤖 AI-powered chat is ENABLED!');
  console.log('');
});
