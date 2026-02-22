const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  getServerUrl: () => ipcRenderer.invoke('get-server-url'),
  getToken: () => ipcRenderer.invoke('get-stored-token'),
  storeToken: (token) => ipcRenderer.invoke('store-token', token),
  clearToken: () => ipcRenderer.invoke('clear-token'),
  minimizeWindow: () => ipcRenderer.send('minimize-window'),
  maximizeWindow: () => ipcRenderer.send('maximize-window'),
  closeWindow: () => ipcRenderer.send('close-window'),
});
