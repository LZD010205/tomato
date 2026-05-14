const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  sendTimerState: (state) => ipcRenderer.send('timer-state-changed', state),
  showNotification: ({ title, body }) => ipcRenderer.send('show-notification', { title, body }),
  closeApp: () => ipcRenderer.send('close-app'),
  minimizeWindow: () => ipcRenderer.send('minimize-window'),
  onTrayToggle: (callback) => ipcRenderer.on('tray-toggle', () => callback()),
});
