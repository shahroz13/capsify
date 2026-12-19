import Store from 'electron-store';
import { app } from 'electron';
import path from 'path';
import fs from 'fs';
import { AppSettings, RecentProjectEntry } from '../../shared/types';
import { getTempDir } from '../utils/paths';
import log from '../utils/logger';

const CURRENT_SCHEMA_VERSION = 1;

const DEFAULT_SETTINGS: AppSettings = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  defaultExportFolder: path.join(app.getPath('videos'), 'Capsify'),
  defaultExportResolution: '1080x1920',
  defaultModel: 'base',
  defaultPreset: 'word-highlight',
  theme: 'dark',
  customPresets: [],
  onboardingCompleted: false,
  recentProjects: [],
};

const store = new Store<{ settings: AppSettings }>({
  name: 'capsify-settings',
  defaults: {
    settings: DEFAULT_SETTINGS,
  },
});

function migrateSettings(raw: Partial<AppSettings> | undefined): AppSettings {
  const base = { ...DEFAULT_SETTINGS, ...(raw || {}) };
  const version = base.schemaVersion ?? 0;

  if (version < 1) {
    base.schemaVersion = 1;
    if (!base.defaultExportResolution) {
      base.defaultExportResolution = '1080x1920';
    }
    if (!Array.isArray(base.recentProjects)) {
      base.recentProjects = [];
    }
    store.set('settings', base);
    log.info('Migrated settings store to schemaVersion 1');
  }

  return base;
}

export function getSettings(): AppSettings {
  const saved = store.get('settings');
  const merged = migrateSettings(saved);
  if (!fs.existsSync(merged.defaultExportFolder)) {
    try {
      fs.mkdirSync(merged.defaultExportFolder, { recursive: true });
    } catch {
      merged.defaultExportFolder = app.getPath('documents');
    }
  }
  return merged;
}

export function updateSettings(partial: Partial<AppSettings>): AppSettings {
  const next = { ...getSettings(), ...partial, schemaVersion: CURRENT_SCHEMA_VERSION };
  store.set('settings', next);
  return next;
}

export function addRecentProject(entry: RecentProjectEntry): AppSettings {
  const current = getSettings();
  const filtered = (current.recentProjects || []).filter((p) => p.filePath !== entry.filePath);
  const next = [entry, ...filtered].slice(0, 8);
  return updateSettings({ recentProjects: next });
}

export function clearAppCache(): { clearedBytes: number } {
  const tempDir = getTempDir();
  let clearedBytes = 0;

  if (fs.existsSync(tempDir)) {
    const entries = fs.readdirSync(tempDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(tempDir, entry.name);
      try {
        if (entry.isDirectory()) {
          fs.rmSync(fullPath, { recursive: true, force: true });
        } else {
          const stat = fs.statSync(fullPath);
          clearedBytes += stat.size;
          fs.unlinkSync(fullPath);
        }
      } catch {
        // Ignore locked files
      }
    }
  }

  return { clearedBytes };
}
