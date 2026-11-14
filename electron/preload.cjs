// @license Apache-2.0
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isElectron: true,
  getPlatform: () => ipcRenderer.invoke('elya:get-platform'),
  getVersion: () => ipcRenderer.invoke('elya:get-version'),
  getVoiceServiceStatus: () => ipcRenderer.invoke('elya:get-voice-service-status'),
  restartVoiceService: () => ipcRenderer.invoke('elya:restart-voice-service'),
  onNewChat: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('elya:new-chat', listener);
    return () => ipcRenderer.removeListener('elya:new-chat', listener);
  },
  onToggleVoice: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('elya:toggle-voice', listener);
    return () => ipcRenderer.removeListener('elya:toggle-voice', listener);
  },
});
