import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const SERVER_URL = 'http://176.32.37.47:1111';

export default function ChatScreen({ route, navigation }) {
  const { chatId, chatName, chatAvatar } = route.params;
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const ws = useRef(null);
  const flatListRef = useRef(null);

  useEffect(() => {
    loadMessages();
    connectWebSocket();

    return () => {
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [chatId]);

  async function loadMessages() {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      const response = await axios.get(
        `${SERVER_URL}/chats/${chatId}/messages`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setMessages(response.data.messages || []);
    } catch (error) {
      console.error('Load messages error:', error);
      // Demo messages
      setMessages([
        {
          id: '1',
          content: 'Hey! Welcome to Moonside! 🌙',
          sender_id: 'other',
          sender_nickname: chatName || 'User',
          created_at: new Date().toISOString(),
        },
        {
          id: '2',
          content: 'This is a demo message. Connect to the server for real chat!',
          sender_id: 'other',
          sender_nickname: chatName || 'User',
          created_at: new Date().toISOString(),
        },
      ]);
    }
  }

  function connectWebSocket() {
    try {
      const wsUrl = SERVER_URL.replace('http', 'ws') + '/ws';
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = () => {
        console.log('WebSocket connected');
      };

      ws.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          handleMessage(data);
        } catch (error) {
          console.error('Parse message error:', error);
        }
      };

      ws.current.onclose = () => {
        console.log('WebSocket disconnected');
      };

      ws.current.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
    } catch (error) {
      console.error('Connect WebSocket error:', error);
    }
  }

  function handleMessage(data) {
    const { type, payload } = data;

    switch (type) {
      case 'new_message':
        if (payload.chatId === chatId) {
          setMessages((prev) => [...prev, payload]);
        }
        break;
      case 'typing':
        if (payload.chatId === chatId) {
          setIsTyping(payload.isTyping);
        }
        break;
      default:
        break;
    }
  }

  async function sendMessage() {
    if (!inputText.trim() || !chatId) return;

    const message = {
      id: Date.now().toString(),
      content: inputText.trim(),
      sender_id: 'me',
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, message]);
    setInputText('');

    try {
      const token = await AsyncStorage.getItem('auth_token');
      
      // Send via WebSocket
      if (ws.current && ws.current.readyState === WebSocket.OPEN) {
        ws.current.send(
          JSON.stringify({
            type: 'message',
            payload: {
              chatId,
              content: message.content,
            },
          })
        );
      }

      // Also send via REST as backup
      await axios.post(
        `${SERVER_URL}/chats/${chatId}/messages`,
        { content: message.content },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
    } catch (error) {
      console.error('Send message error:', error);
    }
  }

  function renderMessage({ item }) {
    const isMe = item.sender_id === 'me';

    return (
      <View
        style={[
          styles.messageContainer,
          isMe ? styles.myMessageContainer : styles.theirMessageContainer,
        ]}
      >
        {!isMe && (
          <Image
            source={require('../../image/logo.png')}
            style={styles.messageAvatar}
          />
        )}
        <View
          style={[
            styles.messageBubble,
            isMe ? styles.myMessageBubble : styles.theirMessageBubble,
          ]}
        >
          {!isMe && (
            <Text style={styles.messageSender}>{item.sender_nickname}</Text>
          )}
          <Text style={styles.messageText}>{item.content}</Text>
          <Text style={styles.messageTime}>
            {formatTime(item.created_at)}
          </Text>
        </View>
      </View>
    );
  }

  function formatTime(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Image
          source={require('../../image/logo.png')}
          style={styles.headerAvatar}
        />
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>{chatName || 'Chat'}</Text>
          <Text style={styles.headerStatus}>
            {isTyping ? 'Typing...' : 'Online'}
          </Text>
        </View>
        <TouchableOpacity style={styles.headerButton}>
          <Text style={styles.headerButtonText}>📞</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.headerButton}>
          <Text style={styles.headerButtonText}>📹</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() =>
          flatListRef.current?.scrollToEnd({ animated: true })
        }
      />

      <View style={styles.inputContainer}>
        <TouchableOpacity style={styles.attachButton}>
          <Text style={styles.attachButtonText}>📎</Text>
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor="#6d6f78"
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={2000}
        />
        <TouchableOpacity style={styles.emojiButton}>
          <Text style={styles.emojiButtonText}>😊</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
          onPress={sendMessage}
          disabled={!inputText.trim()}
        >
          <Text style={styles.sendButtonText}>➤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#313338',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#2b2d31',
    borderBottomWidth: 1,
    borderBottomColor: '#1e1f22',
  },
  backButton: {
    fontSize: 28,
    color: '#f2f3f5',
    marginRight: 8,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f2f3f5',
  },
  headerStatus: {
    fontSize: 13,
    color: '#b5bac1',
  },
  headerButton: {
    marginLeft: 8,
    padding: 8,
  },
  headerButtonText: {
    fontSize: 20,
  },
  messagesList: {
    padding: 12,
    paddingBottom: 20,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  myMessageContainer: {
    justifyContent: 'flex-end',
  },
  theirMessageContainer: {
    justifyContent: 'flex-start',
  },
  messageAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 8,
  },
  messageBubble: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: 16,
  },
  myMessageBubble: {
    backgroundColor: '#5865f2',
    borderBottomRightRadius: 4,
  },
  theirMessageBubble: {
    backgroundColor: '#2b2d31',
    borderBottomLeftRadius: 4,
  },
  messageSender: {
    fontSize: 13,
    fontWeight: '600',
    color: '#5865f2',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 15,
    color: '#f2f3f5',
    lineHeight: 20,
  },
  messageTime: {
    fontSize: 11,
    color: '#b5bac1',
    marginTop: 4,
    textAlign: 'right',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#2b2d31',
    borderTopWidth: 1,
    borderTopColor: '#1e1f22',
  },
  attachButton: {
    padding: 8,
  },
  attachButtonText: {
    fontSize: 24,
  },
  input: {
    flex: 1,
    backgroundColor: '#1e1f22',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 8,
    maxHeight: 100,
    color: '#f2f3f5',
    fontSize: 15,
  },
  emojiButton: {
    padding: 8,
  },
  emojiButtonText: {
    fontSize: 24,
  },
  sendButton: {
    backgroundColor: '#5865f2',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  sendButtonDisabled: {
    backgroundColor: '#313338',
  },
  sendButtonText: {
    fontSize: 20,
    color: '#fff',
  },
});
