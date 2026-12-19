import { app, BrowserWindow, clipboard, dialog, ipcMain, shell } from 'electron';
import path from 'path';
import {
  AppSettings,
  BatchJobOptions,
  CapsifyProjectFile,
  ExportOptions,
  ScriptMode,
  WhisperModelId,
} from '../shared/types';
import {
  cancelFfmpegJob,
  exportSubtitlesOrVideo,
  probeVideo,
} from './services/ffmpegService';
import { cancelTranscriptionJob, transcribeMedia } from './services/whisperService';
import {
  cancelModelDownload,
  downloadModel,
  listModels,
} from './services/modelService';
import {
  activateLicense,
  deactivateLicense,
  getLicenseState,
  incrementFreeExportsUsed,
  resetFreeTrialCounter,
} from './services/licenseService';
import {
  clearAppCache,
  getSettings,
  updateSettings,
} from './services/settingsService';
import {
  clearAutosave,
  getRecoverableAutosave,
  loadProjectFile,
  saveProjectFile,
  writeAutosave,
} from './services/projectService';
import { cancelBatch, runBatchQueue } from './services/batchService';
import {
  checkUpdatesManual,
  getLatestReleaseNotes,
  installUpdateNow,
} from './services/updaterService';
import { getLogFilePath, getLogsFolder } from './utils/logger';
import { getSampleVideoPath } from './utils/paths';

