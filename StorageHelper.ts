import AsyncStorage from '@react-native-async-storage/async-storage';

const API_KEY_STORAGE = '@shion_ai_api_key';
const CHAT_HISTORY_PREFIX = '@shion_ai_history_';

export const saveApiKey = async (key: string) => {
  try {
    await AsyncStorage.setItem(API_KEY_STORAGE, key);
  } catch (e) {
    console.error('Failed to save API Key', e);
  }
};

export const getApiKey = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(API_KEY_STORAGE);
  } catch (e) {
    console.error('Failed to get API Key', e);
    return null;
  }
};

export const saveChatHistory = async (mode: string, history: any[]) => {
  try {
    await AsyncStorage.setItem(`${CHAT_HISTORY_PREFIX}${mode}`, JSON.stringify(history));
  } catch (e) {
    console.error('Failed to save chat history', e);
  }
};

export const getChatHistory = async (mode: string): Promise<any[]> => {
  try {
    const data = await AsyncStorage.getItem(`${CHAT_HISTORY_PREFIX}${mode}`);
    if (data) {
      return JSON.parse(data);
    }
    return [];
  } catch (e) {
    console.error('Failed to parse chat history', e);
    return [];
  }
};

export const clearChatHistory = async (mode: string) => {
  try {
    await AsyncStorage.removeItem(`${CHAT_HISTORY_PREFIX}${mode}`);
  } catch (e) {
    console.error('Failed to clear chat history', e);
  }
};
