// AI Helper - Calls backend AI chat endpoint
// Backend uses Claude AI to provide intelligent, conversational recipe responses

const BACKEND_URL = 'http://localhost:3000';

export interface ConversationMessage {
  text: string;
  sender: 'user' | 'assistant';
}

/**
 * Searches for recipes via backend API based on user's message
 * @param userMessage - The user's question or search query
 * @param conversationHistory - Previous messages for context
 * @returns Promise resolving to formatted recipe response
 */
export async function generateRecipeResponse(
  userMessage: string,
  conversationHistory?: ConversationMessage[],
): Promise<string> {
  try {
    // Call backend AI chat endpoint with full user message and history
    const response = await fetch(
      `${BACKEND_URL}/api/ai-chat`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,
          conversationHistory: conversationHistory || [],
        }),
      },
    );

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status}`);
    }

    const data = await response.json();

    // Return AI-generated response directly
    if (data.reply) {
      return data.reply;
    } else {
      return `⚠️ Unexpected response format from AI.\n\nPlease try again or browse the Explore tab!`;
    }
  } catch (error: any) {
    console.error('AI chat error:', error);

    // Check if backend is not running
    if (error.message?.includes('Network request failed') || error.code === 'ECONNREFUSED') {
      return `⚠️ Backend server not running.\n\nTo use AI-powered chat:\n1. Open Terminal\n2. cd ~/Desktop/MyFirstApp/backend\n3. npm install\n4. npm start\n\nThen try your question again!`;
    }

    return `⚠️ Error connecting to AI: ${error.message}\n\nTry again or browse the Explore tab!`;
  }
}

