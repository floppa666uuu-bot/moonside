import { WebSocketServer } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import db from './database.js';
import { AuthService } from './auth.js';
import { EncryptionService } from './encryption.js';

// Store active connections
const users = new Map(); // userId -> Set of websockets
const userStatus = new Map(); // userId -> status

export class WebSocketService {
  constructor(server) {
    this.wss = new WebSocketServer({ server, path: '/ws' });
    this.setupHandlers();
  }

  setupHandlers() {
    this.wss.on('connection', (ws, req) => {
      let userId = null;

      ws.on('message', async (data) => {
        try {
          const message = JSON.parse(data.toString());
          await this.handleMessage(ws, message, (id) => { userId = id; });
        } catch (error) {
          console.error('WebSocket message error:', error);
          this.send(ws, { type: 'error', message: 'Invalid message format' });
        }
      });

      ws.on('close', () => {
        if (userId) {
          const userSockets = users.get(userId);
          if (userSockets) {
            userSockets.delete(ws);
            if (userSockets.size === 0) {
              users.delete(userId);
              this.broadcastPresence(userId, 'offline');
            }
          }
        }
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
      });
    });
  }

  async handleMessage(ws, message, setUserId) {
    const { type, payload } = message;

    switch (type) {
      case 'auth':
        await this.handleAuth(ws, payload, setUserId);
        break;
      case 'message':
        await this.handleMessageSend(ws, payload);
        break;
      case 'typing':
        this.handleTyping(ws, payload);
        break;
      case 'read':
        this.handleReadReceipt(ws, payload);
        break;
      case 'reaction':
        this.handleReaction(ws, payload);
        break;
      case 'voice_state':
        this.handleVoiceState(ws, payload);
        break;
      case 'call':
        this.handleCall(ws, payload);
        break;
      case 'presence':
        this.handlePresenceRequest(ws);
        break;
      default:
        this.send(ws, { type: 'error', message: 'Unknown message type' });
    }
  }

  async handleAuth(ws, payload, setUserId) {
    const { token } = payload;
    
    try {
      const decoded = AuthService.verifyToken(token);
      const userId = decoded.userId;

      if (!users.has(userId)) {
        users.set(userId, new Set());
      }
      users.get(userId).add(ws);
      setUserId(userId);

      userStatus.set(userId, 'online');
      
      this.send(ws, { type: 'auth_success', payload: { userId } });
      
      // Send user's chats and unread messages
      this.sendUserChats(ws, userId);
      
      // Broadcast online status
      this.broadcastPresence(userId, 'online');
    } catch (error) {
      this.send(ws, { type: 'auth_error', message: 'Authentication failed' });
    }
  }

