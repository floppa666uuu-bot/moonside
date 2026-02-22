import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { AuthService } from './auth.js';
import { WebSocketService } from './websocket.js';
import db from './database.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const server = createServer(app);

// Middleware
app.use(cors());
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(express.json({ limit: '10mb' }));

// Ensure upload directory exists
const uploadDir = process.env.UPLOAD_PATH || join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 }
});

// Auth middleware
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = AuthService.verifyToken(token);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// ============ ROUTES ============

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Google OAuth
app.post('/auth/google', async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ error: 'Token required' });
    }

    const googleData = await AuthService.verifyGoogleToken(token);
    const user = await AuthService.loginOrRegister(googleData);
    const jwtToken = AuthService.generateToken(user.id);

    res.json({
      token: jwtToken,
      user: {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        avatar_path: user.avatar_path,
        needsProfile: !user.bio,
      }
    });
  } catch (error) {
    console.error('Google auth error:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
});

// Logout
app.post('/auth/logout', authMiddleware, (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  AuthService.logout(token);
  res.json({ success: true });
});

// Get current user
app.get('/user/me', authMiddleware, (req, res) => {
  const user = AuthService.getUserById(req.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  res.json({ user });
});

// Update profile
app.put('/user/me', authMiddleware, (req, res) => {
  const { nickname, bio, public_key } = req.body;
  AuthService.updateProfile(req.userId, { nickname, bio, public_key });
  const user = AuthService.getUserById(req.userId);
  res.json({ user });
});

// Upload avatar
app.post('/user/avatar', authMiddleware, upload.single('avatar'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const isGif = req.file.mimetype === 'image/gif';
  const avatarPath = `/uploads/${req.file.filename}`;
  
  AuthService.updateProfile(req.userId, {
    avatar_path: avatarPath,
    avatar_type: isGif ? 'gif' : 'static'
  });

  res.json({ 
    success: true, 
    avatar_path: avatarPath,
    avatar_type: isGif ? 'gif' : 'static'
  });
});

// Search users
app.get('/users/search', authMiddleware, (req, res) => {
  const { q } = req.query;
  if (!q) {
    return res.status(400).json({ error: 'Query required' });
  }
  const users = AuthService.searchUsers(q);
  res.json({ users });
});

// Get user by ID
app.get('/users/:id', authMiddleware, (req, res) => {
  const user = AuthService.getUserById(req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  res.json({ user });
});

// Create chat (private or group)
app.post('/chats', authMiddleware, (req, res) => {
  const { type, name, description, memberIds } = req.body;
  
  if (type === 'private' && memberIds?.length === 1) {
    // Check if chat already exists
    const existingStmt = db.prepare(`
      SELECT c.id FROM chats c
      JOIN chat_members cm1 ON c.id = cm1.chat_id AND cm1.user_id = ?
      JOIN chat_members cm2 ON c.id = cm2.chat_id AND cm2.user_id = ?
      WHERE c.type = 'private'
    `);
    const existing = existingStmt.get(req.userId, memberIds[0]);
    
    if (existing) {
      return res.json({ chat: { id: existing.id, existing: true } });
    }
  }

  const chatId = require('crypto').randomUUID();
  const insertChat = db.prepare(`
    INSERT INTO chats (id, type, name, description, owner_id)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertChat.run(chatId, type, name, description, req.userId);

  // Add owner as member
  const insertMember = db.prepare(`
    INSERT INTO chat_members (chat_id, user_id, role)
    VALUES (?, ?, ?)
  `);
  insertMember.run(chatId, req.userId, 'owner');

  // Add other members
  if (memberIds) {
    for (const memberId of memberIds) {
      insertMember.run(chatId, memberId, 'member');
    }
  }

  const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(chatId);
  res.json({ chat });
});

// Get user's chats
app.get('/chats', authMiddleware, (req, res) => {
  const chats = db.prepare(`
    SELECT c.*, cm.role, u.nickname as owner_nickname, u.avatar_path as owner_avatar
    FROM chats c
    JOIN chat_members cm ON c.id = cm.chat_id
    LEFT JOIN users u ON c.owner_id = u.id
    WHERE cm.user_id = ?
    ORDER BY c.created_at DESC
  `).all(req.userId);

  res.json({ chats });
});

// Get chat messages
app.get('/chats/:id/messages', authMiddleware, (req, res) => {
  const { limit = 50, before } = req.query;
  
  let query = `
    SELECT m.*, u.nickname as sender_nickname, u.avatar_path as sender_avatar, u.avatar_type as sender_avatar_type
    FROM messages m
    JOIN users u ON m.sender_id = u.id
    WHERE m.chat_id = ?
  `;
  const params = [req.params.id];

  if (before) {
    query += ' AND m.created_at < ?';
    params.push(before);
  }

  query += ' ORDER BY m.created_at DESC LIMIT ?';
  params.push(parseInt(limit));

  const messages = db.prepare(query).all(...params);
  res.json({ messages: messages.reverse() });
});

// Send message (REST endpoint, WebSocket is preferred)
app.post('/chats/:id/messages', authMiddleware, (req, res) => {
  const { content, encryptedContent, type = 'text', replyTo } = req.body;
  const messageId = require('crypto').randomUUID();
  
  db.prepare(`
    INSERT INTO messages (id, chat_id, sender_id, content, encrypted_content, type, reply_to)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(messageId, req.params.id, req.userId, content, encryptedContent, type, replyTo);

  res.json({ success: true, messageId });
});

// Add reaction
app.post('/messages/:id/reactions', authMiddleware, (req, res) => {
  const { emoji } = req.body;
  const reactionId = require('crypto').randomUUID();
  
  db.prepare(`
    INSERT OR REPLACE INTO reactions (id, message_id, user_id, emoji)
    VALUES (?, ?, ?, ?)
  `).run(reactionId, req.params.id, req.userId, emoji);

  res.json({ success: true });
});

// Remove reaction
app.delete('/messages/:id/reactions/:emoji', authMiddleware, (req, res) => {
  db.prepare('DELETE FROM reactions WHERE message_id = ? AND user_id = ? AND emoji = ?')
    .run(req.params.id, req.userId, req.params.emoji);

  res.json({ success: true });
});

// Create channel
app.post('/channels', authMiddleware, (req, res) => {
  const { name, description, isPrivate } = req.body;
  const channelId = require('crypto').randomUUID();
  
  db.prepare(`
    INSERT INTO chats (id, type, name, description, owner_id)
    VALUES (?, 'channel', ?, ?, ?)
  `).run(channelId, name, description, req.userId);

  db.prepare('INSERT INTO chat_members (chat_id, user_id, role) VALUES (?, ?, ?)')
    .run(channelId, req.userId, 'owner');

  res.json({ success: true, channelId });
});

// Subscribe to channel
app.post('/channels/:id/subscribe', authMiddleware, (req, res) => {
  db.prepare('INSERT OR IGNORE INTO channel_subscribers (channel_id, user_id) VALUES (?, ?)')
    .run(req.params.id, req.userId);

  res.json({ success: true });
});

// Create invite link
app.post('/chats/:id/invite', authMiddleware, (req, res) => {
  const { expiresAt, maxUses } = req.body;
  const inviteId = require('crypto').randomUUID();
  const code = Math.random().toString(36).substring(2, 10);
  
  db.prepare(`
    INSERT INTO invite_links (id, chat_id, code, created_by, expires_at, max_uses)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(inviteId, req.params.id, code, req.userId, expiresAt, maxUses);

  res.json({ inviteCode: code });
});

// Join via invite
app.post('/invite/:code', authMiddleware, (req, res) => {
  const invite = db.prepare('SELECT * FROM invite_links WHERE code = ?').get(req.params.code);
  
  if (!invite) {
    return res.status(404).json({ error: 'Invite not found' });
  }

  if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
    return res.status(400).json({ error: 'Invite expired' });
  }

  if (invite.max_uses && invite.uses >= invite.max_uses) {
    return res.status(400).json({ error: 'Invite max uses reached' });
  }

  // Add user to chat
  db.prepare('INSERT OR IGNORE INTO chat_members (chat_id, user_id) VALUES (?, ?)')
    .run(invite.chat_id, req.userId);

  // Update uses
  db.prepare('UPDATE invite_links SET uses = uses + 1 WHERE id = ?').run(invite.id);

  res.json({ success: true, chatId: invite.chat_id });
});

// File upload
app.post('/upload', authMiddleware, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  res.json({
    success: true,
    url: `/uploads/${req.file.filename}`,
    filename: req.file.originalname,
    size: req.file.size,
  });
});

// Serve uploaded files
app.use('/uploads', express.static(uploadDir));

// Start server
const PORT = process.env.PORT || 1111;
const HOST = process.env.HOST || '0.0.0.0';

server.listen(PORT, HOST, () => {
  console.log(`🌙 Moonside Server running on ${HOST}:${PORT}`);
  console.log(`📡 Public address: ${process.env.PUBLIC_IP}:${process.env.PUBLIC_PORT}`);
  console.log(`🔌 WebSocket: ws://${process.env.PUBLIC_IP}:${process.env.PUBLIC_PORT}/ws`);
});

// Initialize WebSocket
const wsService = new WebSocketService(server);

export default app;
