import React, { useEffect, useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Settings, ShieldAlert, Heart, Send, Copy } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';

import {
  saveApiKey,
  getApiKey,
  saveChatHistory,
  getChatHistory,
  clearChatHistory,
} from './StorageHelper';
import {
  fetchChatCompletion,
  ChatMessage,
  CARING_SYSTEM_PROMPT,
  ENEMY_SYSTEM_PROMPT,
} from './GroqAPI';

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [mode, setMode] = useState<'CARING' | 'ENEMY'>('CARING');
  const [apiKey, setApiKey] = useState('');
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  // Load API Key and initial Chat History on mount
  useEffect(() => {
    const init = async () => {
      const key = await getApiKey();
      if (key) setApiKey(key);
      const history = await getChatHistory(mode);
      setMessages(history);
    };
    init();
  }, []);

  // When Mode changes, load corresponding history
  useEffect(() => {
    const switchMode = async () => {
      const history = await getChatHistory(mode);
      setMessages(history);
    };
    switchMode();
  }, [mode]);

  // Derived theme based on mode
  const isCaring = mode === 'CARING';
  const themeAccent = isCaring ? '#10b981' : '#f43f5e'; // Green for Caring, Red for Enemy
  const themeBg = '#1e1e2e';
  const themeBubbleAgent = '#2a2a3c';
  const themeText = '#f3f4f6';
  const themePlaceholder = '#9ca3af';

  const handleSend = async () => {
    if (!inputText.trim()) return;

    const userMessage: ChatMessage = { role: 'user', content: inputText.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputText('');
    setIsTyping(true);

    try {
      // Save user message immediately
      await saveChatHistory(mode, newMessages);

      // Build context for API
      const systemMessage: ChatMessage = {
        role: 'system',
        content: isCaring ? CARING_SYSTEM_PROMPT : ENEMY_SYSTEM_PROMPT,
      };

      const apiHistory = [systemMessage, ...newMessages];

      const agentResponse = await fetchChatCompletion(apiHistory, apiKey);

      const agentMessage: ChatMessage = { role: 'assistant', content: agentResponse };
      const updatedMessages = [...newMessages, agentMessage];
      
      setMessages(updatedMessages);
      await saveChatHistory(mode, updatedMessages);

    } catch (error: any) {
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: `Error: ${error.message}`,
      };
      const updatedMessages = [...newMessages, errorMessage];
      setMessages(updatedMessages);
    } finally {
      setIsTyping(false);
    }
  };

  const handleClearHistory = async () => {
    await clearChatHistory(mode);
    setMessages([]);
    setSettingsVisible(false);
  };

  const handleSaveApiKey = async (key: string) => {
    setApiKey(key);
    await saveApiKey(key);
  };

  const toggleMode = () => {
    setMode((prev) => (prev === 'CARING' ? 'ENEMY' : 'CARING'));
  };

  const handleCopy = async (text: string) => {
    await Clipboard.setStringAsync(text);
  };

  const renderBubble = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === 'user';
    return (
      <View
        style={[
          styles.bubbleWrapper,
          isUser ? styles.bubbleWrapperUser : styles.bubbleWrapperAgent,
        ]}
      >
        <TouchableOpacity
          onLongPress={() => handleCopy(item.content)}
          activeOpacity={0.8}
          style={[
            styles.bubble,
            isUser ? { backgroundColor: themeAccent } : { backgroundColor: themeBubbleAgent },
            isUser ? styles.bubbleUser : styles.bubbleAgent,
          ]}
        >
          <Text style={styles.bubbleText}>{item.content}</Text>
        </TouchableOpacity>
        {!isUser && (
          <TouchableOpacity onPress={() => handleCopy(item.content)} style={styles.copyButton}>
            <Copy color={themePlaceholder} size={16} />
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={themeBg} />
      <SafeAreaView style={[styles.container, { backgroundColor: themeBg }]}>
        
        {/* Top Bar */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setSettingsVisible(true)}>
            <Settings color={themeText} size={24} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Shion AI</Text>
          <TouchableOpacity onPress={toggleMode} style={styles.modeToggleBtn}>
            {isCaring ? (
              <Heart color={themeAccent} size={24} />
            ) : (
              <ShieldAlert color={themeAccent} size={24} />
            )}
          </TouchableOpacity>
        </View>

        {/* Mode Indicator Banner */}
        <View style={styles.modeBanner}>
            <Text style={[styles.modeBannerText, { color: themeAccent }]}>
                {isCaring ? "Caring Mode 💕" : "Enemy Mode 👿"}
            </Text>
        </View>

        {/* Chat List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(_, idx) => idx.toString()}
          renderItem={renderBubble}
          contentContainerStyle={styles.chatContainer}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        {/* Typing Indicator */}
        {isTyping && (
          <View style={styles.typingIndicator}>
            <ActivityIndicator size="small" color={themeAccent} />
            <Text style={[styles.typingText, { color: themePlaceholder }]}>Shion is typing...</Text>
          </View>
        )}

        {/* Input Area */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
        >
          <View style={styles.inputContainer}>
            <TextInput
              style={[styles.input, { backgroundColor: themeBubbleAgent, color: themeText }]}
              placeholder="Message Shion..."
              placeholderTextColor={themePlaceholder}
              value={inputText}
              onChangeText={setInputText}
              multiline
            />
            <TouchableOpacity
              style={[styles.sendButton, { backgroundColor: themeAccent }]}
              onPress={handleSend}
              disabled={isTyping}
            >
              <Send color="#fff" size={20} />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>

        {/* Settings Modal */}
        <Modal visible={settingsVisible} animationType="slide" transparent={true}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: themeBubbleAgent }]}>
              <Text style={styles.modalTitle}>Settings</Text>
              
              <Text style={styles.modalLabel}>Groq API Key</Text>
              <TextInput
                style={[styles.modalInput, { color: themeText, borderColor: themePlaceholder }]}
                value={apiKey}
                onChangeText={handleSaveApiKey}
                placeholder="gsk_..."
                placeholderTextColor={themePlaceholder}
              />

              <TouchableOpacity
                style={[styles.clearBtn, { borderColor: themeAccent }]}
                onPress={handleClearHistory}
              >
                <Text style={[styles.clearBtnText, { color: themeAccent }]}>Clear Current Chat History</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.closeBtn, { backgroundColor: themeAccent }]}
                onPress={() => setSettingsVisible(false)}
              >
                <Text style={styles.closeBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
  },
  modeToggleBtn: {
    padding: 4,
  },
  modeBanner: {
    alignItems: 'center',
    paddingBottom: 8,
  },
  modeBannerText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  chatContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  bubbleWrapper: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  bubbleWrapperUser: {
    justifyContent: 'flex-end',
  },
  bubbleWrapperAgent: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  bubbleUser: {
    borderBottomRightRadius: 4,
  },
  bubbleAgent: {
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 22,
  },
  copyButton: {
    marginLeft: 8,
    alignSelf: 'center',
    padding: 6,
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  typingText: {
    marginLeft: 8,
    fontSize: 14,
    fontStyle: 'italic',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 12,
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    fontSize: 16,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    borderRadius: 16,
    padding: 24,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalLabel: {
    color: '#ccc',
    marginBottom: 8,
    fontSize: 14,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    fontSize: 16,
  },
  clearBtn: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  clearBtnText: {
    fontWeight: '600',
    fontSize: 16,
  },
  closeBtn: {
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
