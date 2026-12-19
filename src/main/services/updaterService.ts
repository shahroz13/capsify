import { app, BrowserWindow } from 'electron';
import { autoUpdater } from 'electron-updater';
import { UpdateStatusPayload } from '../../shared/types';
import log from '../utils/logger';

const CURRENT_RELEASE_NOTES = `What's New in Capsify v${app.getVersion()}:
• Video Effects (10 color & tone looks: Cinematic, Warm Golden, Cool Crisp, B&W Noir, Vivid Pop, Vintage, Dark Moody, High Contrast, Soft Bright)
• Text Animation Effects & Video Effects organized in clean dropdown menus
• Settings moved to a bottom-corner Gear icon; Editor tab appears automatically when a video is loaded
• Activated license email now displayed in Settings > License
• 0%–100% startup splash screen ("Developed by Sheri")
• Silent background auto-updates (no setup wizard popups on update)`;

let initialized = false;
let latestReleaseNotes = CURRENT_RELEASE_NOTES;

export function getLatestReleaseNotes(): string {
  return latestReleaseNotes || CURRENT_RELEASE_NOTES;
}

export function initAutoUpdater(getMainWindow: () => BrowserWindow | null): void {
  if (initialized) return;
  initialized = true;

  autoUpdater.logger = log;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  const owner = process.env.CAPSIFY_GH_OWNER;
  const repo = process.env.CAPSIFY_GH_REPO;
  if (owner && repo && owner !== 'your-github-username') {
    try {
      autoUpdater.setFeedURL({
        provider: 'github',
        owner,
        repo,
      });
    } catch (err) {
      log.warn('Could not set GitHub feed URL:', err);
    }
  }

  const emit = (payload: UpdateStatusPayload) => {
    const win = getMainWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send('update:status', payload);
    }
  };

  autoUpdater.on('checking-for-update', () => {
    emit({ status: 'checking', message: 'Checking for updates...' });
  });

  autoUpdater.on('update-available', (info) => {
    latestReleaseNotes = typeof info.releaseNotes === 'string' ? info.releaseNotes : '';
    emit({
      status: 'available',
      version: info.version,
      releaseNotes: latestReleaseNotes,
      message: `Downloading update v${info.version}...`,
    });
  });

  autoUpdater.on('update-not-available', () => {
    emit({ status: 'up-to-date', message: 'You are on the latest version.' });
  });

  autoUpdater.on('download-progress', (prog) => {
    emit({
      status: 'downloading',
      percent: Math.round(prog.percent),
      message: `Downloading update (${Math.round(prog.percent)}%)...`,
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    latestReleaseNotes = typeof info.releaseNotes === 'string' ? info.releaseNotes : latestReleaseNotes;
    emit({
      status: 'ready',
      version: info.version,
      releaseNotes: latestReleaseNotes,
      message: `Update v${info.version} ready.`,
    });
  });

  autoUpdater.on('error', (err) => {
    log.warn('Auto-updater error (silent):', err?.message || err);
    emit({
      status: 'error',
      message: 'Update check unavailable offline.',
    });
  });

  if (app.isPackaged) {
    setTimeout(() => {
      autoUpdater.checkForUpdates().catch((err) => log.warn('Initial update check failed:', err));
    }, 4000);

    setInterval(() => {
      autoUpdater.checkForUpdates().catch((err) => log.warn('Periodic update check failed:', err));
    }, 4 * 60 * 60 * 1000);
  }
}

export async function checkUpdatesManual(): Promise<UpdateStatusPayload> {
  try {
    const res = await autoUpdater.checkForUpdates();
    if (!res) {
      return { status: 'up-to-date', message: 'You are on the latest version.' };
    }
    const notes =
      typeof res.updateInfo.releaseNotes === 'string' ? res.updateInfo.releaseNotes : '';
    if (notes) latestReleaseNotes = notes;
    return {
      status: 'available',
      version: res.updateInfo.version,
      releaseNotes: latestReleaseNotes,
      message: `Latest version: v${res.updateInfo.version}`,
    };
  } catch (err) {
    log.warn('Manual update check failed:', err);
    return {
      status: 'error',
      message: 'Update check unavailable in dev or offline mode.',
    };
  }
}

export function installUpdateNow(): void {
  // isSilent = true so NSIS updates silently without reopening the setup wizard
  autoUpdater.quitAndInstall(true, true);
}
