const { contextBridge } = require('electron');

// Minimal safe bridge exposing platform info without leaking Node.js APIs
contextBridge.exposeInMainWorld('bestsDesktop', {
  isDesktop: true,
  platform: process.platform,
});
