import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppSettings,
  BatchItem,
  CapsifyProjectFile,
  CaptionSegment,
  CaptionStyle,
  CustomCaptionPreset,
  ExportFormat,
  ExportProgress,
  ExportResolution,
  LicenseState,
  ModelDownloadProgress,
  ModelInfo,
  ScriptMode,
  TranscribeProgress,
  UpdateStatusPayload,
  VideoMetadata,
  WhisperModelId,
} from '../shared/types';
import { CAPTION_PRESETS } from '../shared/presets';
import { transliterateSegmentsToRoman } from '../shared/transliterate';
import { NavTab, Sidebar } from './components/Sidebar';
import { HomeView } from './components/HomeView';
import { EditorView } from './components/EditorView';
import { BatchView } from './components/BatchView';
import { SettingsView } from './components/SettingsView';
import { OnboardingModal } from './components/OnboardingModal';
import { SplashScreen } from './components/SplashScreen';

const SAMPLE_SEGMENTS: CaptionSegment[] = [
  {
    id: 'sample-seg-1',
    start: 0.1,
    end: 2.2,
    text: 'Welcome to Capsify.',
    words: [
      { id: 'sw-1', text: 'Welcome', start: 0.1, end: 0.7 },
      { id: 'sw-2', text: 'to', start: 0.7, end: 1.0 },
      { id: 'sw-3', text: 'Capsify.', start: 1.0, end: 2.2 },
    ],
  },
  {
    id: 'sample-seg-2',
    start: 2.3,
    end: 6.4,
    text: 'Create viral captions for Shorts, Reels, and TikTok in seconds.',
    words: [
      { id: 'sw-4', text: 'Create', start: 2.3, end: 2.7 },
      { id: 'sw-5', text: 'viral', start: 2.7, end: 3.1 },
      { id: 'sw-6', text: 'captions', start: 3.1, end: 3.7 },
      { id: 'sw-7', text: 'for', start: 3.7, end: 3.9 },
      { id: 'sw-8', text: 'Shorts,', start: 3.9, end: 4.5 },
      { id: 'sw-9', text: 'Reels,', start: 4.5, end: 5.0 },
      { id: 'sw-10', text: 'and', start: 5.0, end: 5.2 },
      { id: 'sw-11', text: 'TikTok', start: 5.2, end: 5.7 },
      { id: 'sw-12', text: 'in', start: 5.7, end: 5.9 },
      { id: 'sw-13', text: 'seconds.', start: 5.9, end: 6.4 },
    ],
  },
  {
    id: 'sample-seg-3',
    start: 6.5,
    end: 9.6,
    text: 'Completely offline on your PC.',
    words: [
      { id: 'sw-14', text: 'Completely', start: 6.5, end: 7.3 },
      { id: 'sw-15', text: 'offline', start: 7.3, end: 8.1 },
      { id: 'sw-16', text: 'on', start: 8.1, end: 8.4 },
      { id: 'sw-17', text: 'your', start: 8.4, end: 8.8 },
      { id: 'sw-18', text: 'PC.', start: 8.8, end: 9.6 },
    ],
  },
];

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [license, setLicense] = useState<LicenseState | null>(null);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [downloadProgress, setDownloadProgress] = useState<
    Record<string, ModelDownloadProgress | undefined>
  >({});

  // Home / Transcription state (English-first default)
  const [selectedModel, setSelectedModel] = useState<WhisperModelId>('base');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('en');
  const [detectedLanguage, setDetectedLanguage] = useState<string | undefined>(undefined);
  const [scriptMode, setScriptMode] = useState<ScriptMode>('original');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribeProgress, setTranscribeProgress] = useState<TranscribeProgress | null>(null);
  const [transcribeError, setTranscribeError] = useState<string | null>(null);
  const activeTranscribeJobRef = useRef<string | null>(null);

  // Editor & Project state
  const [media, setMedia] = useState<VideoMetadata | null>(null);
  const [videoMissing, setVideoMissing] = useState(false);
  const [projectPath, setProjectPath] = useState<string | null>(null);
  const [projectSavedAt, setProjectSavedAt] = useState<string | null>(null);
  const [originalSegments, setOriginalSegments] = useState<CaptionSegment[]>([]);
  const [romanSegments, setRomanSegments] = useState<CaptionSegment[]>([]);
  const [history, setHistory] = useState<CaptionSegment[][]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [style, setStyle] = useState<CaptionStyle>(CAPTION_PRESETS[0].style);

  // Export state
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportResult, setExportResult] = useState<{
    success: boolean;
    outputPath?: string;
    error?: string;
  } | null>(null);
  const activeExportJobRef = useRef<string | null>(null);

  // Batch state
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [isBatchRunning, setIsBatchRunning] = useState(false);

  // Onboarding, Recovery, Splash & Update toast
  const [showSplash, setShowSplash] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showRecoveryPrompt, setShowRecoveryPrompt] = useState(false);
  const [updateReady, setUpdateReady] = useState<UpdateStatusPayload | null>(null);

  const activeSegments = scriptMode === 'roman' ? romanSegments : originalSegments;

  const buildProjectPayload = useCallback((): CapsifyProjectFile | null => {
    if (!media) return null;
    return {
      version: 1,
      name: media.fileName.replace(/\.[^.]+$/, ''),
      videoPath: media.filePath,
      language: selectedLanguage,
      detectedLanguage,
      scriptMode,
      originalSegments,
      romanSegments,
      style,
      updatedAt: new Date().toISOString(),
    };
  }, [media, selectedLanguage, detectedLanguage, scriptMode, originalSegments, romanSegments, style]);

  const handleSaveProject = useCallback(
    async (forceSaveAs = false) => {
      const payload = buildProjectPayload();
      if (!payload) return;
      const res = await window.capsify.saveProject(forceSaveAs ? null : projectPath, payload);
      if (res) {
        setProjectPath(res.filePath);
        setProjectSavedAt(new Date().toISOString());
        setSettings(res.settings);
      }
    },
    [buildProjectPayload, projectPath]
  );

  const applyLoadedProject = useCallback(
    async (loaded: {
      filePath?: string;
      project: CapsifyProjectFile;
      videoExists: boolean;
      settings?: AppSettings;
    }) => {
      const { project, videoExists } = loaded;
      if (loaded.filePath) setProjectPath(loaded.filePath);
      if (loaded.settings) setSettings(loaded.settings);
      setSelectedLanguage(project.language || 'en');
      setDetectedLanguage(project.detectedLanguage);
      setScriptMode(project.scriptMode || 'original');
      setOriginalSegments(project.originalSegments || []);
      setRomanSegments(
        project.romanSegments?.length
          ? project.romanSegments
          : transliterateSegmentsToRoman(project.originalSegments || [])
      );
      setStyle(project.style || CAPTION_PRESETS[0].style);
      const initSegs =
        project.scriptMode === 'roman' ? project.romanSegments : project.originalSegments;
      setHistory([initSegs]);
      setHistoryIdx(0);

      if (videoExists) {
        try {
          const meta = (await window.capsify.probeVideo(project.videoPath)) as VideoMetadata;
          setMedia(meta);
          setVideoMissing(false);
        } catch {
          setVideoMissing(true);
          setMedia({
            filePath: project.videoPath,
            fileName: project.name || 'Video',
            duration: 60,
            width: 1080,
            height: 1920,
            hasAudio: true,
            fileSize: 0,
          });
        }
      } else {
        setVideoMissing(true);
        setMedia({
          filePath: project.videoPath,
          fileName: project.name || 'Video',
          duration: 60,
          width: 1080,
          height: 1920,
          hasAudio: true,
          fileSize: 0,
        });
      }
      setActiveTab('editor');
    },
    []
  );

  const handleOpenProject = useCallback(async () => {
    const res = await window.capsify.openProjectDialog();
    if (res) {
      await applyLoadedProject(res);
    }
  }, [applyLoadedProject]);

  const handleOpenRecentProject = useCallback(
    async (filePath: string) => {
      try {
        const res = await window.capsify.openProjectPath(filePath);
        if (res) await applyLoadedProject(res);
      } catch (err) {
        setTranscribeError(err instanceof Error ? err.message : 'Could not open project file.');
      }
    },
    [applyLoadedProject]
  );

  // Initial load & listeners
  useEffect(() => {
    Promise.all([
      window.capsify.getSettings(),
      window.capsify.getLicense(),
      window.capsify.listModels(),
    ]).then(([s, l, m]) => {
      setSettings(s);
      setLicense(l);
      setModels(m);
      setSelectedModel(s.defaultModel);
      const preset = CAPTION_PRESETS.find((p) => p.id === s.defaultPreset);
      if (preset) setStyle({ ...preset.style });
      document.documentElement.classList.toggle('dark', s.theme === 'dark');
      if (!s.onboardingCompleted) {
        setShowOnboarding(true);
      }
    });

    const unsubTranscribe = window.capsify.onTranscribeProgress(setTranscribeProgress);
    const unsubExport = window.capsify.onExportProgress(setExportProgress);
    const unsubModel = window.capsify.onModelDownloadProgress((p) => {
      setDownloadProgress((prev) => ({ ...prev, [p.modelId]: p }));
      if (p.percent >= 100) {
        window.capsify.listModels().then(setModels);
      }
    });
    const unsubBatch = window.capsify.onBatchItemUpdate((item) => {
      setBatchItems((prev) => prev.map((x) => (x.id === item.id ? item : x)));
    });
    const unsubLicense = window.capsify.onLicenseUpdated(setLicense);
    const unsubUpdate = window.capsify.onUpdateStatus((payload) => {
      if (payload.status === 'ready') {
        setUpdateReady(payload);
      }
    });
    const unsubRecovery = window.capsify.onRecoveryAvailable(() => {
      setShowRecoveryPrompt(true);
    });

    return () => {
      unsubTranscribe();
      unsubExport();
      unsubModel();
      unsubBatch();
      unsubLicense();
      unsubUpdate();
      unsubRecovery();
    };
  }, []);

  // Menu actions & Ctrl+S shortcut
  useEffect(() => {
    const unsubMenu = window.capsify.onMenuAction((action) => {
      if (action === 'new-project') {
        setSelectedLanguage('en');
        setScriptMode('original');
        setActiveTab('home');
      } else if (action === 'open-project') {
        handleOpenProject();
      } else if (action === 'save-project') {
        handleSaveProject(false);
      } else if (action === 'save-project-as') {
        handleSaveProject(true);
      } else if (action === 'open-about') {
        setActiveTab('settings');
      }
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveProject(e.shiftKey);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      unsubMenu();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleOpenProject, handleSaveProject]);

  // 30-second autosave while editing
  useEffect(() => {
    if (!media) return;
    const interval = setInterval(() => {
      const payload = buildProjectPayload();
      if (payload) {
        window.capsify.autosaveProject(payload);
      }
    }, 30_000);
    return () => clearInterval(interval);
  }, [media, buildProjectPayload]);

  const handleUpdateSettings = async (partial: Partial<AppSettings>) => {
    const updated = await window.capsify.updateSettings(partial);
    setSettings(updated);
    document.documentElement.classList.toggle('dark', updated.theme === 'dark');
  };

  const handleStartTranscribe = async (filePath: string, overrideLang?: string) => {
    const langToUse = overrideLang ?? selectedLanguage;
    setTranscribeError(null);
    setIsTranscribing(true);
    const jobId = `job-${Date.now()}`;
    activeTranscribeJobRef.current = jobId;
    setTranscribeProgress({
      jobId,
      stage: 'probing',
      percent: 1,
      etaSeconds: null,
      message: 'Inspecting media file...',
    });

    try {
      const meta = (await window.capsify.probeVideo(filePath)) as VideoMetadata;
      const result = (await window.capsify.transcribe({
        jobId,
        filePath,
        duration: meta.duration,
        language: langToUse,
        scriptMode,
        modelId: selectedModel,
      })) as {
        originalSegments: CaptionSegment[];
        romanSegments: CaptionSegment[];
        detectedLanguage?: string;
      };

      setMedia(meta);
      setVideoMissing(false);
      setProjectPath(null);
      setDetectedLanguage(result.detectedLanguage);
      setOriginalSegments(result.originalSegments);
      setRomanSegments(result.romanSegments);
      const initSegs =
        scriptMode === 'roman' ? result.romanSegments : result.originalSegments;
      setHistory([initSegs]);
      setHistoryIdx(0);
      setActiveTab('editor');
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : String(err);
      const msg = rawMsg.replace(/^Error invoking remote method '[^']+':\s*(Error:\s*)?/i, '');
      if (msg.includes('CANCELLED')) {
        setTranscribeError('Transcription cancelled.');
      } else {
        setTranscribeError(msg);
      }
    } finally {
      setIsTranscribing(false);
      setTranscribeProgress(null);
      activeTranscribeJobRef.current = null;
    }
  };

  const handleTrySample = async () => {
    setTranscribeError(null);
    try {
      const samplePath = await window.capsify.getSampleVideoPath();
      const meta = (await window.capsify.probeVideo(samplePath)) as VideoMetadata;
      setMedia(meta);
      setVideoMissing(false);
      setProjectPath(null);
      setSelectedLanguage('en');
      setScriptMode('original');
      setOriginalSegments(SAMPLE_SEGMENTS);
      setRomanSegments(SAMPLE_SEGMENTS);
      setHistory([SAMPLE_SEGMENTS]);
      setHistoryIdx(0);
      setActiveTab('editor');
    } catch (err) {
      setTranscribeError(err instanceof Error ? err.message : 'Could not load sample video.');
    }
  };

  const handleLocateVideo = async () => {
    const paths = await window.capsify.openMediaDialog(false);
    if (paths.length === 0) return;
    try {
      const meta = (await window.capsify.probeVideo(paths[0])) as VideoMetadata;
      setMedia(meta);
      setVideoMissing(false);
    } catch (err) {
      setTranscribeError(err instanceof Error ? err.message : 'Invalid video file.');
    }
  };

  const handleChangeSegments = (next: CaptionSegment[], recordHistory = true) => {
    if (scriptMode === 'roman') {
      setRomanSegments(next);
    } else {
      setOriginalSegments(next);
      setRomanSegments(transliterateSegmentsToRoman(next));
    }
    if (recordHistory) {
      const truncated = history.slice(0, historyIdx + 1);
      const updated = [...truncated, next].slice(-50);
      setHistory(updated);
      setHistoryIdx(updated.length - 1);
    }
  };

  const handleUndo = () => {
    if (historyIdx <= 0) return;
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    const restored = history[nextIdx];
    if (scriptMode === 'roman') setRomanSegments(restored);
    else setOriginalSegments(restored);
  };

  const handleRedo = () => {
    if (historyIdx >= history.length - 1) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    const restored = history[nextIdx];
    if (scriptMode === 'roman') setRomanSegments(restored);
    else setOriginalSegments(restored);
  };

  const handleStartExport = async (opts: {
    format: ExportFormat;
    resolution: ExportResolution;
    outputPath: string;
  }) => {
    if (!media) return;
    const jobId = `exp-${Date.now()}`;
    activeExportJobRef.current = jobId;
    setIsExporting(true);
    setExportResult(null);
    setExportProgress({
      jobId,
      percent: 1,
      etaSeconds: null,
      message: 'Starting export...',
    });

    const res = await window.capsify.exportMedia({
      jobId,
      videoPath: media.filePath,
      segments: activeSegments,
      style,
      format: opts.format,
      resolution: opts.resolution,
      outputPath: opts.outputPath,
      videoWidth: media.width,
      videoHeight: media.height,
      videoDuration: media.duration,
    });

    setIsExporting(false);
    setExportProgress(null);
    activeExportJobRef.current = null;
    setExportResult(res);
  };

  const handleDownloadModel = async (id: WhisperModelId) => {
    setDownloadProgress((prev) => ({
      ...prev,
      [id]: { modelId: id, percent: 0, downloadedBytes: 0, totalBytes: 1 },
    }));
    await window.capsify.downloadModel(id);
    const refreshed = await window.capsify.listModels();
    setModels(refreshed);
  };

  const handleStartBatch = async (opts: {
    items: { id: string; filePath: string }[];
    language: string;
    scriptMode: ScriptMode;
    modelId: WhisperModelId;
    presetId: string;
    resolution: ExportResolution;
    exportFolder: string;
  }) => {
    const customMatch = (settings?.customPresets ?? []).find((p) => p.id === opts.presetId);
    const builtInMatch = CAPTION_PRESETS.find((p) => p.id === opts.presetId);
    const chosenStyle = customMatch?.style ?? builtInMatch?.style ?? CAPTION_PRESETS[0].style;
    setIsBatchRunning(true);
    try {
      await window.capsify.startBatch({
        items: opts.items,
        language: opts.language,
        scriptMode: opts.scriptMode,
        modelId: opts.modelId,
        style: chosenStyle,
        resolution: opts.resolution,
        exportFolder: opts.exportFolder,
      });
    } finally {
      setIsBatchRunning(false);
    }
  };

  const handleSaveCustomPreset = async (name: string, presetStyle: CaptionStyle) => {
    if (!settings) return;
    const newPreset: CustomCaptionPreset = {
      id: `custom-${Date.now()}`,
      name: name.trim(),
      style: { ...presetStyle },
    };
    await handleUpdateSettings({ customPresets: [...(settings.customPresets ?? []), newPreset] });
  };

  const handleDeleteCustomPreset = async (presetId: string) => {
    if (!settings) return;
    await handleUpdateSettings({
      customPresets: (settings.customPresets ?? []).filter((p) => p.id !== presetId),
    });
  };

  if (showSplash || !settings) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  return (
    <div className="h-screen w-screen flex bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 overflow-hidden">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab === 'home') {
            setSelectedLanguage('en');
            setScriptMode('original');
          }
          setActiveTab(tab);
        }}
        hasMedia={media !== null}
        license={license}
        theme={settings.theme}
        onToggleTheme={() =>
          handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
        }
      />

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {showRecoveryPrompt && (
          <div className="px-4 py-2.5 bg-amber-500/15 border-b border-amber-500/30 flex items-center justify-between text-xs">
            <span className="text-amber-300 font-medium">
              Capsify closed unexpectedly. Restore your last autosaved session?
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={async () => {
                  const rec = await window.capsify.getRecoveryProject();
                  setShowRecoveryPrompt(false);
                  if (rec) await applyLoadedProject(rec);
                }}
                className="px-3 py-1 rounded-lg bg-amber-500 text-black font-semibold"
              >
                Restore last session
              </button>
              <button
                onClick={() => {
                  setShowRecoveryPrompt(false);
                  window.capsify.clearAutosave();
                }}
                className="px-2.5 py-1 rounded-lg text-zinc-300 hover:bg-zinc-800"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {activeTab === 'home' && (
          <HomeView
            models={models}
            selectedModel={selectedModel}
            onSelectModel={setSelectedModel}
            selectedLanguage={selectedLanguage}
            onSelectLanguage={setSelectedLanguage}
            scriptMode={scriptMode}
            onChangeScriptMode={setScriptMode}
            onStartTranscribe={(fp) => handleStartTranscribe(fp)}
            isTranscribing={isTranscribing}
            progress={transcribeProgress}
            onCancelTranscribe={() => {
              if (activeTranscribeJobRef.current) {
                window.capsify.cancelTranscribe(activeTranscribeJobRef.current);
              }
            }}
            error={transcribeError}
            license={license}
            onTrySample={handleTrySample}
            onOpenProject={handleOpenProject}
            onOpenRecentProject={handleOpenRecentProject}
            recentProjects={settings.recentProjects || []}
          />
        )}

        {activeTab === 'editor' && media && (
          <EditorView
            media={media}
            segments={activeSegments}
            onChangeSegments={handleChangeSegments}
            onUndo={handleUndo}
            onRedo={handleRedo}
            canUndo={historyIdx > 0}
            canRedo={historyIdx < history.length - 1}
            style={style}
            onChangeStyle={setStyle}
            license={license}
            defaultExportFolder={settings.defaultExportFolder}
            defaultExportResolution={settings.defaultExportResolution || '1080x1920'}
            isExporting={isExporting}
            exportProgress={exportProgress}
            exportResult={exportResult}
            onStartExport={handleStartExport}
            onCancelExport={() => {
              if (activeExportJobRef.current) {
                window.capsify.cancelExport(activeExportJobRef.current);
              }
            }}
            onClearExportResult={() => setExportResult(null)}
            selectedLanguage={selectedLanguage}
            detectedLanguage={detectedLanguage}
            onChangeLanguage={setSelectedLanguage}
            scriptMode={scriptMode}
            onChangeScriptMode={setScriptMode}
            onRetranscribe={(langCode) => {
              setSelectedLanguage(langCode);
              setActiveTab('home');
              setTimeout(() => handleStartTranscribe(media.filePath, langCode), 50);
            }}
            customPresets={settings.customPresets ?? []}
            onSaveCustomPreset={handleSaveCustomPreset}
            onDeleteCustomPreset={handleDeleteCustomPreset}
            onSaveProject={() => handleSaveProject(false)}
            projectSavedAt={projectSavedAt}
            videoMissing={videoMissing}
            onLocateVideo={handleLocateVideo}
          />
        )}

        {activeTab === 'batch' && (
          <BatchView
            license={license}
            models={models}
            defaultModel={settings.defaultModel}
            defaultPreset={settings.defaultPreset}
            customPresets={settings.customPresets ?? []}
            defaultExportFolder={settings.defaultExportFolder}
            items={batchItems}
            onChangeItems={setBatchItems}
            isRunning={isBatchRunning}
            onStartBatch={handleStartBatch}
            onCancelBatch={() => window.capsify.cancelBatch()}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            models={models}
            downloadProgress={downloadProgress}
            onDownloadModel={handleDownloadModel}
            onCancelDownload={(id) => window.capsify.cancelModelDownload(id)}
            license={license}
            onActivateLicense={(key) => window.capsify.activateLicense(key)}
            onDeactivateLicense={() => window.capsify.deactivateLicense()}
            onOpenOnboarding={() => setShowOnboarding(true)}
          />
        )}

        {/* Update Ready Toast */}
        {updateReady && (
          <div className="fixed bottom-4 right-4 z-50 p-4 rounded-xl bg-zinc-900 border border-indigo-500/40 shadow-2xl flex items-center gap-3 text-xs">
            <span className="text-zinc-100 font-medium">
              Update v{updateReady.version} ready.
            </span>
            <button
              onClick={() => window.capsify.installUpdateNow()}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
            >
              Restart now
            </button>
            <button
              onClick={() => setUpdateReady(null)}
              className="px-2.5 py-1.5 rounded-lg text-zinc-400 hover:text-zinc-200"
            >
              Later
            </button>
          </div>
        )}
      </main>

      <OnboardingModal
        isOpen={showOnboarding}
        onClose={() => {
          setShowOnboarding(false);
          if (!settings.onboardingCompleted) {
            handleUpdateSettings({ onboardingCompleted: true });
          }
        }}
        onTrySample={handleTrySample}
      />
    </div>
  );
};
