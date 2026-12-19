import { spawn, ChildProcess } from 'child_process';
import fs from 'fs';
import path from 'path';
import { CaptionSegment, ScriptMode, WhisperModelId, WordTimestamp } from '../../shared/types';
import { transliterateSegmentsToRoman } from '../../shared/transliterate';
import { getTempDir, getWhisperBinaryPath } from '../utils/paths';
import { resolveModelPath } from './modelService';
import { extractAudioWav, cancelFfmpegJob } from './ffmpegService';

interface ActiveWhisperJob {
  proc: ChildProcess | null;
  cancelled: boolean;
}

const activeWhisperJobs = new Map<string, ActiveWhisperJob>();

export function cancelTranscriptionJob(jobId: string): void {
  cancelFfmpegJob(jobId);
  const job = activeWhisperJobs.get(jobId);
  if (job) {
    job.cancelled = true;
    if (job.proc && !job.proc.killed) {
      job.proc.kill('SIGTERM');
    }
  }
}

interface WhisperJsonToken {
  text: string;
  timestamps?: { from: string; to: string };
  offsets?: { from: number; to: number };
}

interface WhisperJsonSegment {
  timestamps?: { from: string; to: string };
  offsets?: { from: number; to: number };
  text: string;
  tokens?: WhisperJsonToken[];
}

interface WhisperJsonOutput {
  transcription?: WhisperJsonSegment[];
}

function parseTimestampMs(ts: string): number {
  const m = ts.match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (!m) return 0;
  return (
    (Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])) * 1000 + Number(m[4].padEnd(3, '0'))
  );
}

function isSpecialToken(text: string): boolean {
  const trimmed = text.trim();
  return trimmed.startsWith('[') && trimmed.endsWith(']');
}

function buildWordsFromTokens(
  segId: string,
  tokens: WhisperJsonToken[] | undefined,
  segText: string,
  segStartSec: number,
  segEndSec: number
): WordTimestamp[] {
  if (!tokens || tokens.length === 0) {
    const rawWords = segText.trim().split(/\s+/).filter(Boolean);
    const dur = Math.max(0.1, segEndSec - segStartSec);
    const step = dur / Math.max(1, rawWords.length);
    return rawWords.map((w, i) => ({
      id: `${segId}-w-${i}`,
      text: w,
      start: Number((segStartSec + i * step).toFixed(3)),
      end: Number((segStartSec + (i + 1) * step).toFixed(3)),
    }));
  }

  const words: WordTimestamp[] = [];
  let currentText = '';
  let currentStart = segStartSec;
  let currentEnd = segStartSec;

  const flush = () => {
    const clean = currentText.trim();
    if (clean) {
      words.push({
        id: `${segId}-w-${words.length}`,
        text: clean,
        start: Number(currentStart.toFixed(3)),
        end: Number(Math.max(currentStart + 0.05, currentEnd).toFixed(3)),
      });
    }
    currentText = '';
  };

  for (const tok of tokens) {
    if (isSpecialToken(tok.text)) continue;

    const tStart =
      tok.offsets?.from !== undefined
        ? tok.offsets.from / 1000
        : tok.timestamps?.from
          ? parseTimestampMs(tok.timestamps.from) / 1000
          : currentEnd;
    const tEnd =
      tok.offsets?.to !== undefined
        ? tok.offsets.to / 1000
        : tok.timestamps?.to
          ? parseTimestampMs(tok.timestamps.to) / 1000
          : tStart + 0.15;

    if (tok.text.startsWith(' ') && currentText.trim().length > 0) {
      flush();
      currentStart = tStart;
      currentEnd = tEnd;
      currentText = tok.text;
    } else {
      if (currentText.length === 0) {
        currentStart = tStart;
      }
      currentEnd = Math.max(currentEnd, tEnd);
      currentText += tok.text;
    }
  }
  flush();

  if (words.length === 0 && segText.trim()) {
    return buildWordsFromTokens(segId, undefined, segText, segStartSec, segEndSec);
  }
  return words;
}

