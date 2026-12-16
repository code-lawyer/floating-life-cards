const { contextBridge, ipcRenderer } = require('electron');

// No paths, save contents or general IPC access cross this bridge.
if (process.isMainFrame) {
  contextBridge.exposeInMainWorld('floatingLifeDesktop', {
    flushStorage: () => ipcRenderer.send('story:flush'),
    interrupted: () => ipcRenderer.invoke('story:interrupted'),
  });
}
