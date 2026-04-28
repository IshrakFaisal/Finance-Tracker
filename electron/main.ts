import { app, BrowserWindow, session } from 'electron';
import path from 'node:path';

const isDevelopment = !app.isPackaged;
const devServerUrl = process.env.VITE_DEV_SERVER_URL ?? 'http://127.0.0.1:5173';
const devSocketUrl = devServerUrl.replace('http://', 'ws://').replace('https://', 'wss://');

function getIconPath() {
  return isDevelopment
    ? path.join(app.getAppPath(), 'public', 'local-ledger.ico')
    : path.join(process.resourcesPath, 'local-ledger.ico');
}

function createMainWindow() {
  const mainWindow = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 980,
    minHeight: 680,
    show: false,
    title: 'Local Ledger',
    icon: getIconPath(),
    backgroundColor: '#f6f8fb',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (isDevelopment && url.startsWith(devServerUrl)) return;
    if (!isDevelopment && url.startsWith('file://')) return;
    event.preventDefault();
  });

  if (isDevelopment) {
    void mainWindow.loadURL(devServerUrl);
  } else {
    void mainWindow.loadFile(path.join(app.getAppPath(), 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const url = details.url;
    const allowed =
      url.startsWith('file://') ||
      url.startsWith('blob:') ||
      url.startsWith('data:') ||
      (isDevelopment && (url.startsWith(devServerUrl) || url.startsWith(devSocketUrl)));

    callback({ cancel: !allowed });
  });

  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
