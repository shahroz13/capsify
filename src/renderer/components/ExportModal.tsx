import React, { useState } from 'react';
import {
  X,
  Download,
  FolderOpen,
  CheckCircle2,
  AlertCircle,
  XCircle,
} from 'lucide-react';
import {
  CaptionSegment,
  CaptionStyle,
  ExportFormat,
  ExportProgress,
  ExportResolution,
  LicenseState,
  VideoMetadata,
} from '../../shared/types';
import { formatEta } from '../utils/format';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  media: VideoMetadata;
  segments: CaptionSegment[];
  style: CaptionStyle;
  defaultExportFolder: string;
  defaultResolution: ExportResolution;
  license: LicenseState | null;
  progress: ExportProgress | null;
  isExporting: boolean;
  onStartExport: (opts: {
    format: ExportFormat;
    resolution: ExportResolution;
    outputPath: string;
  }) => void;
  onCancelExport: () => void;
  exportResult: { success: boolean; outputPath?: string; error?: string } | null;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  media,
  defaultExportFolder,
  defaultResolution,
  license,
  progress,
  isExporting,
  onStartExport,
  onCancelExport,
  exportResult,
}) => {
  const [format, setFormat] = useState<ExportFormat>('mp4');
  const [resolution, setResolution] = useState<ExportResolution>(defaultResolution);

  if (!isOpen) return null;

  const baseName = media.fileName.replace(/\.[^.]+$/, '');
  const defaultFileName = `${baseName}_captioned.${format}`;
  const defaultOutputPath = `${defaultExportFolder}\\${defaultFileName}`;

  const handleExportClick = async () => {
    const chosen = await window.capsify.saveFileDialog(defaultOutputPath, format);
    if (!chosen) return;
    onStartExport({ format, resolution, outputPath: chosen });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <h3 className="font-semibold text-base text-zinc-900 dark:text-zinc-100">
            Export Captions
          </h3>
          {!isExporting && (
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5 space-y-4">
          {!isExporting && !exportResult?.success && (
            <>
              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-2">
                  Export Format
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['mp4', 'srt', 'vtt', 'ass'] as ExportFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      onClick={() => setFormat(fmt)}
                      className={`py-2 rounded-lg text-xs font-bold uppercase border transition-colors ${
                        format === fmt
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-indigo-500/50'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              {format === 'mp4' && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-2">
                    Output Resolution
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: '1080x1920', label: '1080×1920 (9:16)' },
                        { id: 'original', label: `Original (${media.width}×${media.height})` },
                        { id: '1080x1080', label: '1080×1080 (1:1)' },
                      ] as { id: ExportResolution; label: string }[]
                    ).map((res) => (
                      <button
                        key={res.id}
                        onClick={() => setResolution(res.id)}
                        className={`py-2 px-2 rounded-lg text-xs font-medium border transition-colors ${
                          resolution === res.id
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-indigo-500/50'
                        }`}
                      >
                        {res.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {license?.tier === 'free' && format === 'mp4' && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-400 text-xs">
                  Free trial adds a subtle &ldquo;Made with Capsify&rdquo; watermark
                  bottom-right ({Math.max(0, license.freeExportsLimit - license.freeExportsUsed)}{' '}
                  exports remaining).
                </div>
              )}
            </>
          )}

          {isExporting && progress && (
            <div className="space-y-4 py-2">
              <div className="text-sm font-medium text-zinc-200 text-center">
                {progress.message}
              </div>
              <div className="w-full h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-indigo-500 transition-all duration-200"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-zinc-400">
                <span>{progress.percent}%</span>
                <span>{formatEta(progress.etaSeconds)}</span>
              </div>
              <div className="flex justify-center">
                <button
                  onClick={onCancelExport}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/25 text-xs font-medium"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Cancel Export
                </button>
              </div>
            </div>
          )}

          {exportResult?.success && exportResult.outputPath && (
            <div className="space-y-4 py-2 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <div>
                <div className="font-semibold text-zinc-100">Export Complete!</div>
                <div className="text-xs text-zinc-400 mt-1 break-all">
                  {exportResult.outputPath}
                </div>
              </div>
              <button
                onClick={() => window.capsify.openFolder(exportResult.outputPath!)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
              >
                <FolderOpen className="w-4 h-4" />
                Open Folder
              </button>
            </div>
          )}

          {exportResult && !exportResult.success && exportResult.error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{exportResult.error}</span>
            </div>
          )}
        </div>

        {!isExporting && !exportResult?.success && (
          <div className="px-5 py-3.5 bg-zinc-50 dark:bg-zinc-950/60 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-zinc-500 hover:text-zinc-200"
            >
              Close
            </button>
            <button
              onClick={handleExportClick}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Export {format.toUpperCase()}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
