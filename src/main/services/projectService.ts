import fs from 'fs';
import path from 'path';
import { CapsifyProjectFile } from '../../shared/types';
import { getAutosavePath, getCleanExitMarkerPath } from '../utils/paths';
import { addRecentProject } from './settingsService';
import log from '../utils/logger';

export function saveProjectFile(filePath: string, project: CapsifyProjectFile): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const payload: CapsifyProjectFile = {
    ...project,
    version: 1,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf-8');
  addRecentProject({
    filePath,
    name: project.name || path.basename(filePath, '.capsify'),
    videoPath: project.videoPath,
    updatedAt: payload.updatedAt,
  });
}

export function loadProjectFile(filePath: string): {
  project: CapsifyProjectFile;
  videoExists: boolean;
} {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Project file not found: ${filePath}`);
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  const project = JSON.parse(raw) as CapsifyProjectFile;
  const videoExists = Boolean(project.videoPath && fs.existsSync(project.videoPath));
  addRecentProject({
    filePath,
    name: project.name || path.basename(filePath, '.capsify'),
    videoPath: project.videoPath,
    updatedAt: project.updatedAt || new Date().toISOString(),
  });
  return { project, videoExists };
}

export function writeAutosave(project: CapsifyProjectFile): void {
  try {
    const p = getAutosavePath();
    fs.writeFileSync(
      p,
      JSON.stringify({ ...project, updatedAt: new Date().toISOString() }),
      'utf-8'
    );
  } catch (err) {
    log.warn('Autosave failed:', err);
  }
}

export function clearAutosave(): void {
  const p = getAutosavePath();
  if (fs.existsSync(p)) {
    try {
      fs.unlinkSync(p);
    } catch {
      // ignore
    }
  }
}

export function getRecoverableAutosave(): {
  project: CapsifyProjectFile;
  videoExists: boolean;
} | null {
  const p = getAutosavePath();
  if (!fs.existsSync(p)) return null;
  try {
    const raw = fs.readFileSync(p, 'utf-8');
    const project = JSON.parse(raw) as CapsifyProjectFile;
    if (!project || !project.videoPath) return null;
    return {
      project,
      videoExists: fs.existsSync(project.videoPath),
    };
  } catch {
    return null;
  }
}

export function markUncleanStartup(): boolean {
  const marker = getCleanExitMarkerPath();
  const hadCleanExit = fs.existsSync(marker);
  if (hadCleanExit) {
    try {
      fs.unlinkSync(marker);
    } catch {
      // ignore
    }
  }
  return !hadCleanExit && fs.existsSync(getAutosavePath());
}

export function markCleanExit(): void {
  try {
    fs.writeFileSync(getCleanExitMarkerPath(), 'clean', 'utf-8');
  } catch {
    // ignore
  }
}
