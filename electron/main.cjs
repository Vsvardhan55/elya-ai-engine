// @license Apache-2.0
// ELYA AI Desktop Shell - Cross-platform (Windows & macOS)
const { app, BrowserWindow, globalShortcut, Tray, Menu, ipcMain, shell } = require('electron');
const path = require('path');

let mainWindow = null;
let tray = null;

const isDev = process.env.NODE_ENV !== 'production';
const APP_URL = process.env.APP_URL || 'http://localhost:3000';

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#080a10',
    title: 'ELYA AI - Elf Companion & Local LLM Platform',
    icon: path.join(__dirname, '..', 'public', 'assets', 'aistudio', 'c5cdd587-fd43-48ae-af48-dc9a543199d0_7b41f465.png'),
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    frame: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  // Load URL
  mainWindow.loadURL(APP_URL);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Handle external links safely in system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function setupTray() {
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open ELYA AI',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    {
      label: 'New Chat Session',
      click: () => {
        if (mainWindow) {
          mainWindow.webContents.send('elya:new-chat');
          mainWindow.show();
        }
      },
    },
    {
      label: 'Activate Voice Mode (Hey Elya)',
      click: () => {
        if (mainWindow) {
          mainWindow.webContents.send('elya:toggle-voice');
          mainWindow.show();
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Quit ELYA AI',
      click: () => app.quit(),
    },
  ]);

  // If tray icon is available
  try {
    tray = new Tray(path.join(__dirname, '..', 'public', 'assets', 'aistudio', 'c5cdd587-fd43-48ae-af48-dc9a543199d0_7b41f465.png'));
    tray.setToolTip('ELYA AI - Elf Companion');
    tray.setContextMenu(contextMenu);
    tray.on('click', () => {
      if (mainWindow) {
        mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show();
      }
    });
  } catch {
    // Graceful fallback if icon file is pending
  }
}

app.whenReady().then(() => {
  createWindow();
  setupTray();

  // Register Global Summon Shortcut: Ctrl+Shift+E or Cmd+Shift+E
  globalShortcut.register('CommandOrControl+Shift+E', () => {
    if (mainWindow) {
      if (mainWindow.isVisible() && mainWindow.isFocused()) {
        mainWindow.hide();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    }
  });

  // IPC Handlers
  ipcMain.handle('elya:get-platform', () => process.platform);
  ipcMain.handle('elya:get-version', () => app.getVersion());

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
