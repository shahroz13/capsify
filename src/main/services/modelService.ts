import fs from 'fs';
import path from 'path';
import https from 'https';
import { ModelDownloadProgress, ModelInfo, WhisperModelId } from '../../shared/types';
import { getBundledModelsDir, getUserModelsDir } from '../utils/paths';

const MODEL_CATALOG: Omit<ModelInfo, 'downloaded' | 'filePath'>[] = [
  {
    id: 'tiny',
    name: 'Tiny (Fastest)',
    sizeLabel: '75 MB',
    sizeBytes: 77_691_713,
    speedLabel: 'Ultra Fast (~10x real-time)',
    accuracyLabel: 'Basic accuracy',
    bundled: true,
    proOnly: false,
    downloadUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.bin',
  },
  {
    id: 'base',
    name: 'Base (Balanced)',
    sizeLabel: '142 MB',
    sizeBytes: 147_951_465,
    speedLabel: 'Fast (~5x real-time)',
    accuracyLabel: 'Good accuracy',
    bundled: true,
    proOnly: false,
    downloadUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin',
  },
  {
    id: 'small',
    name: 'Small (High Accuracy)',
    sizeLabel: '466 MB',
    sizeBytes: 487_601_967,
    speedLabel: 'Moderate (~2x real-time)',
    accuracyLabel: 'High accuracy',
    bundled: false,
    proOnly: true,
    downloadUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin',
  },
  {
    id: 'medium',
    name: 'Medium (Studio)',
    sizeLabel: '1.5 GB',
    sizeBytes: 1_533_774_781,
    speedLabel: 'Slower (~0.8x real-time)',
    accuracyLabel: 'Studio accuracy',
    bundled: false,
    proOnly: true,
    downloadUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-medium.bin',
  },
];

export function resolveModelPath(modelId: WhisperModelId): string | null {
  const fileName = `ggml-${modelId}.bin`;
  const userPath = path.join(getUserModelsDir(), fileName);
  if (fs.existsSync(userPath) && fs.statSync(userPath).size > 1_000_000) {
    return userPath;
  }
  const bundledPath = path.join(getBundledModelsDir(), fileName);
  if (fs.existsSync(bundledPath) && fs.statSync(bundledPath).size > 1_000_000) {
    return bundledPath;
  }
  return null;
}

export function listModels(): ModelInfo[] {
  return MODEL_CATALOG.map((item) => {
    const resolved = resolveModelPath(item.id);
    const defaultTarget = item.bundled
      ? path.join(getBundledModelsDir(), `ggml-${item.id}.bin`)
      : path.join(getUserModelsDir(), `ggml-${item.id}.bin`);
    return {
      ...item,
      downloaded: resolved !== null,
      filePath: resolved ?? defaultTarget,
    };
  });
}

const activeDownloads = new Map<WhisperModelId, AbortController>();

export function cancelModelDownload(modelId: WhisperModelId): void {
  const controller = activeDownloads.get(modelId);
  if (controller) {
    controller.abort();
    activeDownloads.delete(modelId);
  }
}

function followRedirectsAndDownload(
  url: string,
  destPartPath: string,
  modelId: WhisperModelId,
  expectedBytes: number,
  signal: AbortSignal,
  onProgress: (progress: ModelDownloadProgress) => void,
  redirectCount = 0
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (redirectCount > 6) {
      reject(new Error('Too many redirects while downloading model.'));
      return;
    }

    const req = https.get(url, { signal }, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const nextUrl = res.headers.location.startsWith('http')
          ? res.headers.location
          : new URL(res.headers.location, url).toString();
        res.resume();
        followRedirectsAndDownload(
          nextUrl,
          destPartPath,
          modelId,
          expectedBytes,
          signal,
          onProgress,
          redirectCount + 1
        )
          .then(resolve)
          .catch(reject);
        return;
      }

      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`Download failed with HTTP ${res.statusCode}`));
        return;
      }

      const totalBytes = Number(res.headers['content-length']) || expectedBytes;
      let downloadedBytes = 0;
      const fileStream = fs.createWriteStream(destPartPath);

      res.on('data', (chunk: Buffer) => {
        downloadedBytes += chunk.length;
        const percent = totalBytes > 0 ? Math.min(99, Math.round((downloadedBytes / totalBytes) * 100)) : 0;
        onProgress({
          modelId,
          percent,
          downloadedBytes,
          totalBytes,
        });
      });

      res.pipe(fileStream);

      fileStream.on('finish', () => {
        fileStream.close(() => {
          onProgress({
            modelId,
            percent: 100,
            downloadedBytes: totalBytes,
            totalBytes,
          });
          resolve();
        });
      });

      fileStream.on('error', (err) => {
        fileStream.close();
        reject(err);
      });
    });

    req.on('error', (err) => {
      reject(err);
    });
  });
}

export async function downloadModel(
  modelId: WhisperModelId,
  onProgress: (progress: ModelDownloadProgress) => void
): Promise<{ success: boolean; error?: string }> {
  const entry = MODEL_CATALOG.find((m) => m.id === modelId);
  if (!entry) {
    return { success: false, error: `Unknown model: ${modelId}` };
  }

  const destPath = path.join(getUserModelsDir(), `ggml-${modelId}.bin`);
  const partPath = `${destPath}.part`;

  const controller = new AbortController();
  activeDownloads.set(modelId, controller);

  try {
    await followRedirectsAndDownload(
      entry.downloadUrl,
      partPath,
      modelId,
      entry.sizeBytes,
      controller.signal,
      onProgress
    );
    if (fs.existsSync(destPath)) {
      fs.unlinkSync(destPath);
    }
    fs.renameSync(partPath, destPath);
    return { success: true };
  } catch (err) {
    if (fs.existsSync(partPath)) {
      try {
        fs.unlinkSync(partPath);
      } catch {
        // ignore
      }
    }
    const msg = err instanceof Error ? err.message : String(err);
    if (controller.signal.aborted) {
      return { success: false, error: 'Download cancelled.' };
    }
    return { success: false, error: msg };
  } finally {
    activeDownloads.delete(modelId);
  }
}
