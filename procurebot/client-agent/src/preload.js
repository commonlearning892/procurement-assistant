const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('agent', {
  getAgentStatus: () => ipcRenderer.invoke('get-agent-status'),
  testSupplierLogin: (supplier) => ipcRenderer.invoke('test-supplier-login', supplier),
  getExtensions: () => ipcRenderer.invoke('get-extensions'),
  getExtension: (idOrName) => ipcRenderer.invoke('get-extension', idOrName),
  takeScreenshot: (filepath) => ipcRenderer.invoke('take-screenshot', filepath),
  openDevtools: () => ipcRenderer.invoke('open-devtools'),
})
