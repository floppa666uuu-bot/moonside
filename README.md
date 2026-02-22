# 🌙 Moonside Messenger

**Secure. Private. Self-hosted.**

A full-featured messenger application with end-to-end encryption, designed for self-hosting on your own infrastructure.

![Moonside Banner](./image/logo.png)

## Features

### 🔒 Security & Privacy
- **End-to-End Encryption** using libsodium (Signal Protocol-inspired)
- **Self-hosted** - your data stays on your server
- **JWT-based authentication** with Google OAuth 2.0
- **No cloud dependencies** (except Google OAuth)

### 💬 Messaging
- Real-time messaging via WebSockets
- Private messages, group chats (up to 25 members), and channels
- Message reactions with emoji
- Stickers support
- Read receipts
- Typing indicators
- Online/Offline status

### 📞 Voice & Video Calls
- 1-on-1 voice and video calls via WebRTC
- Group voice calls (up to 25 participants)
- Voice-activated GIF avatars (animates when speaking)

### 👥 Social Features
- User profiles with customizable avatars (static or GIF)
- Group chats with admin roles
- Broadcast channels
- Invite links
- User search

### 🎨 Design
- Discord-inspired dark mode UI
- Smooth animations and transitions
- Responsive design for desktop and mobile
- Customizable themes

---

## Project Structure

```
moonside/
├── server/           # Backend server (Node.js + Express + WebSocket)
│   ├── src/
│   │   ├── index.js       # Main server entry
│   │   ├── database.js    # SQLite database setup
│   │   ├── auth.js        # Authentication (Google OAuth + JWT)
│   │   ├── encryption.js  # E2E encryption (libsodium)
│   │   └── websocket.js   # WebSocket message handling
│   ├── data/              # SQLite database storage
│   ├── uploads/           # User uploads (avatars, files)
│   ├── .env.example       # Environment variables template
│   ├── package.json
│   └── start.bat / start.sh
│
├── desktop/          # Desktop app (Electron)
│   ├── main.js            # Electron main process
│   ├── preload.js         # Preload script
│   ├── index.html         # Main UI
│   ├── splash.html        # Video splash screen
│   └── package.json
│
├── mobile/           # Mobile app (React Native)
│   ├── App.js
│   ├── src/
│   │   ├── screens/       # App screens
│   │   ├── components/    # Reusable components
│   │   └── services/      # API services
│   ├── android/           # Android project
│   └── package.json
│
├── image/            # Assets
│   ├── logo.png           # App logo
│   └── заставка.mp4       # Desktop splash video
│
├── install.ps1       # Windows one-click installer
└── README.md
```

---

## Quick Start

### Prerequisites

