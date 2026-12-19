import React, { useState } from 'react';
import {
  Layers,
  Plus,
  Play,
  XCircle,
  Trash2,
  RotateCcw,
  FolderOpen,
  Lock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  BatchItem,
  CaptionPresetId,
  CustomCaptionPreset,
  ExportResolution,
  LicenseState,
  ModelInfo,
  ScriptMode,
  WhisperModelId,
} from '../../shared/types';
import { CAPTION_PRESETS } from '../../shared/presets';
import { SUPPORTED_LANGUAGES } from '../../shared/languages';

interface BatchViewProps {
  license: LicenseState | null;
  models: ModelInfo[];
  defaultModel: WhisperModelId;
  defaultPreset: CaptionPresetId;
  customPresets: CustomCaptionPreset[];
  defaultExportFolder: string;
  items: BatchItem[];
  onChangeItems: React.Dispatch<React.SetStateAction<BatchItem[]>>;
  isRunning: boolean;
  onStartBatch: (opts: {
    items: { id: string; filePath: string }[];
    language: string;
    scriptMode: ScriptMode;
    modelId: WhisperModelId;
    presetId: string;
    resolution: ExportResolution;
    exportFolder: string;
  }) => void;
  onCancelBatch: () => void;
  onOpenSettings: () => void;
}

