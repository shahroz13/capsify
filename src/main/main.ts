import { app, BrowserWindow, Menu, protocol, shell } from 'electron';
import path from 'path';
import fs from 'fs';
import { Readable } from 'stream';
import dotenv from 'dotenv';
import { registerIpcHandlers } from './ipc';
import { refreshLicenseIfOnline } from './services/licenseService';
import { clearAppCache } from './services/settingsService';
import { markCleanExit, markUncleanStartup } from './services/projectService';
import { checkUpdatesManual, initAutoUpdater } from './services/updaterService';
import log, { getLogFilePath, getLogsFolder } from './utils/logger';

dotenv.config({ path: path.join(app.getAppPath(), '.env') });

let mainWindow: BrowserWindow | null = null;
let hadUncleanExit = false;

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'capsify-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      bypassCSP: true,
    },
  },
]);

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.mp4':
      return 'video/mp4';
    case '.mov':
      return 'video/quicktime';
    case '.mkv':
      return 'video/x-matroska';
    case '.webm':
      return 'video/webm';
    case '.mp3':
      return 'audio/mpeg';
    case '.wav':
      return 'audio/wav';
    case '.ttf':
      return 'font/ttf';
    case '.otf':
      return 'font/otf';
    default:
      return 'application/octet-stream';
  }
}

function registerMediaProtocol(): void {
  protocol.handle('capsify-media', async (request) => {
    try {
      const url = new URL(request.url);
      const rawPath = decodeURIComponent(url.searchParams.get('path') || '');
      if (!rawPath || !fs.existsSync(rawPath)) {
        return new Response('Not found', { status: 404 });
      }

      const stat = fs.statSync(rawPath);
      const fileSize = stat.size;
      const mimeType = getMimeType(rawPath);
      const rangeHeader = request.headers.get('range');

      if (rangeHeader) {
        const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
        if (match) {
          const start = Number(match[1]);
          const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
          if (start >= fileSize || start > end) {
            return new Response(null, {
              status: 416,
              headers: { 'Content-Range': `bytes */${fileSize}` },
            });
          }
          const nodeStream = fs.createReadStream(rawPath, { start, end });
          const webStream = Readable.toWeb(nodeStream) as ReadableStream;
          return new Response(webStream, {
            status: 206,
            headers: {
              'Content-Range': `bytes ${start}-${end}/${fileSize}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': String(end - start + 1),
              'Content-Type': mimeType,
            },
          });
        }
      }

      const nodeStream = fs.createReadStream(rawPath);
      const webStream = Readable.toWeb(nodeStream) as ReadableStream;
      return new Response(webStream, {
        status: 200,
        headers: {
          'Accept-Ranges': 'bytes',
          'Content-Length': String(fileSize),
          'Content-Type': mimeType,
        },
      });
    } catch {
      return new Response('Internal error', { status: 500 });
    }
  });
}

function buildAppMenu(): void {
  const sendAction = (action: string) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('menu:action', action);
    }
  };

  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'File',
      submenu: [
        { label: 'New Project', accelerator: 'CmdOrCtrl+N', click: () => sendAction('new-project') },
        { label: 'Open Project...', accelerator: 'CmdOrCtrl+O', click: () => sendAction('open-project') },
        { label: 'Save Project', accelerator: 'CmdOrCtrl+S', click: () => sendAction('save-project') },
        { label: 'Save Project As...', accelerator: 'CmdOrCtrl+Shift+S', click: () => sendAction('save-project-as') },
        { type: 'separator' },
        { role: 'quit', label: 'Exit Capsify' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'Report a Bug',
          click: () => {
            const email = process.env.CAPSIFY_SUPPORT_EMAIL || 'support@capsify.app';
            const logsPath = getLogFilePath();
            const subject = encodeURIComponent(`Capsify Bug Report (v${app.getVersion()})`);
            const body = encodeURIComponent(
              `App Version: ${app.getVersion()}\nLogs File: ${logsPath}\n\nSteps to reproduce:\n`
            );
            shell.openExternal(`mailto:${email}?subject=${subject}&body=${body}`);
          },
        },
        {
          label: 'Open Logs Folder',
          click: () => shell.openPath(getLogsFolder()),
        },
        {
          label: 'Check for Updates',
          click: async () => {
            const res = await checkUpdatesManual();
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('update:status', res);
            }
          },
        },
        {
          label: 'Open Capsify Website',
          click: () => {
            shell.openExternal(process.env.CAPSIFY_WEBSITE_URL || 'https://capsify.app');
          },
        },
        { type: 'separator' },
        { label: 'About Capsify', click: () => sendAction('open-about') },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 1080,
    minHeight: 700,
    backgroundColor: '#09090b',
    title: 'Capsify',
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  mainWindow.webContents.on('did-finish-load', () => {
    if (hadUncleanExit && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('project:recoveryAvailable', true);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  log.info(`Capsify v${app.getVersion()} starting...`);
  clearAppCache(); // Clean leftover temp files on launch
  hadUncleanExit = markUncleanStartup();

  registerMediaProtocol();
  registerIpcHandlers(() => mainWindow);
  buildAppMenu();
  createWindow();
  initAutoUpdater(() => mainWindow);
  refreshLicenseIfOnline().catch(() => undefined);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  markCleanExit();
  clearAppCache();
});

app.on('window-all-closed', () => {
  clearAppCache();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
