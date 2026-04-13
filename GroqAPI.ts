export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export const CARING_SYSTEM_PROMPT = "You are a caring, friendly AI assistant.";
export const ENEMY_SYSTEM_PROMPT = "You are a sarcastic, rude AI.";

const API_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

export const fetchChatCompletion = async (
  messages: ChatMessage[],
  apiKey: string
): Promise<string> => {
  if (!apiKey) {
    throw new Error('API Key is missing. Please save it in the settings.');
  }

  const response = await fetch(API_ENDPOINT, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages,
      temperature: 0.8,
      max_tokens: 700,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.error?.message || `API Error: ${response.status}`);
  }

  const data = await response.json();
  if (data.choices && data.choices.length > 0) {
    return data.choices[0].message.content;
  }
  
  throw new Error('Invalid response structure from API');
};