  async handleMessageSend(ws, payload) {
    const senderId = this.getUserIdFromWs(ws);
    if (!senderId) return;

    const { chatId, content, encryptedContent, type = 'text', replyTo } = payload;

    // Verify user is member of chat
    const memberStmt = db.prepare('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?');
    const member = memberStmt.get(chatId, senderId);
    if (!member) {
      this.send(ws, { type: 'error', message: 'Not a member of this chat' });
      return;
    }

    const messageId = uuidv4();
    const insert = db.prepare(`
      INSERT INTO messages (id, chat_id, sender_id, content, encrypted_content, type, reply_to)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insert.run(messageId, chatId, senderId, content, encryptedContent, type, replyTo);

    // Get sender info
    const sender = AuthService.getUserById(senderId);
    
    const messageData = {
      type: 'new_message',
      payload: {
        id: messageId,
        chatId,
        senderId,
        sender: {
          id: sender.id,
          nickname: sender.nickname,
          avatar_path: sender.avatar_path,
          avatar_type: sender.avatar_type,
        },
        content,
        encryptedContent,
        type,
        replyTo,
        createdAt: new Date().toISOString(),
      }
    };

    // Send to all chat members
    this.broadcastToChat(chatId, messageData, senderId);
  }

  handleTyping(ws, payload) {
    const senderId = this.getUserIdFromWs(ws);
    if (!senderId) return;

    const { chatId, isTyping } = payload;
    const sender = AuthService.getUserById(senderId);

    this.broadcastToChat(chatId, {
      type: 'typing',
      payload: {
        userId: senderId,
        nickname: sender.nickname,
        isTyping,
      }
    }, senderId);
  }

  handleReadReceipt(ws, payload) {
    const userId = this.getUserIdFromWs(ws);
    if (!userId) return;

    const { messageId } = payload;

    // Store read receipt
    const insert = db.prepare(`
      INSERT OR REPLACE INTO read_receipts (message_id, user_id, read_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
    `);
    insert.run(messageId, userId);

    // Get message info
    const msgStmt = db.prepare('SELECT chat_id FROM messages WHERE id = ?');
    const msg = msgStmt.get(messageId);
    if (!msg) return;

    this.broadcastToChat(msg.chat_id, {
      type: 'read_receipt',
      payload: { messageId, userId }
    }, userId);
  }

  handleReaction(ws, payload) {
    const userId = this.getUserIdFromWs(ws);
    if (!userId) return;

    const { messageId, emoji, remove } = payload;

    if (remove) {
      const stmt = db.prepare('DELETE FROM reactions WHERE message_id = ? AND user_id = ? AND emoji = ?');
      stmt.run(messageId, userId, emoji);
    } else {
      const reactionId = uuidv4();
      const insert = db.prepare(`
        INSERT OR REPLACE INTO reactions (id, message_id, user_id, emoji)
        VALUES (?, ?, ?, ?)
      `);
      insert.run(reactionId, messageId, userId, emoji);
    }

    // Get message info
    const msgStmt = db.prepare('SELECT chat_id FROM messages WHERE id = ?');
    const msg = msgStmt.get(messageId);
    if (!msg) return;

    this.broadcastToChat(msg.chat_id, {
      type: 'reaction',
      payload: { messageId, userId, emoji, remove }
    }, userId);
  }

  handleVoiceState(ws, payload) {
    const userId = this.getUserIdFromWs(ws);
    if (!userId) return;

    const { chatId, isSpeaking } = payload;

    this.broadcastToChat(chatId, {
      type: 'voice_state',
      payload: { userId, isSpeaking }
    }, userId);
  }

  handleCall(ws, payload) {
    const callerId = this.getUserIdFromWs(ws);
    if (!callerId) return;

    const { type: callType, targets, chatId } = payload;

    // Forward call signal to targets
    for (const targetId of targets) {
      const targetSockets = users.get(targetId);
      if (targetSockets) {
        const signal = {
          type: 'incoming_call',
          payload: {
            callerId,
            callType,
            chatId,
          }
        };
        targetSockets.forEach(socket => this.send(socket, signal));
      }
    }
  }

  handlePresenceRequest(ws) {
    const userId = this.getUserIdFromWs(ws);
    if (!userId) return;

    // Send status of all online users
    const onlineUsers = [];
    userStatus.forEach((status, uid) => {
      if (status === 'online') {
        const user = AuthService.getUserById(uid);
        if (user) {
          onlineUsers.push({
            id: user.id,
            status: 'online',
          });
        }
      }
    });

    this.send(ws, {
      type: 'presence_update',
      payload: { users: onlineUsers }
    });
  }

  // Helper methods
  getUserIdFromWs(ws) {
    for (const [userId, sockets] of users.entries()) {
      if (sockets.has(ws)) return userId;
    }
    return null;
  }

  sendUserChats(ws, userId) {
    const chatsStmt = db.prepare(`
      SELECT c.*, cm.role, u.nickname as owner_nickname
      FROM chats c
      JOIN chat_members cm ON c.id = cm.chat_id
      LEFT JOIN users u ON c.owner_id = u.id
      WHERE cm.user_id = ?
    `);
    const chats = chatsStmt.all(userId);

    const messagesStmt = db.prepare(`
      SELECT m.*, u.nickname as sender_nickname, u.avatar_path as sender_avatar
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.chat_id = ?
      ORDER BY m.created_at DESC
      LIMIT 50
    `);

    const chatsWithMessages = chats.map(chat => {
      const messages = messagesStmt.all(chat.id).reverse();
      return { ...chat, messages };
    });

    this.send(ws, {
      type: 'chats',
      payload: chatsWithMessages
    });
  }

  broadcastToChat(chatId, message, excludeUserId = null) {
    const membersStmt = db.prepare('SELECT user_id FROM chat_members WHERE chat_id = ?');
    const members = membersStmt.all(chatId);

    for (const { user_id } of members) {
      if (user_id === excludeUserId) continue;
      
      const sockets = users.get(user_id);
      if (sockets) {
        sockets.forEach(socket => this.send(socket, message));
      }
    }
  }

  broadcastPresence(userId, status) {
    const user = AuthService.getUserById(userId);
    if (!user) return;

    // Get all chats this user is in
    const chatsStmt = db.prepare('SELECT chat_id FROM chat_members WHERE user_id = ?');
    const chats = chatsStmt.all(userId);

    const presenceMessage = {
      type: 'presence_update',
      payload: {
        users: [{
          id: user.id,
          status,
          lastSeen: status === 'offline' ? new Date().toISOString() : null,
        }]
      }
    };

    for (const { chat_id } of chats) {
      this.broadcastToChat(chat_id, presenceMessage);
    }
  }

  send(ws, message) {
    if (ws.readyState === 1) {
      ws.send(JSON.stringify(message));
    }
  }

  // Get online users in a chat
  getOnlineUsers(chatId) {
    const membersStmt = db.prepare('SELECT user_id FROM chat_members WHERE chat_id = ?', chatId);
    const members = membersStmt.all(chatId);
    return members.filter(m => userStatus.get(m.user_id) === 'online').map(m => m.user_id);
  }
}

export default WebSocketService;
