'use strict';
/**
 * Preload-Brücke: minimale, feste API. Kein Node-Zugriff im Renderer.
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fhcc', {
  getConfig: () => ipcRenderer.invoke('app:get-config'),
  minimize: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
  close: () => ipcRenderer.invoke('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:is-maximized'),
  onMaximized: (callback) => {
    const listener = (_event, value) => callback(Boolean(value));
    ipcRenderer.on('window:maximized', listener);
    return () => ipcRenderer.removeListener('window:maximized', listener);
  },
  ready: () => ipcRenderer.invoke('app:ready'),
  benchResult: (result) => ipcRenderer.invoke('app:bench-result', result),
  log: (message) => ipcRenderer.invoke('app:log', String(message)),
});