export async function transcribeMedia(params: {
  jobId: string;
  filePath: string;
  duration: number;
  language: string;
  scriptMode?: ScriptMode;
  modelId: WhisperModelId;
  onProgress: (stage: 'extracting' | 'transcribing' | 'finalizing', percent: number, etaSeconds: number | null, message: string) => void;
}): Promise<{
  originalSegments: CaptionSegment[];
  romanSegments: CaptionSegment[];
  detectedLanguage?: string;
}> {
  const { jobId, filePath, duration, language, scriptMode, modelId, onProgress } = params;

  const modelPath = resolveModelPath(modelId);
  if (!modelPath) {
    throw new Error(`Whisper model "${modelId}" is not downloaded. Please download it in Settings.`);
  }

  const whisperExe = getWhisperBinaryPath();
  if (!fs.existsSync(whisperExe)) {
    throw new Error(`Whisper binary not found at ${whisperExe}`);
  }

  const tempDir = getTempDir();
  const wavPath = path.join(tempDir, `${jobId}.wav`);
  const outPrefix = path.join(tempDir, `${jobId}_out`);
  const jsonPath = `${outPrefix}.json`;

  try {
    onProgress('extracting', 2, null, 'Extracting 16kHz mono audio...');
    await extractAudioWav(jobId, filePath, wavPath, duration, (pct, eta) => {
      onProgress('extracting', Math.round(pct * 0.25), eta, `Extracting audio (${pct}%)...`);
    });

    onProgress('transcribing', 26, null, 'Starting offline Whisper transcription...');

    const args = [
      '-m',
      modelPath,
      '-f',
      wavPath,
      '-l',
      language || 'auto',
      '-sns',
      '-ojf',
      '-of',
      outPrefix,
      '-pp',
    ];

    if (scriptMode === 'roman' && (language === 'hi' || language === 'ur')) {
      args.push(
        '--prompt',
        'Aaj hum baat karenge ki short form videos par captions kaise lagate hain.'
      );
    }

    await new Promise<void>((resolve, reject) => {
      const startTime = Date.now();
      const proc = spawn(whisperExe, args, {
        windowsHide: true,
        cwd: path.dirname(whisperExe),
      });
      activeWhisperJobs.set(jobId, { proc, cancelled: false });

      let stderrTail = '';
      const handleOutput = (chunk: Buffer) => {
        const text = chunk.toString();
        stderrTail = (stderrTail + text).slice(-2000);
        const progressMatch = text.match(/progress\s*=\s*(\d+)%/i);
        if (progressMatch) {
          const wPct = Math.min(100, Math.max(0, Number(progressMatch[1])));
          const overall = 26 + Math.round(wPct * 0.7);
          const elapsed = (Date.now() - startTime) / 1000;
          const eta = wPct > 4 ? Math.max(0, Math.round((elapsed / wPct) * (100 - wPct))) : null;
          onProgress('transcribing', overall, eta, `Transcribing (${wPct}%)...`);
        }
      };

      proc.stdout.on('data', handleOutput);
      proc.stderr.on('data', handleOutput);

      proc.on('error', (err) => {
        activeWhisperJobs.delete(jobId);
        reject(new Error(`Whisper failed to start: ${err.message}`));
      });

      proc.on('close', (code) => {
        const state = activeWhisperJobs.get(jobId);
        activeWhisperJobs.delete(jobId);
        if (state?.cancelled) {
          reject(new Error('CANCELLED'));
          return;
        }
        if (code !== 0) {
          reject(new Error(`Whisper crashed (exit ${code}): ${stderrTail.slice(-300)}`));
          return;
        }
        resolve();
      });
    });

    onProgress('finalizing', 97, 0, 'Parsing word-level timestamps...');

    if (!fs.existsSync(jsonPath)) {
      throw new Error('Whisper completed but did not produce a JSON transcript.');
    }

    const raw = fs.readFileSync(jsonPath, 'utf-8');
    const parsed = JSON.parse(raw) as WhisperJsonOutput & { result?: { language?: string } };
    const rawSegments = parsed.transcription || [];

    const originalSegments: CaptionSegment[] = rawSegments
      .filter((s) => s.text && s.text.trim().length > 0 && !isSpecialToken(s.text))
      .map((s, idx) => {
        const segId = `seg-${idx}-${Date.now()}`;
        const startSec =
          s.offsets?.from !== undefined
            ? s.offsets.from / 1000
            : s.timestamps?.from
              ? parseTimestampMs(s.timestamps.from) / 1000
              : 0;
        const endSec =
          s.offsets?.to !== undefined
            ? s.offsets.to / 1000
            : s.timestamps?.to
              ? parseTimestampMs(s.timestamps.to) / 1000
              : startSec + 1;

        const words = buildWordsFromTokens(segId, s.tokens, s.text, startSec, endSec);
        return {
          id: segId,
          start: Number(startSec.toFixed(3)),
          end: Number(Math.max(startSec + 0.1, endSec).toFixed(3)),
          text: words.map((w) => w.text).join(' '),
          words,
        };
      });

    const romanSegments = transliterateSegmentsToRoman(originalSegments);

    onProgress('finalizing', 100, 0, 'Done!');
    return {
      originalSegments,
      romanSegments,
      detectedLanguage: parsed.result?.language,
    };
  } finally {
    for (const tempFile of [wavPath, jsonPath]) {
      if (fs.existsSync(tempFile)) {
        try {
          fs.unlinkSync(tempFile);
        } catch {
          // ignore
        }
      }
    }
  }
}
