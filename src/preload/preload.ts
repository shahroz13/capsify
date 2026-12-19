import { contextBridge, ipcRenderer, webUtils } from 'electron';
import {
  AppSettings,
  BatchItem,
  BatchJobOptions,
  CapsifyProjectFile,
  ExportOptions,
  ExportProgress,
  LicenseState,
  ModelDownloadProgress,
  ScriptMode,
  TranscribeProgress,
  UpdateStatusPayload,
  WhisperModelId,
} from '../shared/types';

const api = {
  getFilePath: (file: File): string => webUtils.getPathForFile(file),
  openMediaDialog: (allowMultiple = false): Promise<string[]> =>
    ipcRenderer.invoke('dialog:openMedia', allowMultiple),
  selectFolderDialog: (): Promise<string | null> => ipcRenderer.invoke('dialog:selectFolder'),
  saveFileDialog: (defaultPath: string, format: string): Promise<string | null> =>
    ipcRenderer.invoke('dialog:saveFile', defaultPath, format),
  openFolder: (targetPath: string): Promise<void> =>
    ipcRenderer.invoke('shell:openFolder', targetPath),

  getSampleVideoPath: (): Promise<string> => ipcRenderer.invoke('sample:getVideoPath'),

  saveProject: (filePath: string | null, project: CapsifyProjectFile) =>
    ipcRenderer.invoke('project:save', filePath, project),
  openProjectDialog: () => ipcRenderer.invoke('project:openDialog'),
  openProjectPath: (filePath: string) => ipcRenderer.invoke('project:openPath', filePath),
  autosaveProject: (project: CapsifyProjectFile): Promise<void> =>
    ipcRenderer.invoke('project:autosave', project),
  clearAutosave: (): Promise<void> => ipcRenderer.invoke('project:clearAutosave'),
  getRecoveryProject: () => ipcRenderer.invoke('project:getRecovery'),

  probeVideo: (filePath: string) => ipcRenderer.invoke('media:probe', filePath),
  transcribe: (payload: {
    jobId: string;
    filePath: string;
    duration: number;
    language: string;
    scriptMode?: ScriptMode;
    modelId: WhisperModelId;
  }) => ipcRenderer.invoke('media:transcribe', payload),
  cancelTranscribe: (jobId: string): Promise<void> =>
    ipcRenderer.invoke('media:cancelTranscribe', jobId),

  exportMedia: (options: ExportOptions) => ipcRenderer.invoke('media:export', options),
  cancelExport: (jobId: string): Promise<void> =>
    ipcRenderer.invoke('media:cancelExport', jobId),

  startBatch: (options: BatchJobOptions): Promise<void> =>
    ipcRenderer.invoke('batch:start', options),
  cancelBatch: (): Promise<void> => ipcRenderer.invoke('batch:cancel'),

  listModels: () => ipcRenderer.invoke('models:list'),
  downloadModel: (modelId: WhisperModelId) => ipcRenderer.invoke('models:download', modelId),
  cancelModelDownload: (modelId: WhisperModelId) =>
    ipcRenderer.invoke('models:cancelDownload', modelId),

  getLicense: (): Promise<LicenseState> => ipcRenderer.invoke('license:get'),
  activateLicense: (key: string) => ipcRenderer.invoke('license:activate', key),
  deactivateLicense: () => ipcRenderer.invoke('license:deactivate'),
  resetTrialCounter: (): Promise<LicenseState> => ipcRenderer.invoke('license:resetTrial'),
  copyLicenseKey: (): Promise<boolean> => ipcRenderer.invoke('license:copyKey'),
  openCustomerPortal: (): Promise<void> => ipcRenderer.invoke('license:openPortal'),
  contactSupport: (): Promise<void> => ipcRenderer.invoke('license:contactSupport'),

  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('settings:get'),
  updateSettings: (partial: Partial<AppSettings>): Promise<AppSettings> =>
    ipcRenderer.invoke('settings:update', partial),
  clearCache: (): Promise<{ clearedBytes: number }> => ipcRenderer.invoke('settings:clearCache'),
  checkForUpdates: (): Promise<UpdateStatusPayload> => ipcRenderer.invoke('app:checkForUpdates'),
  installUpdateNow: (): Promise<void> => ipcRenderer.invoke('app:installUpdate'),
  getReleaseNotes: (): Promise<string> => ipcRenderer.invoke('app:getReleaseNotes'),
  getVersion: (): Promise<string> => ipcRenderer.invoke('app:getVersion'),
  openLogsFolder: (): Promise<void> => ipcRenderer.invoke('app:openLogsFolder'),
  openWebsite: (): Promise<void> => ipcRenderer.invoke('app:openWebsite'),
  reportBug: (): Promise<void> => ipcRenderer.invoke('app:reportBug'),

  onTranscribeProgress: (cb: (p: TranscribeProgress) => void) => {
    const listener = (_e: Electron.IpcRendererEvent, p: TranscribeProgress) => cb(p);
    ipcRenderer.on('transcribe:progress', listener);
    return () => ipcRenderer.removeListener('transcribe:progress', listener);
  },
  onExportProgress: (cb: (p: ExportProgress) => void) => {
    const listener = (_e: Electron.IpcRendererEvent, p: ExportProgress) => cb(p);
    ipcRenderer.on('export:progress', listener);
    return () => ipcRenderer.removeListener('export:progress', listener);
  },
  onModelDownloadProgress: (cb: (p: ModelDownloadProgress) => void) => {
    const listener = (_e: Electron.IpcRendererEvent, p: ModelDownloadProgress) => cb(p);
    ipcRenderer.on('models:downloadProgress', listener);
    return () => ipcRenderer.removeListener('models:downloadProgress', listener);
  },
  onBatchItemUpdate: (cb: (item: BatchItem) => void) => {
    const listener = (_e: Electron.IpcRendererEvent, item: BatchItem) => cb(item);
    ipcRenderer.on('batch:itemUpdate', listener);
    return () => ipcRenderer.removeListener('batch:itemUpdate', listener);
  },
  onLicenseUpdated: (cb: (state: LicenseState) => void) => {
    const listener = (_e: Electron.IpcRendererEvent, state: LicenseState) => cb(state);
    ipcRenderer.on('license:updated', listener);
    return () => ipcRenderer.removeListener('license:updated', listener);
  },
  onUpdateStatus: (cb: (payload: UpdateStatusPayload) => void) => {
    const listener = (_e: Electron.IpcRendererEvent, payload: UpdateStatusPayload) => cb(payload);
    ipcRenderer.on('update:status', listener);
    return () => ipcRenderer.removeListener('update:status', listener);
  },
  onMenuAction: (cb: (action: string) => void) => {
    const listener = (_e: Electron.IpcRendererEvent, action: string) => cb(action);
    ipcRenderer.on('menu:action', listener);
    return () => ipcRenderer.removeListener('menu:action', listener);
  },
  onRecoveryAvailable: (cb: () => void) => {
    const listener = () => cb();
    ipcRenderer.on('project:recoveryAvailable', listener);
    return () => ipcRenderer.removeListener('project:recoveryAvailable', listener);
  },
};

contextBridge.exposeInMainWorld('capsify', api);

export type CapsifyApi = typeof api;
