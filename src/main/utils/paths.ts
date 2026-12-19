import { app } from 'electron';
import path from 'path';
import fs from 'fs';

function resolveUnpacked(p: string): string {
  return p.replace('app.asar', 'app.asar.unpacked');
}

export function getFfmpegPath(): string {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const ffmpegStatic: string = require('ffmpeg-static');
  return resolveUnpacked(ffmpegStatic);
}

export function getFfprobePath(): string {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const ffprobeStatic: { path: string } = require('ffprobe-static');
  return resolveUnpacked(ffprobeStatic.path);
}

export function getResourcesRoot(): string {
  if (app.isPackaged) {
    return process.resourcesPath;
  }
  const appPathRes = path.join(app.getAppPath(), 'resources');
  if (fs.existsSync(appPathRes)) {
    return appPathRes;
  }
  return path.join(process.cwd(), 'resources');
}

export function getWhisperBinaryPath(): string {
  const whisperDir = path.join(getResourcesRoot(), 'whisper');
  const cliExe = path.join(whisperDir, 'whisper-cli.exe');
  if (fs.existsSync(cliExe)) {
    return cliExe;
  }
  const mainExe = path.join(whisperDir, 'main.exe');
  if (fs.existsSync(mainExe)) {
    return mainExe;
  }
  return cliExe;
}

export function getBundledModelsDir(): string {
  return path.join(getResourcesRoot(), 'models');
}

export function getUserModelsDir(): string {
  const dir = path.join(app.getPath('userData'), 'models');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function getFontsDir(): string {
  return path.join(getResourcesRoot(), 'fonts');
}

export function getSampleVideoPath(): string {
  return path.join(getResourcesRoot(), 'samples', 'sample.mp4');
}

export function getTempDir(): string {
  const dir = path.join(app.getPath('temp'), 'capsify-jobs');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function getAutosavePath(): string {
  return path.join(app.getPath('userData'), 'autosave.capsify');
}

export function getCleanExitMarkerPath(): string {
  return path.join(app.getPath('userData'), '.clean-exit');
}