- **Node.js** 18+ (https://nodejs.org/)
- **npm** or **bun**
- **Android Studio** (for mobile build)
- **Git**

### 1. Server Setup

```bash
cd server

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your settings

# Start the server
npm start
# Or on Windows: start.bat
# Or on Linux/Mac: ./start.sh
```

The server will start on `http://0.0.0.0:1111` with public address `176.32.37.47:1111`.

### 2. Desktop App Installation (Windows)

**One-click install:**
```powershell
irm https://raw.githubusercontent.com/YOUR_REPO/main/install.ps1 | iex
```

**Manual install:**
```bash
cd desktop

# Install dependencies
npm install

# Build the app
npm run build

# Or run in development mode
npm start
```

### 3. Mobile App (Android APK)

```bash
cd mobile

# Install dependencies
npm install

# Build APK
cd android
./gradlew assembleRelease

# The APK will be at: android/app/build/outputs/apk/release/app-release.apk
```

---

## Configuration

### Environment Variables (.env)

```env
# Server Configuration
PORT=1111
HOST=0.0.0.0
PUBLIC_IP=176.32.37.47
PUBLIC_PORT=1111

# Google OAuth 2.0
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://176.32.37.47:1111/auth/google/callback

# JWT Secret (generate a strong random string)
JWT_SECRET=your-super-secret-jwt-key-change-this

# Database
DATABASE_PATH=./data/moonside.db

# File Uploads
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760

# Encryption
ENCRYPTION_KEY=your-32-byte-encryption-key-here
```

### Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable **Google+ API**
4. Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
5. Set **Authorized redirect URI** to `http://176.32.37.47:1111/auth/google/callback`
6. Copy **Client ID** and **Client Secret** to your `.env` file

---

## WireGuard Configuration

To expose your server on `176.32.37.47:1111`:

### Server-side WireGuard Config

```ini
# /etc/wireguard/wg0.conf
[Interface]
Address = 176.32.37.47/24
ListenPort = 51820
PrivateKey = <server-private-key>

# Port forwarding to local server
PostUp = iptables -t nat -A PREROUTING -i wg0 -p tcp --dport 1111 -j DNAT --to-destination 127.0.0.1:1111
PostDown = iptables -t nat -D PREROUTING -i wg0 -p tcp --dport 1111 -j DNAT --to-destination 127.0.0.1:1111
```

### Client-side Config

```ini
[Interface]
Address = 10.0.0.2/24
PrivateKey = <client-private-key>

[Peer]
PublicKey = <server-public-key>
Endpoint = your-server-ip:51820
AllowedIPs = 0.0.0.0/0
```

---

## API Reference

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/google` | Login/Register with Google token |
| POST | `/auth/logout` | Logout (invalidate session) |
| GET | `/user/me` | Get current user |
| PUT | `/user/me` | Update profile |
| POST | `/user/avatar` | Upload avatar |

### Chats

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/chats` | Get user's chats |
| POST | `/chats` | Create new chat |
| GET | `/chats/:id/messages` | Get chat messages |
| POST | `/chats/:id/messages` | Send message |

### Messages

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/messages/:id/reactions` | Add reaction |
| DELETE | `/messages/:id/reactions/:emoji` | Remove reaction |

### Channels

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/channels` | Create channel |
| POST | `/channels/:id/subscribe` | Subscribe to channel |

### Invites

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/chats/:id/invite` | Create invite link |
| POST | `/invite/:code` | Join via invite code |

### WebSocket Events

**Client → Server:**
- `auth` - Authenticate with JWT token
- `message` - Send message
- `typing` - Typing indicator
- `read` - Read receipt
- `reaction` - Add/remove reaction
- `voice_state` - Voice chat state
- `call` - Initiate call

**Server → Client:**
- `auth_success` - Authentication successful
- `auth_error` - Authentication failed
- `new_message` - New message received
- `typing` - User typing status
- `read_receipt` - Message read
- `reaction` - Reaction update
- `voice_state` - Voice state update
- `incoming_call` - Incoming call notification
- `presence_update` - User presence change

---

## Development

### Running in Development

**Server:**
```bash
cd server
npm run dev
```

**Desktop:**
```bash
cd desktop
npm start
```

**Mobile:**
```bash
cd mobile
npm start
# In another terminal:
npm run android
```

### Building for Production

**Server:**
```bash
cd server
npm install --production
```

**Desktop:**
```bash
cd desktop
npm run build
```

**Mobile:**
```bash
cd mobile
cd android
./gradlew assembleRelease
```

---

## Troubleshooting

### Server won't start
- Check if port 1111 is available
- Verify `.env` file exists and is configured
- Check Node.js version (18+ required)

### Can't connect to server
- Ensure WireGuard is running
- Check firewall rules for port 1111
- Verify `PUBLIC_IP` in `.env` matches your WireGuard IP

### Google OAuth not working
- Verify redirect URI matches exactly
- Check Client ID and Secret in `.env`
- Ensure Google+ API is enabled

### APK build fails
- Install Android SDK and NDK
- Set `ANDROID_HOME` environment variable
- Run `cd android && ./gradlew clean`

---

## Security Considerations

1. **Change default secrets**: Generate new `JWT_SECRET` and `ENCRYPTION_KEY`
2. **Use HTTPS**: Deploy behind a reverse proxy (nginx) with TLS
3. **Firewall**: Only expose necessary ports
4. **Regular updates**: Keep dependencies updated
5. **Backups**: Regularly backup `server/data/` directory

---

## License

MIT License - See LICENSE file for details.

---

## Support

- **Documentation**: This README
- **Issues**: GitHub Issues
- **Discord**: [Join our server](#)

---

Built with ❤️ for privacy and self-hosting.
