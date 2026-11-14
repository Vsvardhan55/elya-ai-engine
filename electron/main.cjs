// @license Apache-2.0
// ELYA AI Desktop Shell - Windows & Cross-Platform Production Launcher
const { app, BrowserWindow, globalShortcut, Tray, Menu, ipcMain, shell, dialog, utilityProcess } = require('electron');
const path = require('path');
const fs = require('fs');
const net = require('net');
const http = require('http');
const { spawn } = require('child_process');

let mainWindow = null;
let tray = null;
let backendProcess = null;
let voiceProcess = null;
let activeServerUrl = null;
let ownsBackend = false;
let isQuitting = false;
let voiceStatus = {
  running: false,
  reason: 'Not started',
  pid: null,
};

const isProdRuntime =
  app.isPackaged ||
  process.argv.includes('--prod') ||
  process.env.NODE_ENV === 'production';

// Ensure single instance so double-clicking desktop shortcut never spawns duplicate servers
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function getIconPath() {
  const appRoot = app.getAppPath();
  const candidates = process.platform === 'win32'
    ? [
        path.join(appRoot, 'build', 'icon.ico'),
        path.join(process.resourcesPath || '', 'icon.ico'),
        path.join(appRoot, 'public', 'assets', 'aistudio', 'c5cdd587-fd43-48ae-af48-dc9a543199d0_7b41f465.png'),
      ]
    : [
        path.join(appRoot, 'build', 'icon.png'),
        path.join(appRoot, 'public', 'assets', 'aistudio', 'c5cdd587-fd43-48ae-af48-dc9a543199d0_7b41f465.png'),
      ];

  return candidates.find(p => p && fs.existsSync(p));
}

function findEnvFile() {
  const candidates = [
    path.join(app.getPath('userData'), '.env'),
    path.join(path.dirname(process.execPath), '.env'),
    path.join(app.getAppPath(), '.env'),
    path.join(process.cwd(), '.env'),
  ];
  return candidates.find(p => fs.existsSync(p));
}

function isPortAvailable(port, host = '127.0.0.1') {
  return new Promise(resolve => {
    const tester = net.createServer();
    tester.once('error', () => resolve(false));
    tester.once('listening', () => {
      tester.close(() => resolve(true));
    });
    tester.listen(port, host);
  });
}

function getEphemeralPort(host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.once('listening', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 3000;
      server.close(() => resolve(port));
    });
    server.listen(0, host);
  });
}

