import { app, BrowserWindow, ipcMain, protocol, dialog, net } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { pathToFileURL } from 'url';
import { setupPythonSandbox } from './python-sandbox';
import Store from 'electron-store';

// Initialize Electron Store
Store.initRenderer();
const store = new Store();

// Register the custom protocol 'app'
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { secure: true, standard: true, supportFetchAPI: true } }
]);

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  const iconPath = process.platform === 'win32'
    ? path.join(app.getAppPath(), 'public', 'icon.ico')
    : path.join(app.getAppPath(), 'public', 'icon.png');

  mainWindow = new BrowserWindow({
    width: 1300,
    height: 850,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: 'Snooze',
  });

  mainWindow.removeMenu();

  const isDev = !app.isPackaged && process.env.NODE_ENV !== 'production';

  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    // Open DevTools in dev mode
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadURL('app://-/index.html');
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Set up IPC channels
function setupIpc() {
  // Store IPCs
  ipcMain.handle('store:get', (_, key: string) => {
    return (store as any).get(key);
  });

  ipcMain.handle('store:set', (_, key: string, value: any) => {
    (store as any).set(key, value);
    return true;
  });

  ipcMain.handle('store:delete', (_, key: string) => {
    (store as any).delete(key);
    return true;
  });

  // Dialog IPCs
  ipcMain.handle('dialog:save-file', async (_, defaultName: string) => {
    if (!mainWindow) return null;
    
    // Extract extension to set filters
    const ext = path.extname(defaultName).replace('.', '').toLowerCase();
    const filters = [];
    if (ext === 'png') {
      filters.push({ name: 'PNG Image', extensions: ['png'] });
    } else if (ext === 'svg') {
      filters.push({ name: 'SVG Vector Image', extensions: ['svg'] });
    } else if (ext === 'pdf') {
      filters.push({ name: 'PDF Vector Document', extensions: ['pdf'] });
    } else {
      filters.push({ name: 'All Files', extensions: ['*'] });
    }

    const { filePath } = await dialog.showSaveDialog(mainWindow, {
      defaultPath: defaultName,
      filters: filters,
    });
    return filePath;
  });

  ipcMain.handle('dialog:open-folder', async () => {
    if (!mainWindow) return null;
    const { filePaths } = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
    });
    return filePaths[0] || null;
  });

  // File system IPCs
  ipcMain.handle('file:write', async (_, filePath: string, data: string, isBinary: boolean = false) => {
    try {
      if (isBinary) {
        const buffer = Buffer.from(data, 'base64');
        await fs.promises.writeFile(filePath, buffer);
      } else {
        await fs.promises.writeFile(filePath, data, 'utf8');
      }
      return { success: true };
    } catch (err: any) {
      console.error('Failed to write file:', err);
      return { success: false, error: err.message };
    }
  });

  // App version
  ipcMain.handle('app:version', () => {
    return app.getVersion();
  });

  // Custom Window Controls
  ipcMain.handle('window:minimize', () => {
    if (mainWindow) mainWindow.minimize();
    return true;
  });

  ipcMain.handle('window:maximize', () => {
    if (!mainWindow) return false;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
    return true;
  });

  ipcMain.handle('window:close', () => {
    if (mainWindow) mainWindow.close();
    return true;
  });

  ipcMain.handle('window:is-maximized', () => {
    return mainWindow ? mainWindow.isMaximized() : false;
  });
}

// App lifecycle
app.whenReady().then(() => {
  setupIpc();
  setupPythonSandbox();

  // Protocol handler for app://
  protocol.handle('app', (request) => {
    const url = new URL(request.url);
    let filePath = url.pathname;
    
    // Clean paths
    if (filePath.startsWith('/-/')) {
      filePath = filePath.substring(3);
    } else if (filePath.startsWith('/')) {
      filePath = filePath.substring(1);
    }

    if (!filePath || filePath === 'index.html') {
      filePath = 'index.html';
    }

    // Resolve Next.js folder outputs (trailingSlash option)
    let assetPath = path.join(app.getAppPath(), 'out', filePath);
    
    if (!fs.existsSync(assetPath)) {
      // If it ends with a slash or is a directory route, check for index.html
      const tryIndex = path.join(assetPath, 'index.html');
      if (fs.existsSync(tryIndex)) {
        assetPath = tryIndex;
      } else if (fs.existsSync(assetPath + '.html')) {
        assetPath = assetPath + '.html';
      } else {
        // SPA Fallback for Next.js routing
        assetPath = path.join(app.getAppPath(), 'out', 'index.html');
      }
    }

    return net.fetch(pathToFileURL(assetPath).toString());
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
