import { app, BrowserWindow, Menu, shell } from 'electron';
import * as path from 'path';

class JWTDecoderApp {
  private mainWindow: BrowserWindow | null = null;

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    // Soporte mejorado para Windows en Electron 33
    if (process.platform === 'win32') {
      app.setAppUserModelId('com.jwt.decoder');
    }

    app.whenReady().then(() => this.createWindow());
    
    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        this.createWindow();
      }
    });

    // Manejar segundas instancias (solo permitir una)
    const gotTheLock = app.requestSingleInstanceLock();
    if (!gotTheLock) {
      app.quit();
    } else {
      app.on('second-instance', () => {
        if (this.mainWindow) {
          if (this.mainWindow.isMinimized()) {
            this.mainWindow.restore();
          }
          this.mainWindow.focus();
        }
      });
    }
  }

  private createWindow(): void {
    this.mainWindow = new BrowserWindow({
      width: 1400,
      height: 900,
      minWidth: 800,
      minHeight: 600,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true, // Seguridad mejorada en Electron 33
        preload: path.join(__dirname, 'preload.js')
      },
      title: 'JWT Decoder & Validator',
      icon: this.getIconPath(),
      backgroundColor: '#0f172a',
      show: false,
      autoHideMenuBar: false,
      titleBarStyle: 'default',
      // Nuevas opciones de Electron 33
      //webviewTag: false
    });

    // Mostrar ventana cuando esté lista (evita flash blanco)
    this.mainWindow.once('ready-to-show', () => {
      this.mainWindow?.show();
    });

    // Cargar la aplicación
    this.mainWindow.loadFile(path.join(__dirname, '../src/renderer/index.html'));

    // No crear menú
    Menu.setApplicationMenu(null);

    // DevTools en desarrollo
    if (process.env.NODE_ENV === 'development' || process.argv.includes('--dev')) {
      this.mainWindow.webContents.openDevTools();
    }

    // Prevenir navegación no autorizada (seguridad)
    this.mainWindow.webContents.on('will-navigate', (event) => {
      event.preventDefault();
    });

    // Abrir enlaces externos en el navegador
    this.mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('http://') || url.startsWith('https://')) {
        shell.openExternal(url);
      }
      return { action: 'deny' };
    });

    this.mainWindow.on('closed', () => {
      this.mainWindow = null;
    });
  }

  private getIconPath(): string {
    switch (process.platform) {
      case 'win32':
        return path.join(__dirname, '../assets/icon.ico');
      case 'darwin':
        return path.join(__dirname, '../assets/icon.icns');
      default:
        return path.join(__dirname, '../assets/icon.png');
    }
  }
}

// Inicializar aplicación
new JWTDecoderApp();