function probeHealth(url, timeoutMs = 1000) {
  return new Promise(resolve => {
    const req = http.get(`${url}/api/system/health`, { timeout: timeoutMs }, res => {
      let body = '';
      res.on('data', chunk => {
        body += chunk;
      });
      res.on('end', () => {
        if (res.statusCode === 200 && body.includes('ELYA AI Platform')) {
          resolve(true);
        } else {
          resolve(false);
        }
      });
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForBackend(url, timeoutMs = 20000, getEarlyExitError) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (getEarlyExitError) {
      const exitErr = getEarlyExitError();
      if (exitErr) throw new Error(exitErr);
    }
    const ok = await probeHealth(url, 800);
    if (ok) return;
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for ELYA AI backend at ${url}`);
}

async function resolveBackendPort() {
  const preferredPort = parseInt(process.env.ELYA_PORT || '3000', 10);
  if (await isPortAvailable(preferredPort, '127.0.0.1')) {
    return preferredPort;
  }
  return getEphemeralPort('127.0.0.1');
}

async function startBackend() {
  // In development mode, reuse already-running dev server on 3000 if healthy
  if (!isProdRuntime) {
    const devUrl = process.env.APP_URL || 'http://127.0.0.1:3000';
    const alreadyHealthy = await probeHealth(devUrl, 700);
    if (alreadyHealthy) {
      ownsBackend = false;
      activeServerUrl = devUrl;
      return devUrl;
    }
  }

  const appRoot = app.getAppPath();
  const port = await resolveBackendPort();
  const serverUrl = `http://127.0.0.1:${port}`;
  const dataDir = isProdRuntime
    ? path.join(app.getPath('userData'), 'data')
    : path.join(appRoot, 'data');

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const unpackedDistDir = app.isPackaged
    ? path.join(process.resourcesPath, 'app.asar.unpacked', 'dist')
    : path.join(appRoot, 'dist');

  const envFile = findEnvFile();
  const backendEnv = {
    ...process.env,
    NODE_ENV: isProdRuntime ? 'production' : 'development',
    ELYA_ELECTRON: '1',
    ELYA_PORT: String(port),
    PORT: String(port),
    ELYA_DATA_DIR: dataDir,
    ELYA_DIST_DIR: unpackedDistDir,
    ...(envFile ? { ELYA_ENV_PATH: envFile } : {}),
  };

  let earlyExitError = null;
  let recentLogs = '';

  if (isProdRuntime) {
    const cjsEntry = path.join(unpackedDistDir, 'server.cjs');
    const esmEntry = path.join(unpackedDistDir, 'server.js');
    const fallbackAsarEntry = path.join(appRoot, 'dist', 'server.js');
    const serverEntry = fs.existsSync(cjsEntry)
      ? cjsEntry
      : fs.existsSync(esmEntry)
        ? esmEntry
        : fallbackAsarEntry;

    if (!fs.existsSync(serverEntry)) {
      throw new Error(
        `Production backend bundle not found at:\n${serverEntry}\n\nPlease run "npm run build" before launching or packaging.`
      );
    }

    ownsBackend = true;
    // utilityProcess.fork runs Node.js inside Electron with zero external Node.js installation required
    const child = utilityProcess.fork(serverEntry, ['--port', String(port), '--host', '127.0.0.1'], {
      env: backendEnv,
      cwd: app.getPath('userData'),
      stdio: 'pipe',
      serviceName: 'ELYA AI Backend',
    });

    child.stdout?.on('data', chunk => {
      recentLogs = (recentLogs + chunk.toString()).slice(-4000);
    });
    child.stderr?.on('data', chunk => {
      recentLogs = (recentLogs + chunk.toString()).slice(-4000);
    });
    child.on('exit', code => {
      if (!isQuitting && code !== 0) {
        earlyExitError = `Backend process exited unexpectedly (code ${code}).\n${recentLogs}`;
      }
      backendProcess = null;
    });

    backendProcess = child;
  } else {
    const tsxCli = path.join(appRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs');
    const serverTs = path.join(appRoot, 'server.ts');
    if (!fs.existsSync(tsxCli) || !fs.existsSync(serverTs)) {
      throw new Error(`Development server files missing (${serverTs}). Run "npm install" first.`);
    }

    ownsBackend = true;
    const child = spawn(
      process.execPath,
      [tsxCli, serverTs, '--port', String(port), '--host', '127.0.0.1'],
      {
        env: { ...backendEnv, ELECTRON_RUN_AS_NODE: '1' },
        cwd: appRoot,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      }
    );

    child.stdout?.on('data', chunk => {
      recentLogs = (recentLogs + chunk.toString()).slice(-4000);
    });
    child.stderr?.on('data', chunk => {
      recentLogs = (recentLogs + chunk.toString()).slice(-4000);
    });
    child.on('exit', code => {
      if (!isQuitting && code !== 0) {
        earlyExitError = `Development backend exited unexpectedly (code ${code}).\n${recentLogs}`;
      }
      backendProcess = null;
    });

    backendProcess = child;
  }

  await waitForBackend(serverUrl, 20000, () => earlyExitError);
  activeServerUrl = serverUrl;
  return serverUrl;
}

function resolveVoiceServiceDir() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'voice_service');
  }
  return path.join(app.getAppPath(), 'voice_service');
}

function findPythonExecutable(voiceDir) {
  if (process.env.ELYA_PYTHON_PATH && fs.existsSync(process.env.ELYA_PYTHON_PATH)) {
    return { command: process.env.ELYA_PYTHON_PATH, prefixArgs: [] };
  }

  const isWin = process.platform === 'win32';
  const appRoot = app.getAppPath();
  const venvRelPaths = isWin
    ? ['Scripts/python.exe']
    : ['bin/python', 'bin/python3'];

  const searchDirs = [
    path.join(voiceDir, 'venv'),
    path.join(voiceDir, '.venv'),
    path.join(appRoot, 'venv'),
    path.join(appRoot, '.venv'),
  ];

  for (const base of searchDirs) {
    for (const rel of venvRelPaths) {
      const candidate = path.join(base, rel);
      if (fs.existsSync(candidate)) {
        return { command: candidate, prefixArgs: [] };
      }
    }
  }

  if (isWin) {
    return { command: 'py', prefixArgs: ['-3'] };
  }
  return { command: 'python3', prefixArgs: [] };
}

function checkCommandExists(command, args) {
  return new Promise(resolve => {
    try {
      const probe = spawn(command, args, {
        stdio: 'ignore',
        windowsHide: true,
      });
      probe.on('error', () => resolve(false));
      probe.on('exit', code => resolve(code === 0));
    } catch {
      resolve(false);
    }
  });
}

async function startVoiceService(serverUrl) {
  if (voiceProcess) return voiceStatus;

  const voiceDir = resolveVoiceServiceDir();
  const bundledExe = path.join(voiceDir, process.platform === 'win32' ? 'elya_voice.exe' : 'elya_voice');
  const scriptPath = path.join(voiceDir, 'elya_voice.py');

  // Option 1: Standalone bundled Python binary (if PyInstaller bundle exists)
  if (fs.existsSync(bundledExe)) {
    const child = spawn(bundledExe, ['--server', serverUrl], {
      cwd: voiceDir,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    attachVoiceLifecycle(child);
    return voiceStatus;
  }

  if (!fs.existsSync(scriptPath)) {
    voiceStatus = { running: false, reason: 'voice_service/elya_voice.py not found', pid: null };
    return voiceStatus;
  }

  // Option 2: Project-local venv or system Python
  let pythonSpec = findPythonExecutable(voiceDir);
  let hasDeps = await checkCommandExists(pythonSpec.command, [
    ...pythonSpec.prefixArgs,
    '-c',
    'import numpy, sounddevice, pyttsx3, requests',
  ]);

  if (!hasDeps && process.platform === 'win32' && pythonSpec.command === 'py') {
    pythonSpec = { command: 'python', prefixArgs: [] };
    hasDeps = await checkCommandExists(pythonSpec.command, [
      '-c',
      'import numpy, sounddevice, pyttsx3, requests',
    ]);
  }

  if (!hasDeps) {
    voiceStatus = {
      running: false,
      reason: 'Optional Python voice dependencies unavailable; using built-in browser voice engine',
      pid: null,
    };
    console.log(`[ELYA Voice] ${voiceStatus.reason}`);
    return voiceStatus;
  }

  const child = spawn(
    pythonSpec.command,
    [...pythonSpec.prefixArgs, scriptPath, '--server', serverUrl],
    {
      cwd: voiceDir,
      env: { ...process.env, ELYA_SERVER_URL: serverUrl },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    }
  );
  attachVoiceLifecycle(child);
  return voiceStatus;
}

function attachVoiceLifecycle(child) {
  voiceProcess = child;
  voiceStatus = {
    running: true,
    reason: 'Running',
    pid: child.pid || null,
  };

  child.on('error', err => {
    voiceStatus = { running: false, reason: err.message, pid: null };
    voiceProcess = null;
  });

  child.on('exit', code => {
    voiceStatus = {
      running: false,
      reason: code === 0 ? 'Stopped' : `Exited with code ${code}`,
      pid: null,
    };
    voiceProcess = null;
  });
}

function killProcessTree(proc) {
  if (!proc) return;
  try {
    if (typeof proc.kill === 'function') {
      proc.kill();
    }
    if (process.platform === 'win32' && proc.pid) {
      spawn('taskkill', ['/PID', String(proc.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      });
    }
  } catch {
    // Ignore errors during shutdown
  }
}

function stopChildProcesses() {
  if (voiceProcess) {
    killProcessTree(voiceProcess);
    voiceProcess = null;
    voiceStatus = { running: false, reason: 'Stopped', pid: null };
  }
  if (backendProcess && ownsBackend) {
    killProcessTree(backendProcess);
    backendProcess = null;
  }
}

function createWindow(targetUrl) {
  const iconPath = getIconPath();

  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#060d18',
    title: 'ELYA AI - Cute Elf Companion & Local LLM Platform',
    ...(iconPath ? { icon: iconPath } : {}),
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

  mainWindow.loadURL(targetUrl);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Handle external links safely in system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function setupTray() {
  const iconPath = getIconPath();
  if (!iconPath) return;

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
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  try {
    tray = new Tray(iconPath);
    tray.setToolTip('ELYA AI - Elf Companion');
    tray.setContextMenu(contextMenu);
    tray.on('click', () => {
      if (mainWindow) {
        mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show();
      }
    });
  } catch {
    // Graceful fallback if tray creation is unsupported
  }
}

if (gotTheLock) {
  app.whenReady().then(async () => {
    try {
      const serverUrl = await startBackend();
      createWindow(serverUrl);
      setupTray();

      // Start optional Python voice service asynchronously without blocking UI launch
      startVoiceService(serverUrl).catch(() => {});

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

      ipcMain.handle('elya:get-platform', () => process.platform);
      ipcMain.handle('elya:get-version', () => app.getVersion());
      ipcMain.handle('elya:get-voice-service-status', () => voiceStatus);
      ipcMain.handle('elya:restart-voice-service', async () => {
        if (voiceProcess) {
          killProcessTree(voiceProcess);
          voiceProcess = null;
        }
        if (activeServerUrl) {
          return startVoiceService(activeServerUrl);
        }
        return voiceStatus;
      });

      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0 && activeServerUrl) {
          createWindow(activeServerUrl);
        }
      });
    } catch (err) {
      dialog.showErrorBox(
        'ELYA AI Startup Error',
        `ELYA AI could not start its local backend server.\n\n${err && err.message ? err.message : String(err)}`
      );
      isQuitting = true;
      stopChildProcesses();
      app.quit();
    }
  });

  app.on('before-quit', () => {
    isQuitting = true;
    stopChildProcesses();
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    stopChildProcesses();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      isQuitting = true;
      stopChildProcesses();
      app.quit();
    }
  });
}
