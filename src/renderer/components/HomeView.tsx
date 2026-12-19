import React, { useState, useCallback } from 'react';
import {
  UploadCloud,
  FolderOpen,
  Languages,
  Cpu,
  XCircle,
  AlertCircle,
  Sparkles,
  Lock,
  Play,
  FileCode2,
  Clock,
} from 'lucide-react';
import {
  LicenseState,
  ModelInfo,
  RecentProjectEntry,
  ScriptMode,
  TranscribeProgress,
  WhisperModelId,
} from '../../shared/types';
import { SUPPORTED_LANGUAGES } from '../../shared/languages';
import { formatEta } from '../utils/format';

interface HomeViewProps {
  models: ModelInfo[];
  selectedModel: WhisperModelId;
  onSelectModel: (id: WhisperModelId) => void;
  selectedLanguage: string;
  onSelectLanguage: (code: string) => void;
  scriptMode: ScriptMode;
  onChangeScriptMode: (mode: ScriptMode) => void;
  onStartTranscribe: (filePath: string) => void;
  isTranscribing: boolean;
  progress: TranscribeProgress | null;
  onCancelTranscribe: () => void;
  error: string | null;
  license: LicenseState | null;
  onTrySample: () => void;
  onOpenProject: () => void;
  onOpenRecentProject: (filePath: string) => void;
  recentProjects: RecentProjectEntry[];
}

const ACCEPTED_EXTS = ['.mp4', '.mov', '.mkv', '.webm', '.mp3', '.wav'];

