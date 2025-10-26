import { contextBridge } from 'electron';

/**
 * Preload script para exponer APIs de forma segura
 */

// Exponer versión de Electron si es necesario
contextBridge.exposeInMainWorld('electronAPI', {
  version: process.versions.electron,
  platform: process.platform
});

console.log('JWT Decoder - Preload script cargado');