export const BatchView: React.FC<BatchViewProps> = ({
  license,
  models,
  defaultModel,
  defaultPreset,
  customPresets,
  defaultExportFolder,
  items,
  onChangeItems,
  isRunning,
  onStartBatch,
  onCancelBatch,
  onOpenSettings,
}) => {
  const [language, setLanguage] = useState('en');
  const [scriptMode, setScriptMode] = useState<ScriptMode>('original');
  const [modelId, setModelId] = useState<WhisperModelId>(defaultModel);
  const [presetId, setPresetId] = useState<string>(defaultPreset);
  const [resolution, setResolution] = useState<ExportResolution>('1080x1920');
  const [exportFolder, setExportFolder] = useState(defaultExportFolder);

  const isPro = license?.tier === 'pro';

  if (!isPro) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-md text-center space-y-4 p-8 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <div className="w-12 h-12 mx-auto rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Batch Mode is a Pro Feature
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Process up to 20 videos sequentially with one preset, auto-retry on failure, and all
            languages unlocked.
          </p>
          <button
            onClick={onOpenSettings}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold"
          >
            Activate Pro License
          </button>
        </div>
      </div>
    );
  }

  const handleAddFiles = async () => {
    const paths = await window.capsify.openMediaDialog(true);
    if (paths.length === 0) return;
    onChangeItems((prev) => {
      const existing = new Set(prev.map((p) => p.filePath));
      const added: BatchItem[] = paths
        .filter((p) => !existing.has(p))
        .slice(0, Math.max(0, 20 - prev.length))
        .map((p, i) => ({
          id: `b-${Date.now()}-${i}`,
          filePath: p,
          fileName: p.split(/[\\/]/).pop() || p,
          status: 'queued',
          progress: 0,
          stageMessage: 'Queued',
        }));
      return [...prev, ...added];
    });
  };

  const handleRetryItem = (item: BatchItem) => {
    if (isRunning) return;
    onStartBatch({
      items: [{ id: item.id, filePath: item.filePath }],
      language,
      scriptMode,
      modelId,
      presetId,
      resolution,
      exportFolder,
    });
  };

  const handleStartAll = () => {
    const pending = items.filter((i) => i.status === 'queued' || i.status === 'error' || i.status === 'cancelled');
    if (pending.length === 0) return;
    onStartBatch({
      items: pending.map((i) => ({ id: i.id, filePath: i.filePath })),
      language,
      scriptMode,
      modelId,
      presetId,
      resolution,
      exportFolder,
    });
  };

  return (
    <div className="flex-1 flex flex-col p-6 overflow-hidden">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            Batch Queue ({items.length}/20)
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Apply the same caption style across up to 20 videos sequentially.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={isRunning || items.length >= 20}
            onClick={handleAddFiles}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold disabled:opacity-40"
          >
            <Plus className="w-4 h-4" />
            Add Videos
          </button>

          {isRunning ? (
            <button
              onClick={onCancelBatch}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
            >
              <XCircle className="w-4 h-4" />
              Cancel Queue
            </button>
          ) : (
            <button
              disabled={items.length === 0}
              onClick={handleStartAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-40"
            >
              <Play className="w-4 h-4" />
              Start Batch
            </button>
          )}
        </div>
      </div>

      {/* Batch Options */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5 p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
        <div>
          <label className="block text-[11px] font-medium text-zinc-400 mb-1">Language</label>
          <select
            disabled={isRunning}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-zinc-400 mb-1">Model</label>
          <select
            disabled={isRunning}
            value={modelId}
            onChange={(e) => setModelId(e.target.value as WhisperModelId)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100"
          >
            {models
              .filter((m) => m.downloaded)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-zinc-400 mb-1">
            Preset (Applied to All)
          </label>
          <select
            disabled={isRunning}
            value={presetId}
            onChange={(e) => setPresetId(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100"
          >
            {customPresets.length > 0 && (
              <optgroup label="Custom Presets">
                {customPresets.map((cp) => (
                  <option key={cp.id} value={cp.id}>
                    ★ {cp.name}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="Built-in Presets">
              {CAPTION_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-zinc-400 mb-1">Resolution</label>
          <select
            disabled={isRunning}
            value={resolution}
            onChange={(e) => setResolution(e.target.value as ExportResolution)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100"
          >
            <option value="original">Original</option>
            <option value="1080x1920">1080×1920 (9:16)</option>
            <option value="1080x1080">1080×1080 (1:1)</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-zinc-400 mb-1">Output Folder</label>
          <button
            disabled={isRunning}
            onClick={async () => {
              const f = await window.capsify.selectFolderDialog();
              if (f) setExportFolder(f);
            }}
            className="w-full text-left truncate bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-300 hover:border-indigo-500"
          >
            {exportFolder}
          </button>
        </div>
      </div>

      {/* Queue List */}
      {(language === 'hi' || language === 'ur') && (
        <div className="mb-3 flex items-center justify-between px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800">
          <span className="text-xs text-zinc-300 font-medium">
            Roman script (Hinglish) for Hindi/Urdu batch
          </span>
          <input
            type="checkbox"
            disabled={isRunning}
            checked={scriptMode === 'roman'}
            onChange={(e) => setScriptMode(e.target.checked ? 'roman' : 'original')}
            className="accent-indigo-500 w-4 h-4 cursor-pointer"
          />
        </div>
      )}
      <div className="flex-1 overflow-y-auto space-y-2">
        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-500 text-sm border-2 border-dashed border-zinc-800 rounded-2xl">
            Click &ldquo;Add Videos&rdquo; to queue up to 20 files.
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center gap-4"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                    {item.fileName}
                  </span>
                  <span className="text-xs text-zinc-400 shrink-0">{item.stageMessage}</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-zinc-800 mt-2 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      item.status === 'done'
                        ? 'bg-emerald-500'
                        : item.status === 'error'
                          ? 'bg-red-500'
                          : 'bg-indigo-500'
                    }`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
                {item.error && (
                  <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {item.error}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {item.status === 'done' && item.outputPath && (
                  <button
                    onClick={() => window.capsify.openFolder(item.outputPath!)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 text-xs font-medium"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <FolderOpen className="w-3.5 h-3.5" />
                  </button>
                )}
                {item.status === 'error' && !isRunning && (
                  <button
                    onClick={() => handleRetryItem(item)}
                    title="Retry"
                    className="p-1.5 rounded-lg bg-amber-500/15 text-amber-400 hover:bg-amber-500/25"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                {!isRunning && (
                  <button
                    onClick={() => onChangeItems((prev) => prev.filter((p) => p.id !== item.id))}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-zinc-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
