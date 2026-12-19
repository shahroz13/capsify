import path from 'path';
import { BatchItem, BatchJobOptions } from '../../shared/types';
import { probeVideo, exportSubtitlesOrVideo } from './ffmpegService';
import { transcribeMedia, cancelTranscriptionJob } from './whisperService';
import { getLicenseState } from './licenseService';

let batchCancelled = false;
let currentJobId: string | null = null;

export function cancelBatch(): void {
  batchCancelled = true;
  if (currentJobId) {
    cancelTranscriptionJob(currentJobId);
  }
}

export async function runBatchQueue(
  options: BatchJobOptions,
  onItemUpdate: (item: BatchItem) => void
): Promise<void> {
  const license = getLicenseState();
  if (license.tier !== 'pro') {
    throw new Error('Batch mode is a Pro feature. Please activate a Pro license.');
  }

  if (options.items.length > 20) {
    throw new Error('Batch queue is limited to 20 videos maximum.');
  }

  batchCancelled = false;

  for (const entry of options.items) {
    const fileName = path.basename(entry.filePath);

    if (batchCancelled) {
      onItemUpdate({
        id: entry.id,
        filePath: entry.filePath,
        fileName,
        status: 'cancelled',
        progress: 0,
        stageMessage: 'Cancelled',
      });
      continue;
    }

    const jobId = `batch-${entry.id}-${Date.now()}`;
    currentJobId = jobId;

    try {
      onItemUpdate({
        id: entry.id,
        filePath: entry.filePath,
        fileName,
        status: 'transcribing',
        progress: 2,
        stageMessage: 'Probing media...',
      });

      const meta = await probeVideo(entry.filePath);

      const { originalSegments, romanSegments } = await transcribeMedia({
        jobId,
        filePath: entry.filePath,
        duration: meta.duration,
        language: options.language,
        scriptMode: options.scriptMode,
        modelId: options.modelId,
        onProgress: (_stage, pct, _eta, message) => {
          onItemUpdate({
            id: entry.id,
            filePath: entry.filePath,
            fileName,
            status: 'transcribing',
            progress: Math.round(pct * 0.5),
            stageMessage: message,
          });
        },
      });
      const segments = options.scriptMode === 'roman' ? romanSegments : originalSegments;

      if (batchCancelled) {
        onItemUpdate({
          id: entry.id,
          filePath: entry.filePath,
          fileName,
          status: 'cancelled',
          progress: 0,
          stageMessage: 'Cancelled',
        });
        continue;
      }

      const baseName = path.parse(entry.filePath).name;
      const outputPath = path.join(options.exportFolder, `${baseName}_captioned.mp4`);

      onItemUpdate({
        id: entry.id,
        filePath: entry.filePath,
        fileName,
        status: 'exporting',
        progress: 50,
        stageMessage: 'Burning captions into MP4...',
      });

      const exportRes = await exportSubtitlesOrVideo(
        {
          jobId,
          videoPath: entry.filePath,
          segments,
          style: options.style,
          format: 'mp4',
          resolution: options.resolution,
          outputPath,
          videoWidth: meta.width,
          videoHeight: meta.height,
          videoDuration: meta.duration,
        },
        false,
        (prog) => {
          onItemUpdate({
            id: entry.id,
            filePath: entry.filePath,
            fileName,
            status: 'exporting',
            progress: 50 + Math.round(prog.percent * 0.5),
            stageMessage: prog.message,
          });
        }
      );

      if (exportRes.cancelled) {
        onItemUpdate({
          id: entry.id,
          filePath: entry.filePath,
          fileName,
          status: 'cancelled',
          progress: 0,
          stageMessage: 'Cancelled',
        });
      } else if (!exportRes.success) {
        onItemUpdate({
          id: entry.id,
          filePath: entry.filePath,
          fileName,
          status: 'error',
          progress: 0,
          stageMessage: 'Failed',
          error: exportRes.error || 'Export failed',
        });
      } else {
        onItemUpdate({
          id: entry.id,
          filePath: entry.filePath,
          fileName,
          status: 'done',
          progress: 100,
          stageMessage: 'Complete',
          outputPath: exportRes.outputPath,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'CANCELLED' || batchCancelled) {
        onItemUpdate({
          id: entry.id,
          filePath: entry.filePath,
          fileName,
          status: 'cancelled',
          progress: 0,
          stageMessage: 'Cancelled',
        });
      } else {
        onItemUpdate({
          id: entry.id,
          filePath: entry.filePath,
          fileName,
          status: 'error',
          progress: 0,
          stageMessage: 'Failed',
          error: msg,
        });
      }
    } finally {
      currentJobId = null;
    }
  }
}
