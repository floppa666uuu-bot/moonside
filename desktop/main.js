const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const Store = require('electron-store');

const store = new Store();
let mainWindow;
let splashWindow;

const SERVER_URL = process.env.SERVER_URL || 'http://176.32.37.47:1111';

function createSplashWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  
  splashWindow = new BrowserWindow({
    width,
    height,
    fullscreen: true,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  const splashPath = path.join(__dirname, 'splash.html');
  splashWindow.loadFile(splashPath);

  splashWindow.webContents.on('did-finish-load', () => {
    splashWindow.webContents.send('video-ready');
  });

  splashWindow.on('closed', () => {
    splashWindow = null;
  });
}

function createMainWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  
  mainWindow = new BrowserWindow({
    width,
    height,
    frame: false,
    backgroundColor: '#1e1f22',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  mainWindow.loadFile('index.html');
  
  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.send('server-url', SERVER_URL);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(() => {
  createSplashWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createSplashWindow();
  }
});

// IPC handlers
ipcMain.handle('get-server-url', () => SERVER_URL);

ipcMain.handle('get-stored-token', () => {
  return store.get('auth_token') || null;
});

ipcMain.handle('store-token', (event, token) => {
  store.set('auth_token', token);
  return true;
});

ipcMain.handle('clear-token', () => {
  store.delete('auth_token');
  return true;
});

ipcMain.handle('video-ended', () => {
  if (splashWindow) {
    // Fade out splash
    splashWindow.setOpacity(1);
    const fadeOut = setInterval(() => {
      const opacity = splashWindow.getOpacity() - 0.05;
      if (opacity <= 0) {
        clearInterval(fadeOut);
        splashWindow.close();
        createMainWindow();
      } else {
        splashWindow.setOpacity(opacity);
      }
    }, 50);
  }
});

ipcMain.handle('video-error', () => {
  // Fallback to static splash
  if (splashWindow) {
    splashWindow.webContents.send('use-fallback');
  }
});

// Window controls
ipcMain.on('minimize-window', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('maximize-window', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.on('close-window', () => {
  if (mainWindow) mainWindow.close();
});
