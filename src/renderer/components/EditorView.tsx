import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Download,
  Undo2,
  Redo2,
  Scissors,
  Merge,
  Trash2,
  Palette,
  FileText,
  Lock,
  Plus,
  Save,
  FolderSearch,
} from 'lucide-react';
import {
  CaptionSegment,
  CaptionStyle,
  CustomCaptionPreset,
  ExportFormat,
  ExportProgress,
  ExportResolution,
  LicenseState,
  ScriptMode,
  VideoMetadata,
} from '../../shared/types';
import { CAPTION_PRESETS } from '../../shared/presets';
import { CAPTION_ANIMATIONS } from '../../shared/animations';
import { VIDEO_EFFECTS, getVideoEffect } from '../../shared/videoEffects';
import { BUNDLED_FONTS } from '../../shared/fonts';
import { SUPPORTED_LANGUAGES } from '../../shared/languages';
import { formatTime, toMediaUrl } from '../utils/format';
import { decorateWord, getActiveChunk, hexToRgba, isRtlText } from '../utils/captionRender';
import { ExportModal } from './ExportModal';

interface EditorViewProps {
  media: VideoMetadata;
  segments: CaptionSegment[];
  onChangeSegments: (next: CaptionSegment[], recordHistory?: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  style: CaptionStyle;
  onChangeStyle: (next: CaptionStyle) => void;
  license: LicenseState | null;
  defaultExportFolder: string;
  defaultExportResolution: ExportResolution;
  isExporting: boolean;
  exportProgress: ExportProgress | null;
  exportResult: { success: boolean; outputPath?: string; error?: string } | null;
  onStartExport: (opts: {
    format: ExportFormat;
    resolution: ExportResolution;
    outputPath: string;
  }) => void;
  onCancelExport: () => void;
  onClearExportResult: () => void;
  selectedLanguage: string;
  detectedLanguage?: string;
  onChangeLanguage: (code: string) => void;
  scriptMode: ScriptMode;
  onChangeScriptMode: (mode: ScriptMode) => void;
  onRetranscribe: (langCode: string) => void;
  customPresets: CustomCaptionPreset[];
  onSaveCustomPreset: (name: string, style: CaptionStyle) => void;
  onDeleteCustomPreset: (id: string) => void;
  onSaveProject: () => void;
  projectSavedAt: string | null;
  videoMissing: boolean;
  onLocateVideo: () => void;
}

export const EditorView: React.FC<EditorViewProps> = ({
  media,
  segments,
  onChangeSegments,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  style,
  onChangeStyle,
  license,
  defaultExportFolder,
  defaultExportResolution,
  isExporting,
  exportProgress,
  exportResult,
  onStartExport,
  onCancelExport,
  onClearExportResult,
  selectedLanguage,
  detectedLanguage,
  onChangeLanguage,
  scriptMode,
  onChangeScriptMode,
  onRetranscribe,
  customPresets,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onSaveProject,
  projectSavedAt,
  videoMissing,
  onLocateVideo,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDraggingCaption, setIsDraggingCaption] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [showAddPreset, setShowAddPreset] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [rightTab, setRightTab] = useState<'transcript' | 'style'>('transcript');
  const [exportOpen, setExportOpen] = useState(false);

  const isPro = license?.tier === 'pro';
  const isFree = license?.tier === 'free';
  const showRomanToggle =
    selectedLanguage === 'hi' ||
    selectedLanguage === 'ur' ||
    detectedLanguage === 'hi' ||
    detectedLanguage === 'ur';

  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      if (videoRef.current) {
        setCurrentTime(videoRef.current.currentTime);
      }
      if (isPlaying) {
        rafId = requestAnimationFrame(tick);
      }
    };
    if (isPlaying) {
      rafId = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => undefined);
    } else {
      v.pause();
    }
  };

  const jumpTo = (seconds: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(media.duration, seconds));
    setCurrentTime(v.currentTime);
  };

  const handleSegmentTextChange = (segId: string, newText: string) => {
    const next = segments.map((seg) => {
      if (seg.id !== segId) return seg;
      const tokens = newText.trim().split(/\s+/).filter(Boolean);
      const dur = Math.max(0.1, seg.end - seg.start);
      const step = dur / Math.max(1, tokens.length);
      const newWords = tokens.map((w, i) => ({
        id: `${seg.id}-w-${i}`,
        text: w,
        start: Number((seg.start + i * step).toFixed(3)),
        end: Number((seg.start + (i + 1) * step).toFixed(3)),
      }));
      return { ...seg, text: newText, words: newWords };
    });
    onChangeSegments(next, true);
  };

  const handleSegmentTimeChange = (segId: string, field: 'start' | 'end', val: number) => {
    if (Number.isNaN(val) || val < 0) return;
    const next = segments.map((seg) => {
      if (seg.id !== segId) return seg;
      const updated = { ...seg, [field]: Number(val.toFixed(2)) };
      if (updated.end <= updated.start) {
        updated.end = Number((updated.start + 0.2).toFixed(2));
      }
      const dur = updated.end - updated.start;
      const step = dur / Math.max(1, updated.words.length);
      updated.words = updated.words.map((w, i) => ({
        ...w,
        start: Number((updated.start + i * step).toFixed(3)),
        end: Number((updated.start + (i + 1) * step).toFixed(3)),
      }));
      return updated;
    });
    onChangeSegments(next, true);
  };

  const handleSplitSegment = (segId: string) => {
    const idx = segments.findIndex((s) => s.id === segId);
    if (idx === -1) return;
    const seg = segments[idx];
    const words = seg.words.length > 0 ? seg.words : [];
    if (words.length < 2) return;

    const mid = Math.ceil(words.length / 2);
    const firstWords = words.slice(0, mid);
    const secondWords = words.slice(mid);
    const splitTime = secondWords[0].start;

    const first: CaptionSegment = {
      id: `${seg.id}-a-${Date.now()}`,
      start: seg.start,
      end: splitTime,
      text: firstWords.map((w) => w.text).join(' '),
      words: firstWords,
    };
    const second: CaptionSegment = {
      id: `${seg.id}-b-${Date.now()}`,
      start: splitTime,
      end: seg.end,
      text: secondWords.map((w) => w.text).join(' '),
      words: secondWords,
    };

    const next = [...segments.slice(0, idx), first, second, ...segments.slice(idx + 1)];
    onChangeSegments(next, true);
  };

  const handleMergeWithNext = (segId: string) => {
    const idx = segments.findIndex((s) => s.id === segId);
    if (idx === -1 || idx >= segments.length - 1) return;
    const cur = segments[idx];
    const nxt = segments[idx + 1];
    const merged: CaptionSegment = {
      id: cur.id,
      start: cur.start,
      end: nxt.end,
      text: `${cur.text.trim()} ${nxt.text.trim()}`.trim(),
      words: [...cur.words, ...nxt.words],
    };
    const next = [...segments.slice(0, idx), merged, ...segments.slice(idx + 2)];
    onChangeSegments(next, true);
  };

  const handleDeleteSegment = (segId: string) => {
    onChangeSegments(
      segments.filter((s) => s.id !== segId),
      true
    );
  };

  const activeChunk = getActiveChunk(segments, currentTime, style.maxWordsPerLine);
  const activeChunkIsRtl = activeChunk
    ? isRtlText(activeChunk.words.map((w) => w.text).join(' '))
    : false;
  const effectivePreviewFont =
    activeChunkIsRtl && style.fontFamily !== 'Noto Sans Arabic' && style.fontFamily !== 'Cairo'
      ? 'Noto Sans Arabic'
      : style.fontFamily;

  const handleCaptionPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const container = previewContainerRef.current;
    if (!container) return;
    setIsDraggingCaption(true);

    const updatePosition = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const xPct = Math.max(10, Math.min(90, ((clientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(8, Math.min(92, ((clientY - rect.top) / rect.height) * 100));
      onChangeStyle({
        ...style,
        position: 'custom',
        customX: Number(xPct.toFixed(1)),
        customY: Number(yPct.toFixed(1)),
      });
    };

    updatePosition(e.clientX, e.clientY);

    const onMove = (ev: PointerEvent) => updatePosition(ev.clientX, ev.clientY);
    const onUp = () => {
      setIsDraggingCaption(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const posClass =
    style.position === 'custom'
      ? ''
      : style.position === 'top'
        ? 'top-[8%] left-4 right-4 flex justify-center'
        : style.position === 'middle'
          ? 'top-1/2 -translate-y-1/2 left-4 right-4 flex justify-center'
          : 'bottom-[10%] left-4 right-4 flex justify-center';

  const customPosStyle: React.CSSProperties | undefined =
    style.position === 'custom'
      ? {
          left: `${style.customX ?? 50}%`,
          top: `${style.customY ?? 85}%`,
          transform: 'translate(-50%, -50%)',
          maxWidth: '90%',
        }
      : undefined;

  const previewFontSizePx = Math.max(16, Math.round(style.fontSize * 0.42));

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Top Bar */}
      <header className="h-14 shrink-0 px-5 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-semibold text-sm truncate text-zinc-900 dark:text-zinc-100">
            {media.fileName}
          </span>
          <span className="text-xs px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
            {media.width}×{media.height} · {formatTime(media.duration)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {showRomanToggle && (
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={scriptMode === 'roman'}
                onChange={(e) => onChangeScriptMode(e.target.checked ? 'roman' : 'original')}
                className="accent-indigo-500 w-3.5 h-3.5"
              />
              <span>Roman (Hinglish)</span>
            </label>
          )}
          <select
            value={selectedLanguage}
            onChange={(e) => onChangeLanguage(e.target.value)}
            className="bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} disabled={l.proOnly && !isPro}>
                {l.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => onRetranscribe(selectedLanguage)}
            className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium border border-zinc-700"
          >
            Re-transcribe
          </button>
          <button
            onClick={onSaveProject}
            title={projectSavedAt ? `Last saved ${new Date(projectSavedAt).toLocaleTimeString()}` : 'Save Project (Ctrl+S)'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium border border-zinc-700"
          >
            <Save className="w-3.5 h-3.5" />
            Save
          </button>
          <button
            onClick={() => {
              onClearExportResult();
              setExportOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left: Video Preview + Controls */}
        <div className="w-[46%] shrink-0 border-r border-zinc-200 dark:border-zinc-800 bg-zinc-950 flex flex-col p-4">
          <div
            ref={previewContainerRef}
            className="relative flex-1 min-h-0 rounded-xl overflow-hidden bg-black flex items-center justify-center border border-zinc-800"
          >
            {videoMissing ? (
              <div className="text-center p-6 space-y-3">
                <p className="text-sm font-medium text-amber-400">
                  Source video was moved or is missing.
                </p>
                <p className="text-xs text-zinc-500 max-w-xs break-all">{media.filePath}</p>
                <button
                  onClick={onLocateVideo}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  <FolderSearch className="w-4 h-4" />
                  Locate video
                </button>
              </div>
            ) : (
              <video
                ref={videoRef}
                src={toMediaUrl(media.filePath)}
                className="max-h-full max-w-full object-contain"
                style={{ filter: getVideoEffect(style.videoEffect).cssFilter }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onTimeUpdate={() => {
                  if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
                }}
                onClick={togglePlay}
              />
            )}

            {/* Live Caption Overlay (Draggable) */}
            {activeChunk && (
              <div
                onPointerDown={handleCaptionPointerDown}
                title="Drag caption anywhere"
                style={customPosStyle}
                className={`pointer-events-auto absolute text-center select-none ${
                  isDraggingCaption ? 'cursor-grabbing ring-2 ring-indigo-400/60 rounded-lg' : 'cursor-grab hover:ring-1 hover:ring-white/30 rounded-lg'
                } ${posClass}`}
              >
                <div
                  dir={activeChunkIsRtl ? 'rtl' : 'ltr'}
                  className="inline-flex flex-wrap justify-center gap-x-2 gap-y-1 px-3 py-1.5 rounded-lg leading-tight"
                  style={{
                    fontFamily: `'${effectivePreviewFont}', 'Noto Sans Arabic', sans-serif`,
                    fontSize: `${previewFontSizePx}px`,
                    backgroundColor: style.backgroundBox
                      ? hexToRgba(style.backgroundColor, style.backgroundOpacity)
                      : 'transparent',
                    WebkitTextStroke:
                      !style.backgroundBox && style.outlineWidth > 0
                        ? `${Math.max(1, style.outlineWidth * 0.4)}px ${style.outlineColor}`
                        : undefined,
                    paintOrder: 'stroke fill',
                    textShadow:
                      style.shadowBlur > 0
                        ? `0 2px ${style.shadowBlur}px ${style.shadowColor}`
                        : undefined,
                  }}
                >
                  {activeChunk.words.map((w, idx) => {
                    const effectiveAnim =
                      style.animation ??
                      (style.presetId === 'pop-in'
                        ? 'pop-in'
                        : style.presetId === 'typewriter'
                          ? 'typewriter'
                          : style.presetId === 'karaoke'
                            ? 'karaoke-fill'
                            : 'none');

                    if (effectiveAnim === 'typewriter' && currentTime < w.start) {
                      return null;
                    }
                    const isActive = currentTime >= w.start && currentTime <= w.end;
                    const isPast = currentTime > w.end;
                    const color =
                      effectiveAnim === 'karaoke-fill'
                        ? isActive || isPast
                          ? style.activeWordColor
                          : style.color
                        : isActive
                          ? style.activeWordColor
                          : style.color;

                    const animClass =
                      isActive && effectiveAnim !== 'none' ? `anim-${effectiveAnim}` : undefined;

                    return (
                      <span
                        key={`${w.id}-${idx}-${isActive ? 'act' : 'idle'}`}
                        className={animClass}
                        style={{ color }}
                      >
                        {decorateWord(w.text, style)}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Free Trial Watermark Preview */}
            {isFree && (
              <div className="pointer-events-none absolute bottom-3 right-3 text-[11px] font-semibold text-white/75 drop-shadow">
                Made with Capsify
              </div>
            )}
          </div>

          {/* Playback Controls */}
          <div className="mt-3 flex items-center gap-3 px-2 py-2 rounded-xl bg-zinc-900 border border-zinc-800">
            <button
              onClick={togglePlay}
              className="w-8 h-8 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shrink-0"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <span className="text-xs font-mono text-zinc-400 w-12 text-right">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={media.duration || 1}
              step={0.05}
              value={currentTime}
              onChange={(e) => jumpTo(Number(e.target.value))}
              className="flex-1 accent-indigo-500 cursor-pointer"
            />
            <span className="text-xs font-mono text-zinc-500 w-12">
              {formatTime(media.duration)}
            </span>
          </div>
        </div>

        {/* Right: Transcript & Style Tabs */}
        <div className="flex-1 flex flex-col min-w-0 bg-zinc-50 dark:bg-zinc-950">
          <div className="h-12 shrink-0 px-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-white dark:bg-zinc-900/50">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setRightTab('transcript')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  rightTab === 'transcript'
                    ? 'bg-indigo-600 text-white'
                    : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Transcript ({segments.length})
              </button>
              <button
                onClick={() => setRightTab('style')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  rightTab === 'style'
                    ? 'bg-indigo-600 text-white'
                    : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                Caption Style
              </button>
            </div>

            {rightTab === 'transcript' && (
              <div className="flex items-center gap-1">
                <button
                  disabled={!canUndo}
                  onClick={onUndo}
                  title="Undo"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-30"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button
                  disabled={!canRedo}
                  onClick={onRedo}
                  title="Redo"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-30"
                >
                  <Redo2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {rightTab === 'transcript' ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {segments.length === 0 && (
                <div className="text-center py-12 text-sm text-zinc-500">
                  No speech segments detected.
                </div>
              )}
              {segments.map((seg, idx) => {
                const isCurrent = currentTime >= seg.start && currentTime <= seg.end;
                return (
                  <div
                    key={seg.id}
                    className={`rounded-xl p-3 border transition-colors ${
                      isCurrent
                        ? 'bg-indigo-500/10 border-indigo-500/40'
                        : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5 text-xs">
                        <input
                          type="number"
                          step="0.1"
                          value={seg.start}
                          onChange={(e) =>
                            handleSegmentTimeChange(seg.id, 'start', Number(e.target.value))
                          }
                          className="w-16 px-2 py-1 rounded bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 font-mono text-xs text-zinc-800 dark:text-zinc-200"
                        />
                        <span className="text-zinc-500">→</span>
                        <input
                          type="number"
                          step="0.1"
                          value={seg.end}
                          onChange={(e) =>
                            handleSegmentTimeChange(seg.id, 'end', Number(e.target.value))
                          }
                          className="w-16 px-2 py-1 rounded bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 font-mono text-xs text-zinc-800 dark:text-zinc-200"
                        />
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleSplitSegment(seg.id)}
                          title="Split line"
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-indigo-400 hover:bg-zinc-800"
                        >
                          <Scissors className="w-3.5 h-3.5" />
                        </button>
                        {idx < segments.length - 1 && (
                          <button
                            onClick={() => handleMergeWithNext(seg.id)}
                            title="Merge with next line"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-indigo-400 hover:bg-zinc-800"
                          >
                            <Merge className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteSegment(seg.id)}
                          title="Delete line"
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-zinc-800"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      dir="auto"
                      value={seg.text}
                      onChange={(e) => handleSegmentTextChange(seg.id, e.target.value)}
                      className="w-full rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                    />

                    {/* Clickable word pills */}
                    <div
                      dir={isRtlText(seg.text) ? 'rtl' : 'ltr'}
                      className="mt-2 flex flex-wrap gap-1"
                    >
                      {seg.words.map((w, wIdx) => {
                        const wordActive = currentTime >= w.start && currentTime <= w.end;
                        return (
                          <button
                            key={`${w.id}-${wIdx}`}
                            onClick={() => jumpTo(w.start)}
                            title={`Jump to ${formatTime(w.start)}`}
                            className={`px-1.5 py-0.5 rounded text-[11px] transition-colors ${
                              wordActive
                                ? 'bg-indigo-600 text-white font-semibold'
                                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-indigo-500/20'
                            }`}
                          >
                            {w.text}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* 12 Built-in + Custom Presets Grid */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Presets ({CAPTION_PRESETS.length + customPresets.length})
                  </h3>
                  <button
                    onClick={() => setShowAddPreset((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold"
                  >
                    <Plus className="w-3 h-3" />
                    Add Preset
                  </button>
                </div>

                {showAddPreset && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newPresetName.trim()) return;
                      onSaveCustomPreset(newPresetName.trim(), style);
                      setNewPresetName('');
                      setShowAddPreset(false);
                    }}
                    className="flex gap-2 mb-3 p-2.5 rounded-xl bg-zinc-900 border border-indigo-500/40"
                  >
                    <input
                      type="text"
                      placeholder="My Custom Preset name..."
                      value={newPresetName}
                      onChange={(e) => setNewPresetName(e.target.value)}
                      className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <button
                      type="submit"
                      disabled={!newPresetName.trim()}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-40"
                    >
                      Save
                    </button>
                  </form>
                )}

                {customPresets.length > 0 && (
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 mb-2.5">
                    {customPresets.map((cp) => (
                      <div
                        key={cp.id}
                        className="group relative flex items-center justify-between p-2.5 rounded-xl border bg-indigo-500/10 border-indigo-500/30 hover:border-indigo-400 cursor-pointer"
                        onClick={() => onChangeStyle({ ...cp.style })}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-indigo-300 truncate">
                            {cp.name}
                          </div>
                          <div className="text-[10px] text-zinc-400">Custom Preset</div>
                        </div>
                        <button
                          type="button"
                          title="Delete preset"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCustomPreset(cp.id);
                          }}
                          className="p-1 rounded text-zinc-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
                  {CAPTION_PRESETS.map((preset) => {
                    const locked = preset.proOnly && !isPro;
                    const active = style.presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        disabled={locked}
                        onClick={() => onChangeStyle({ ...preset.style })}
                        className={`text-left p-2.5 rounded-xl border transition-all ${
                          active
                            ? 'bg-indigo-600/15 border-indigo-500 ring-1 ring-indigo-500'
                            : locked
                              ? 'bg-zinc-900/40 border-zinc-800 opacity-50 cursor-not-allowed'
                              : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-indigo-500/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {preset.name}
                          </span>
                          {locked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
                          {preset.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Text Animation & Video Effect Dropdowns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Text Animation Effect (20)
                  </label>
                  <select
                    value={
                      style.animation ??
                      (style.presetId === 'pop-in'
                        ? 'pop-in'
                        : style.presetId === 'typewriter'
                          ? 'typewriter'
                          : style.presetId === 'karaoke'
                            ? 'karaoke-fill'
                            : 'none')
                    }
                    onChange={(e) =>
                      onChangeStyle({
                        ...style,
                        animation: e.target.value as CaptionStyle['animation'],
                      })
                    }
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-zinc-900 dark:text-zinc-100"
                  >
                    {CAPTION_ANIMATIONS.map((anim) => (
                      <option key={anim.id} value={anim.id}>
                        {anim.name} — {anim.description}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Video Effect / Filter
                  </label>
                  <select
                    value={style.videoEffect ?? 'none'}
                    onChange={(e) =>
                      onChangeStyle({
                        ...style,
                        videoEffect: e.target.value as CaptionStyle['videoEffect'],
                      })
                    }
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-zinc-900 dark:text-zinc-100"
                  >
                    {VIDEO_EFFECTS.map((ef) => (
                      <option key={ef.id} value={ef.id}>
                        {ef.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Typography & Layout Controls */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Font</label>
                  <select
                    value={style.fontFamily}
                    onChange={(e) => onChangeStyle({ ...style, fontFamily: e.target.value })}
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-zinc-100"
                  >
                    {BUNDLED_FONTS.map((f) => (
                      <option key={f.id} value={f.assName}>
                        {f.name} ({f.scripts})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Size ({style.fontSize}px)
                  </label>
                  <input
                    type="range"
                    min={32}
                    max={96}
                    value={style.fontSize}
                    onChange={(e) => onChangeStyle({ ...style, fontSize: Number(e.target.value) })}
                    className="w-full accent-indigo-500 mt-2"
                  />
                </div>
              </div>

              {/* Colors */}
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    { key: 'color', label: 'Text' },
                    { key: 'activeWordColor', label: 'Active' },
                    { key: 'outlineColor', label: 'Outline' },
                    { key: 'shadowColor', label: 'Shadow' },
                  ] as const
                ).map((c) => (
                  <label
                    key={c.key}
                    className="flex flex-col gap-1 p-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-400"
                  >
                    <span>{c.label}</span>
                    <input
                      type="color"
                      value={style[c.key]}
                      onChange={(e) => onChangeStyle({ ...style, [c.key]: e.target.value })}
                      className="w-full h-6 rounded cursor-pointer bg-transparent"
                    />
                  </label>
                ))}
              </div>

              {/* Outline & Shadow */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Outline Width ({style.outlineWidth})
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    value={style.outlineWidth}
                    onChange={(e) =>
                      onChangeStyle({ ...style, outlineWidth: Number(e.target.value) })
                    }
                    className="w-full accent-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Shadow Blur ({style.shadowBlur})
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={24}
                    value={style.shadowBlur}
                    onChange={(e) =>
                      onChangeStyle({ ...style, shadowBlur: Number(e.target.value) })
                    }
                    className="w-full accent-indigo-500"
                  />
                </div>
              </div>

              {/* Background Box */}
              <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-200">Background Box</span>
                  <input
                    type="checkbox"
                    checked={style.backgroundBox}
                    onChange={(e) =>
                      onChangeStyle({ ...style, backgroundBox: e.target.checked })
                    }
                    className="accent-indigo-500 w-4 h-4"
                  />
                </div>
                {style.backgroundBox && (
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={style.backgroundColor}
                      onChange={(e) =>
                        onChangeStyle({ ...style, backgroundColor: e.target.value })
                      }
                      className="w-10 h-7 rounded bg-transparent cursor-pointer"
                    />
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={style.backgroundOpacity}
                      onChange={(e) =>
                        onChangeStyle({ ...style, backgroundOpacity: Number(e.target.value) })
                      }
                      className="flex-1 accent-indigo-500"
                    />
                    <span className="text-xs text-zinc-400 w-10 text-right">
                      {Math.round(style.backgroundOpacity * 100)}%
                    </span>
                  </div>
                )}
              </div>

              {/* Position & Max Words */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Position {style.position === 'custom' ? '(Custom Drag)' : ''}
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {(['top', 'middle', 'bottom'] as const).map((pos) => (
                      <button
                        key={pos}
                        onClick={() =>
                          onChangeStyle({
                            ...style,
                            position: pos,
                            customX: undefined,
                            customY: undefined,
                          })
                        }
                        className={`py-1.5 rounded-lg text-xs font-medium capitalize border ${
                          style.position === pos
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Max Words / Line ({style.maxWordsPerLine})
                  </label>
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        onClick={() => onChangeStyle({ ...style, maxWordsPerLine: n })}
                        className={`py-1.5 rounded-lg text-xs font-semibold border ${
                          style.maxWordsPerLine === n
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 cursor-pointer">
                  <span className="text-xs font-medium text-zinc-200">UPPERCASE</span>
                  <input
                    type="checkbox"
                    checked={style.uppercase}
                    onChange={(e) => onChangeStyle({ ...style, uppercase: e.target.checked })}
                    className="accent-indigo-500 w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 cursor-pointer">
                  <span className="text-xs font-medium text-zinc-200">Auto Emojis 🔥</span>
                  <input
                    type="checkbox"
                    checked={style.emoji}
                    onChange={(e) => onChangeStyle({ ...style, emoji: e.target.checked })}
                    className="accent-indigo-500 w-4 h-4"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        media={media}
        segments={segments}
        style={style}
        defaultExportFolder={defaultExportFolder}
        defaultResolution={defaultExportResolution}
        license={license}
        progress={exportProgress}
        isExporting={isExporting}
        onStartExport={onStartExport}
        onCancelExport={onCancelExport}
        exportResult={exportResult}
      />
    </div>
  );
};
