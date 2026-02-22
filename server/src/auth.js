import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import db from './database.js';

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

export class AuthService {
  // Verify Google OAuth token
  static async verifyGoogleToken(token) {
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: token,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      return {
        googleId: payload['sub'],
        email: payload['email'],
        name: payload['name'],
        picture: payload['picture'],
      };
    } catch (error) {
      throw new Error('Invalid Google token');
    }
  }

  // Login or register user
  static async loginOrRegister(googleData) {
    const stmt = db.prepare('SELECT * FROM users WHERE google_id = ?');
    let user = stmt.get(googleData.googleId);

    if (!user) {
      // New user - create account
      const userId = uuidv4();
      const insert = db.prepare(`
        INSERT INTO users (id, google_id, email, nickname, avatar_path)
        VALUES (?, ?, ?, ?, ?)
      `);
      insert.run(userId, googleData.googleId, googleData.email, googleData.name, googleData.picture);
      
      user = {
        id: userId,
        google_id: googleData.googleId,
        email: googleData.email,
        nickname: googleData.name,
        avatar_path: googleData.picture,
      };
    }

    // Update last seen
    const updateLastSeen = db.prepare('UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE id = ?');
    updateLastSeen.run(user.id);

    return user;
  }

  // Generate JWT token
  static generateToken(userId) {
    const token = jwt.sign(
      { userId, type: 'access' },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    // Store session
    const sessionId = uuidv4();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    
    const insert = db.prepare(`
      INSERT INTO sessions (id, user_id, token, expires_at)
      VALUES (?, ?, ?, ?)
    `);
    insert.run(sessionId, userId, token, expiresAt.toISOString());

    return token;
  }

  // Verify JWT token
  static verifyToken(token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Check if session exists
      const stmt = db.prepare('SELECT * FROM sessions WHERE token = ? AND expires_at > CURRENT_TIMESTAMP');
      const session = stmt.get(token);
      
      if (!session) {
        throw new Error('Invalid session');
      }
      
      return decoded;
    } catch (error) {
      throw new Error('Invalid token');
    }
  }

  // Logout (invalidate session)
  static logout(token) {
    const stmt = db.prepare('DELETE FROM sessions WHERE token = ?');
    stmt.run(token);
  }

  // Get user by ID
  static getUserById(userId) {
    const stmt = db.prepare('SELECT id, google_id, email, nickname, bio, avatar_path, avatar_type, created_at, last_seen, public_key FROM users WHERE id = ?');
    return stmt.get(userId);
  }

  // Get user by Google ID
  static getUserByGoogleId(googleId) {
    const stmt = db.prepare('SELECT * FROM users WHERE google_id = ?');
    return stmt.get(googleId);
  }

  // Update user profile
  static updateProfile(userId, updates) {
    const allowedFields = ['nickname', 'bio', 'avatar_path', 'avatar_type', 'public_key'];
    const fields = [];
    const values = [];

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (fields.length === 0) return;

    values.push(userId);
    const stmt = db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);
  }

  // Search users by nickname
  static searchUsers(query, limit = 20) {
    const stmt = db.prepare(`
      SELECT id, nickname, avatar_path, avatar_type, bio
      FROM users
      WHERE nickname LIKE ?
      LIMIT ?
    `);
    return stmt.all(`%${query}%`, limit);
  }
}

export default AuthService;
