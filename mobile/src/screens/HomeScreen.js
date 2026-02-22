import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  RefreshControl,
  TextInput,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const SERVER_URL = 'http://176.32.37.47:1111';

export default function HomeScreen({ navigation }) {
  const [chats, setChats] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    loadUser();
    loadChats();
  }, []);

  async function loadUser() {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      if (userData) {
        setCurrentUser(JSON.parse(userData));
      }
    } catch (error) {
      console.error('Load user error:', error);
    }
  }

  async function loadChats() {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      const response = await axios.get(`${SERVER_URL}/chats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setChats(response.data.chats || []);
    } catch (error) {
      console.error('Load chats error:', error);
      // Demo data for testing without server
      setChats([
        {
          id: '1',
          name: 'Alice',
          avatar_path: null,
          last_message: 'Hey! How are you?',
          last_message_time: new Date().toISOString(),
          unread_count: 2,
        },
        {
          id: '2',
          name: 'Bob',
          avatar_path: null,
          last_message: 'Check out this!',
          last_message_time: new Date().toISOString(),
          unread_count: 0,
        },
        {
          id: '3',
          name: 'Dev Team',
          avatar_path: null,
          last_message: 'Meeting at 3pm',
          last_message_time: new Date().toISOString(),
          unread_count: 5,
        },
      ]);
    }
  }

  async function onRefresh() {
    setRefreshing(true);
    await loadChats();
    setRefreshing(false);
  }

  const filteredChats = chats.filter(
    (chat) =>
      chat.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      chat.last_message?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  function renderChatItem({ item }) {
    return (
      <TouchableOpacity
        style={styles.chatItem}
        onPress={() =>
          navigation.navigate('Chat', {
            chatId: item.id,
            chatName: item.name,
            chatAvatar: item.avatar_path,
          })
        }
      >
        <View style={styles.avatarContainer}>
          <Image
            source={
              item.avatar_path
                ? { uri: `${SERVER_URL}${item.avatar_path}` }
                : require('../../image/logo.png')
            }
            style={styles.avatar}
          />
          <View style={styles.onlineIndicator} />
        </View>
        <View style={styles.chatInfo}>
          <View style={styles.chatHeader}>
            <Text style={styles.chatName} numberOfLines={1}>
              {item.name || 'Unknown'}
            </Text>
            <Text style={styles.chatTime}>
              {formatTime(item.last_message_time)}
            </Text>
          </View>
          <View style={styles.chatFooter}>
            <Text style={styles.chatPreview} numberOfLines={1}>
              {item.last_message || 'No messages yet'}
            </Text>
            {item.unread_count > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>{item.unread_count}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  function formatTime(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return date.toLocaleDateString([], { weekday: 'short' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search conversations..."
          placeholderTextColor="#6d6f78"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>
      <FlatList
        data={filteredChats}
        renderItem={renderChatItem}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#5865f2"
          />
        }
        contentContainerStyle={styles.listContent}
      />
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('Chat', { chatId: 'new' })}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#313338',
  },
  searchContainer: {
    padding: 12,
    backgroundColor: '#2b2d31',
  },
  searchInput: {
    backgroundColor: '#1e1f22',
    borderRadius: 8,
    padding: 12,
    color: '#f2f3f5',
    fontSize: 15,
  },
  listContent: {
    paddingBottom: 80,
  },
  chatItem: {
    flexDirection: 'row',
    padding: 12,
    marginHorizontal: 8,
    marginVertical: 4,
    borderRadius: 8,
    backgroundColor: '#2b2d31',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    backgroundColor: '#23a559',
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#2b2d31',
  },
  chatInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  chatName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f2f3f5',
    flex: 1,
  },
  chatTime: {
    fontSize: 12,
    color: '#6d6f78',
  },
  chatFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chatPreview: {
    fontSize: 14,
    color: '#b5bac1',
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: '#5865f2',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 8,
  },
  unreadText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 80,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#5865f2',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  fabText: {
    fontSize: 32,
    color: '#fff',
    fontWeight: '300',
  },
});
