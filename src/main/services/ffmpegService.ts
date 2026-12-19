import { spawn, ChildProcess } from 'child_process';
import fs from 'fs';
import path from 'path';
import {
  ExportOptions,
  ExportProgress,
  ExportResult,
  VideoMetadata,
} from '../../shared/types';
import { getFfmpegPath, getFfprobePath, getFontsDir, getTempDir } from '../utils/paths';
import { getVideoEffect } from '../../shared/videoEffects';
import { generateAss, generateSrt, generateVtt } from './subtitleService';

const activeJobs = new Map<string, { proc: ChildProcess | null; cancelled: boolean }>();

export function cancelFfmpegJob(jobId: string): void {
  const job = activeJobs.get(jobId);
  if (job) {
    job.cancelled = true;
    if (job.proc && !job.proc.killed) {
      job.proc.kill('SIGTERM');
    }
  }
}

export function checkDiskSpace(targetDir: string, minBytes = 200 * 1024 * 1024): void {
  try {
    const dir = fs.existsSync(targetDir) ? targetDir : path.dirname(targetDir);
    const stats = fs.statfsSync(dir);
    const freeBytes = stats.bavail * stats.bsize;
    if (freeBytes < minBytes) {
      const freeMb = Math.round(freeBytes / (1024 * 1024));
      throw new Error(`Low disk space (${freeMb} MB free). Please free up at least 200 MB.`);
    }
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Low disk space')) {
      throw err;
    }
    // If statfs fails on an unmounted path, let downstream handle it
  }
}

function escapeFfmpegFilterPath(p: string): string {
  return p.replace(/\\/g, '/').replace(/^([A-Za-z]):/, '$1\\:').replace(/'/g, "\\'");
}

function parseTimeToSeconds(timeStr: string): number {
  const match = timeStr.match(/(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!match) return 0;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

export function probeVideo(filePath: string): Promise<VideoMetadata> {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(filePath)) {
      reject(new Error(`File not found: ${filePath}`));
      return;
    }

    const ffprobe = getFfprobePath();
    const args = [
      '-v',
      'quiet',
      '-print_format',
      'json',
      '-show_format',
      '-show_streams',
      filePath,
    ];

    const proc = spawn(ffprobe, args, { windowsHide: true });
    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (d) => {
      stdout += d.toString();
    });
    proc.stderr.on('data', (d) => {
      stderr += d.toString();
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to run ffprobe: ${err.message}`));
    });

    proc.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Unsupported or corrupted media file. ${stderr.slice(0, 200)}`));
        return;
      }

      try {
        const parsed = JSON.parse(stdout) as {
          format?: { duration?: string; size?: string };
          streams?: Array<{ codec_type?: string; width?: number; height?: number }>;
        };
        const streams = parsed.streams || [];
        const videoStream = streams.find((s) => s.codec_type === 'video');
        const audioStream = streams.find((s) => s.codec_type === 'audio');
        const duration = Number(parsed.format?.duration || 0);
        const fileSize = Number(parsed.format?.size || fs.statSync(filePath).size);

        if (!audioStream) {
          reject(new Error('This file has no audio track to transcribe.'));
          return;
        }

        if (duration <= 0 || Number.isNaN(duration)) {
          reject(new Error('Could not determine media duration.'));
          return;
        }

        if (duration > 30 * 60 + 5) {
          reject(new Error('Media exceeds the 30-minute maximum supported length.'));
          return;
        }

        resolve({
          filePath,
          fileName: path.basename(filePath),
          duration,
          width: videoStream?.width || 1080,
          height: videoStream?.height || 1920,
          hasAudio: true,
          fileSize,
        });
      } catch {
        reject(new Error('Failed to parse media metadata.'));
      }
    });
  });
}

export function extractAudioWav(
  jobId: string,
  inputPath: string,
  outputWavPath: string,
  durationSeconds: number,
  onProgress: (percent: number, etaSeconds: number | null) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    checkDiskSpace(path.dirname(outputWavPath));

    const ffmpeg = getFfmpegPath();
    const args = [
      '-y',
      '-i',
      inputPath,
      '-vn',
      '-af',
      'highpass=f=80,lowpass=f=8000,dynaudnorm',
      '-acodec',
      'pcm_s16le',
      '-ar',
      '16000',
      '-ac',
      '1',
      outputWavPath,
    ];

    const startTime = Date.now();
    const proc = spawn(ffmpeg, args, { windowsHide: true });
    activeJobs.set(jobId, { proc, cancelled: false });

    let stderrTail = '';
    proc.stderr.on('data', (chunk: Buffer) => {
      const text = chunk.toString();
      stderrTail = (stderrTail + text).slice(-1500);
      const timeMatch = text.match(/time=(\d+:\d+:\d+(?:\.\d+)?)/);
      if (timeMatch && durationSeconds > 0) {
        const current = parseTimeToSeconds(timeMatch[1]);
        const pct = Math.min(99, Math.max(0, Math.round((current / durationSeconds) * 100)));
        const elapsed = (Date.now() - startTime) / 1000;
        const eta = pct > 3 ? Math.max(0, Math.round((elapsed / pct) * (100 - pct))) : null;
        onProgress(pct, eta);
      }
    });

    proc.on('error', (err) => {
      activeJobs.delete(jobId);
      reject(new Error(`FFmpeg failed to start: ${err.message}`));
    });

    proc.on('close', (code) => {
      const state = activeJobs.get(jobId);
      activeJobs.delete(jobId);
      if (state?.cancelled) {
        reject(new Error('CANCELLED'));
        return;
      }
      if (code !== 0) {
        reject(new Error(`Audio extraction failed (exit ${code}): ${stderrTail.slice(-300)}`));
        return;
      }
      onProgress(100, 0);
      resolve();
    });
  });
}

