// @license Apache-2.0
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isElectron: true,
  getPlatform: () => ipcRenderer.invoke('elya:get-platform'),
  getVersion: () => ipcRenderer.invoke('elya:get-version'),
  onNewChat: (callback) => ipcRenderer.on('elya:new-chat', callback),
  onToggleVoice: (callback) => ipcRenderer.on('elya:toggle-voice', callback),
});