export const HomeView: React.FC<HomeViewProps> = ({
  models,
  selectedModel,
  onSelectModel,
  selectedLanguage,
  onSelectLanguage,
  scriptMode,
  onChangeScriptMode,
  onStartTranscribe,
  isTranscribing,
  progress,
  onCancelTranscribe,
  error,
  license,
  onTrySample,
  onOpenProject,
  onOpenRecentProject,
  recentProjects,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const isPro = license?.tier === 'pro';
  const showRomanToggle = selectedLanguage === 'hi' || selectedLanguage === 'ur';

  const handleFile = useCallback(
    (filePath: string) => {
      setLocalError(null);
      const lower = filePath.toLowerCase();
      const valid = ACCEPTED_EXTS.some((ext) => lower.endsWith(ext));
      if (!valid) {
        setLocalError(
          `Unsupported file format. Accepted formats: ${ACCEPTED_EXTS.join(', ')}`
        );
        return;
      }
      onStartTranscribe(filePath);
    },
    [onStartTranscribe]
  );

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isTranscribing) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const resolvedPath = window.capsify.getFilePath(file);
    if (resolvedPath) {
      handleFile(resolvedPath);
    } else {
      setLocalError('Could not read dropped file path. Try using Browse instead.');
    }
  };

  const handleBrowse = async () => {
    if (isTranscribing) return;
    const paths = await window.capsify.openMediaDialog(false);
    if (paths.length > 0) {
      handleFile(paths[0]);
    }
  };

  const displayedError = localError || error;

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 overflow-y-auto">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            100% Offline AI Captions
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Create Viral Captions Offline
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Drop a video or audio file to generate word-level captions for Shorts, Reels &amp; TikTok.
          </p>
        </div>

        {/* Configuration Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">
              <Languages className="w-3.5 h-3.5 text-indigo-400" />
              Language
            </label>
            <select
              disabled={isTranscribing}
              value={selectedLanguage}
              onChange={(e) => onSelectLanguage(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {SUPPORTED_LANGUAGES.map((lang) => {
                const locked = lang.proOnly && !isPro;
                return (
                  <option key={lang.code} value={lang.code} disabled={locked}>
                    {lang.name} ({lang.nativeName}){locked ? ' [Pro]' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">
              <Cpu className="w-3.5 h-3.5 text-indigo-400" />
              Whisper Model
            </label>
            <select
              disabled={isTranscribing}
              value={selectedModel}
              onChange={(e) => onSelectModel(e.target.value as WhisperModelId)}
              className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {models.map((m) => {
                const locked = m.proOnly && !isPro;
                const disabled = !m.downloaded || locked;
                return (
                  <option key={m.id} value={m.id} disabled={disabled}>
                    {m.name} — {m.speedLabel}
                    {!m.downloaded ? ' (Not Downloaded)' : locked ? ' [Pro]' : ''}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Secondary Roman script toggle (only shown when Hindi or Urdu is selected) */}
        {showRomanToggle && (
          <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800">
            <div>
              <span className="text-xs font-semibold text-zinc-200">
                Roman script (Hinglish)
              </span>
              <p className="text-[11px] text-zinc-400">
                Output captions in Latin letters instead of Devanagari/Arabic script
              </p>
            </div>
            <input
              type="checkbox"
              disabled={isTranscribing}
              checked={scriptMode === 'roman'}
              onChange={(e) => onChangeScriptMode(e.target.checked ? 'roman' : 'original')}
              className="accent-indigo-500 w-4 h-4 cursor-pointer"
            />
          </div>
        )}

        {/* Dropzone or Progress */}
        {isTranscribing && progress ? (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center space-y-5 shadow-xl">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-indigo-400 uppercase tracking-wider">
                {progress.stage}
              </p>
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {progress.message}
              </h2>
            </div>

            <div className="space-y-2">
              <div className="w-full h-3 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                <span>{progress.percent}%</span>
                <span>{formatEta(progress.etaSeconds)}</span>
              </div>
            </div>

            <button
              onClick={onCancelTranscribe}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/25 transition-colors"
            >
              <XCircle className="w-4 h-4" />
              Cancel Transcription
            </button>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={handleBrowse}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition-all ${
              isDragging
                ? 'border-indigo-500 bg-indigo-500/10 scale-[1.01]'
                : 'border-zinc-300 dark:border-zinc-700 bg-white/60 dark:bg-zinc-900/50 hover:border-indigo-500/60 hover:bg-zinc-100/60 dark:hover:bg-zinc-900'
            }`}
          >
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <UploadCloud className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
              Drop video here
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1.5 mb-5">
              Supports MP4, MOV, MKV, WebM, MP3, WAV (up to 30 minutes)
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleBrowse();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 transition-colors"
              >
                <FolderOpen className="w-4 h-4" />
                Browse Files
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onTrySample();
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-sm font-medium border border-zinc-700 transition-colors"
              >
                <Play className="w-4 h-4 text-indigo-400" />
                Try with sample
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenProject();
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-sm font-medium border border-zinc-700 transition-colors"
              >
                <FileCode2 className="w-4 h-4 text-zinc-400" />
                Open .capsify
              </button>
            </div>
          </div>
        )}

        {displayedError && (
          <div className="flex items-start gap-2.5 p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>{displayedError}</div>
          </div>
        )}

        {recentProjects.length > 0 && !isTranscribing && (
          <div className="p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
              <Clock className="w-3.5 h-3.5" />
              Recent Projects
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {recentProjects.slice(0, 4).map((rp) => (
                <button
                  key={rp.filePath}
                  onClick={() => onOpenRecentProject(rp.filePath)}
                  className="text-left px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-indigo-500/50 transition-colors"
                >
                  <div className="text-xs font-semibold text-zinc-200 truncate">{rp.name}</div>
                  <div className="text-[11px] text-zinc-500 truncate">{rp.filePath}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {!isPro && (
          <div className="flex items-center justify-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <Lock className="w-3.5 h-3.5" />
            <span>
              {license?.graceWarning
                ? license.graceWarning
                : license?.tier === 'free'
                  ? 'Free Trial: max 60s video, 3 watermarked exports. Upgrade in Settings.'
                  : 'Lite Plan: 6 presets, unlimited exports. Upgrade to Pro for Batch & all languages.'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