export async function exportSubtitlesOrVideo(
  options: ExportOptions,
  addFreeWatermark: boolean,
  onProgress: (progress: ExportProgress) => void
): Promise<ExportResult> {
  const { jobId, videoPath, segments, style, format, resolution, outputPath, videoWidth, videoHeight, videoDuration } =
    options;

  try {
    checkDiskSpace(path.dirname(outputPath));
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });

    if (format === 'srt') {
      const content = generateSrt(segments, style);
      fs.writeFileSync(outputPath, content, 'utf-8');
      onProgress({ jobId, percent: 100, etaSeconds: 0, message: 'SRT exported' });
      return { success: true, outputPath };
    }

    if (format === 'vtt') {
      const content = generateVtt(segments, style);
      fs.writeFileSync(outputPath, content, 'utf-8');
      onProgress({ jobId, percent: 100, etaSeconds: 0, message: 'VTT exported' });
      return { success: true, outputPath };
    }

    const targetW =
      resolution === '1080x1920' ? 1080 : resolution === '1080x1080' ? 1080 : videoWidth || 1080;
    const targetH =
      resolution === '1080x1920' ? 1920 : resolution === '1080x1080' ? 1080 : videoHeight || 1920;

    const assContent = generateAss(segments, style, targetW, targetH, addFreeWatermark);

    if (format === 'ass') {
      fs.writeFileSync(outputPath, assContent, 'utf-8');
      onProgress({ jobId, percent: 100, etaSeconds: 0, message: 'ASS exported' });
      return { success: true, outputPath };
    }

    // MP4 burn-in export
    const tempAssPath = path.join(getTempDir(), `${jobId}.ass`);
    fs.writeFileSync(tempAssPath, assContent, 'utf-8');

    const fontsDir = getFontsDir();
    const escapedAss = escapeFfmpegFilterPath(tempAssPath);
    const escapedFonts = escapeFfmpegFilterPath(fontsDir);

    const scaleFilter =
      resolution === 'original'
        ? 'scale=trunc(iw/2)*2:trunc(ih/2)*2'
        : `scale=${targetW}:${targetH}:force_original_aspect_ratio=decrease,pad=${targetW}:${targetH}:(ow-iw)/2:(oh-ih)/2:black`;

    const effectFilter = getVideoEffect(style.videoEffect).ffmpegFilter;
    const vf = [scaleFilter, effectFilter, `ass='${escapedAss}':fontsdir='${escapedFonts}'`]
      .filter(Boolean)
      .join(',');

    const ffmpeg = getFfmpegPath();
    const args = [
      '-y',
      '-i',
      videoPath,
      '-vf',
      vf,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '18',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      outputPath,
    ];

    try {
      await new Promise<void>((resolve, reject) => {
        const startTime = Date.now();
        const proc = spawn(ffmpeg, args, { windowsHide: true });
        activeJobs.set(jobId, { proc, cancelled: false });

        let stderrTail = '';
        proc.stderr.on('data', (chunk: Buffer) => {
          const text = chunk.toString();
          stderrTail = (stderrTail + text).slice(-2000);
          const timeMatch = text.match(/time=(\d+:\d+:\d+(?:\.\d+)?)/);
          if (timeMatch && videoDuration > 0) {
            const current = parseTimeToSeconds(timeMatch[1]);
            const pct = Math.min(99, Math.max(1, Math.round((current / videoDuration) * 100)));
            const elapsed = (Date.now() - startTime) / 1000;
            const eta = pct > 2 ? Math.max(0, Math.round((elapsed / pct) * (100 - pct))) : null;
            onProgress({
              jobId,
              percent: pct,
              etaSeconds: eta,
              message: `Rendering video (${pct}%)...`,
            });
          }
        });

        proc.on('error', (err) => {
          activeJobs.delete(jobId);
          reject(new Error(`FFmpeg export failed to start: ${err.message}`));
        });

        proc.on('close', (code) => {
          const state = activeJobs.get(jobId);
          activeJobs.delete(jobId);
          if (state?.cancelled) {
            reject(new Error('CANCELLED'));
            return;
          }
          if (code !== 0) {
            reject(new Error(`FFmpeg export failed (exit ${code}): ${stderrTail.slice(-350)}`));
            return;
          }
          resolve();
        });
      });

      onProgress({ jobId, percent: 100, etaSeconds: 0, message: 'Export complete!' });
      return { success: true, outputPath };
    } finally {
      if (fs.existsSync(tempAssPath)) {
        try {
          fs.unlinkSync(tempAssPath);
        } catch {
          // ignore
        }
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (fs.existsSync(outputPath)) {
      try {
        fs.unlinkSync(outputPath);
      } catch {
        // ignore
      }
    }
    if (msg === 'CANCELLED') {
      return { success: false, cancelled: true, error: 'Export cancelled.' };
    }
    return { success: false, error: msg };
  }
}