export function registerIpcHandlers(getMainWindow: () => BrowserWindow | null): void {
  const send = (channel: string, payload: unknown) => {
    const win = getMainWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send(channel, payload);
    }
  };

  // File dialogs
  ipcMain.handle('dialog:openMedia', async (_evt, allowMultiple = false) => {
    const win = getMainWindow();
    const res = await dialog.showOpenDialog(win ?? (undefined as unknown as BrowserWindow), {
      title: 'Select Video or Audio File',
      properties: allowMultiple ? ['openFile', 'multiSelections'] : ['openFile'],
      filters: [
        { name: 'Media Files', extensions: ['mp4', 'mov', 'mkv', 'webm', 'mp3', 'wav'] },
      ],
    });
    if (res.canceled) return [];
    return res.filePaths;
  });

  ipcMain.handle('dialog:selectFolder', async () => {
    const win = getMainWindow();
    const res = await dialog.showOpenDialog(win ?? (undefined as unknown as BrowserWindow), {
      title: 'Select Folder',
      properties: ['openDirectory', 'createDirectory'],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    return res.filePaths[0];
  });

  ipcMain.handle('dialog:saveFile', async (_evt, defaultPath: string, format: string) => {
    const win = getMainWindow();
    const res = await dialog.showSaveDialog(win ?? (undefined as unknown as BrowserWindow), {
      title: 'Save Export',
      defaultPath,
      filters: [{ name: `${format.toUpperCase()} File`, extensions: [format] }],
    });
    if (res.canceled) return null;
    return res.filePath ?? null;
  });

  ipcMain.handle('shell:openFolder', async (_evt, targetPath: string) => {
    if (!targetPath) return;
    shell.showItemInFolder(path.normalize(targetPath));
  });

  // Sample video
  ipcMain.handle('sample:getVideoPath', async () => {
    return getSampleVideoPath();
  });

  // Projects (.capsify)
  ipcMain.handle('project:save', async (_evt, filePath: string | null, project: CapsifyProjectFile) => {
    let target = filePath;
    if (!target) {
      const win = getMainWindow();
      const defaultDir = getSettings().defaultExportFolder;
      const safeName = (project.name || 'Untitled').replace(/[\\/:*?"<>|]/g, '_');
      const res = await dialog.showSaveDialog(win ?? (undefined as unknown as BrowserWindow), {
        title: 'Save Capsify Project',
        defaultPath: path.join(defaultDir, `${safeName}.capsify`),
        filters: [{ name: 'Capsify Project', extensions: ['capsify'] }],
      });
      if (res.canceled || !res.filePath) return null;
      target = res.filePath;
    }
    saveProjectFile(target, project);
    return { filePath: target, settings: getSettings() };
  });

  ipcMain.handle('project:openDialog', async () => {
    const win = getMainWindow();
    const res = await dialog.showOpenDialog(win ?? (undefined as unknown as BrowserWindow), {
      title: 'Open Capsify Project',
      properties: ['openFile'],
      filters: [{ name: 'Capsify Project', extensions: ['capsify'] }],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const loaded = loadProjectFile(res.filePaths[0]);
    return { filePath: res.filePaths[0], ...loaded, settings: getSettings() };
  });

  ipcMain.handle('project:openPath', async (_evt, filePath: string) => {
    const loaded = loadProjectFile(filePath);
    return { filePath, ...loaded, settings: getSettings() };
  });

  ipcMain.handle('project:autosave', async (_evt, project: CapsifyProjectFile) => {
    writeAutosave(project);
  });

  ipcMain.handle('project:clearAutosave', async () => {
    clearAutosave();
  });

  ipcMain.handle('project:getRecovery', async () => {
    return getRecoverableAutosave();
  });

  // Probe & Transcribe
  ipcMain.handle('media:probe', async (_evt, filePath: string) => {
    return probeVideo(filePath);
  });

  ipcMain.handle(
    'media:transcribe',
    async (
      _evt,
      payload: {
        jobId: string;
        filePath: string;
        duration: number;
        language: string;
        scriptMode?: ScriptMode;
        modelId: WhisperModelId;
      }
    ) => {
      const license = getLicenseState();
      if (license.tier === 'free' && payload.duration > 60.5) {
        throw new Error('Upgrade to Pro for longer videos.');
      }

      return transcribeMedia({
        ...payload,
        onProgress: (stage, percent, etaSeconds, message) => {
          send('transcribe:progress', {
            jobId: payload.jobId,
            stage,
            percent,
            etaSeconds,
            message,
          });
        },
      });
    }
  );

  ipcMain.handle('media:cancelTranscribe', async (_evt, jobId: string) => {
    cancelTranscriptionJob(jobId);
  });

  // Export
  ipcMain.handle('media:export', async (_evt, options: ExportOptions) => {
    const license = getLicenseState();
    const isFree = license.tier === 'free';

    if (isFree && options.format === 'mp4') {
      if (license.freeExportsUsed >= license.freeExportsLimit) {
        return {
          success: false,
          error: license.graceWarning
            ? license.graceWarning
            : `Free trial limit reached (${license.freeExportsLimit} exports). Activate a Lite or Pro key in Settings.`,
        };
      }
      if (options.videoDuration > 60.5) {
        return {
          success: false,
          error: 'Free trial supports videos up to 60 seconds.',
        };
      }
    }

    const result = await exportSubtitlesOrVideo(options, isFree, (progress) => {
      send('export:progress', progress);
    });

    if (result.success && isFree && options.format === 'mp4') {
      const updated = incrementFreeExportsUsed();
      send('license:updated', updated);
    }

    return result;
  });

  ipcMain.handle('media:cancelExport', async (_evt, jobId: string) => {
    cancelFfmpegJob(jobId);
  });

  // Batch
  ipcMain.handle('batch:start', async (_evt, options: BatchJobOptions) => {
    await runBatchQueue(options, (item) => {
      send('batch:itemUpdate', item);
    });
  });

  ipcMain.handle('batch:cancel', async () => {
    cancelBatch();
  });

  // Models
  ipcMain.handle('models:list', async () => {
    return listModels();
  });

  ipcMain.handle('models:download', async (_evt, modelId: WhisperModelId) => {
    return downloadModel(modelId, (progress) => {
      send('models:downloadProgress', progress);
    });
  });

  ipcMain.handle('models:cancelDownload', async (_evt, modelId: WhisperModelId) => {
    cancelModelDownload(modelId);
  });

  // License
  ipcMain.handle('license:get', async () => {
    return getLicenseState();
  });

  ipcMain.handle('license:activate', async (_evt, key: string) => {
    const res = await activateLicense(key);
    send('license:updated', res.state);
    return res;
  });

  ipcMain.handle('license:deactivate', async () => {
    const res = await deactivateLicense();
    send('license:updated', res.state);
    return res;
  });

  ipcMain.handle('license:resetTrial', async () => {
    const state = resetFreeTrialCounter();
    send('license:updated', state);
    return state;
  });

  ipcMain.handle('license:copyKey', async () => {
    const state = getLicenseState();
    if (state.rawKeyForCopy) {
      clipboard.writeText(state.rawKeyForCopy);
      return true;
    }
    return false;
  });

  ipcMain.handle('license:openPortal', async () => {
    const url = getLicenseState().portalUrl;
    await shell.openExternal(url);
  });

  ipcMain.handle('license:contactSupport', async () => {
    const state = getLicenseState();
    const subject = encodeURIComponent(`Capsify Support (${state.tier.toUpperCase()} v${app.getVersion()})`);
    const body = encodeURIComponent(
      `Plan: ${state.tier.toUpperCase()}\nApp Version: ${app.getVersion()}\nOS: Windows\n\nDescribe your issue:\n`
    );
    await shell.openExternal(`mailto:${state.supportEmail}?subject=${subject}&body=${body}`);
  });

  // Settings & Updates & Help
  ipcMain.handle('settings:get', async () => {
    return getSettings();
  });

  ipcMain.handle('settings:update', async (_evt, partial: Partial<AppSettings>) => {
    return updateSettings(partial);
  });

  ipcMain.handle('settings:clearCache', async () => {
    return clearAppCache();
  });

  ipcMain.handle('app:checkForUpdates', async () => {
    return checkUpdatesManual();
  });

  ipcMain.handle('app:installUpdate', async () => {
    installUpdateNow();
  });

  ipcMain.handle('app:getReleaseNotes', async () => {
    return getLatestReleaseNotes();
  });

  ipcMain.handle('app:getVersion', async () => {
    return app.getVersion();
  });

  ipcMain.handle('app:openLogsFolder', async () => {
    await shell.openPath(getLogsFolder());
  });

  ipcMain.handle('app:openWebsite', async () => {
    const url = process.env.CAPSIFY_WEBSITE_URL || 'https://capsify.app';
    await shell.openExternal(url);
  });

  ipcMain.handle('app:reportBug', async () => {
    const email = process.env.CAPSIFY_SUPPORT_EMAIL || 'support@capsify.app';
    const logsPath = getLogFilePath();
    const subject = encodeURIComponent(`Capsify Bug Report (v${app.getVersion()})`);
    const body = encodeURIComponent(
      `App Version: ${app.getVersion()}\nLogs File: ${logsPath}\n\nSteps to reproduce:\n`
    );
    await shell.openExternal(`mailto:${email}?subject=${subject}&body=${body}`);
  });
}
