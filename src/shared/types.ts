export type LicenseTier = 'free' | 'lite' | 'pro';

export type WhisperModelId = 'tiny' | 'base' | 'small' | 'medium';

export type ScriptMode = 'original' | 'roman';

export type CaptionPresetId =
  | 'word-highlight'
  | 'karaoke'
  | 'pop-in'
  | 'mrbeast'
  | 'minimal-white'
  | 'boxed'
  | 'neon'
  | 'gradient'
  | 'typewriter'
  | 'shadow-lift'
  | 'two-line-classic'
  | 'subtitle-bar';

export type VideoEffectId =
  | 'none'
  | 'cinematic'
  | 'warm'
  | 'cool'
  | 'bw'
  | 'vivid'
  | 'vintage'
  | 'dark-mood'
  | 'high-contrast'
  | 'soft-glow';

export type CaptionPosition = 'top' | 'middle' | 'bottom' | 'custom';

export type CaptionAnimationId =
  | 'none'
  | 'pop-in'
  | 'bounce'
  | 'zoom-in'
  | 'zoom-out'
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'slide-right'
  | 'fade'
  | 'blur-in'
  | 'glow-pulse'
  | 'shake'
  | 'tilt-pop'
  | 'flip-in'
  | 'elastic'
  | 'typewriter'
  | 'karaoke-fill'
  | 'letter-expand'
  | 'drop-slam';

export type ExportResolution = 'original' | '1080x1920' | '1080x1080';

export type ExportFormat = 'mp4' | 'srt' | 'vtt' | 'ass';

export interface WordTimestamp {
  id: string;
  text: string;
  start: number; // seconds
  end: number; // seconds
}

export interface CaptionSegment {
  id: string;
  start: number; // seconds
  end: number; // seconds
  text: string;
  words: WordTimestamp[];
}

export interface CaptionStyle {
  presetId: CaptionPresetId;
  fontFamily: string;
  fontSize: number; // px relative to 1080p height
  color: string; // hex
  activeWordColor: string; // hex
  outlineColor: string; // hex
  outlineWidth: number; // 0..10
  shadowBlur: number; // 0..20
  shadowColor: string; // hex
  backgroundBox: boolean;
  backgroundColor: string; // hex
  backgroundOpacity: number; // 0..1
  position: CaptionPosition;
  customX?: number; // percentage 0..100
  customY?: number; // percentage 0..100
  maxWordsPerLine: number; // 1..5
  uppercase: boolean;
  emoji: boolean;
  animation?: CaptionAnimationId;
  videoEffect?: VideoEffectId;
}

export interface CaptionPreset {
  id: CaptionPresetId;
  name: string;
  description: string;
  proOnly: boolean;
  liteAvailable: boolean;
  style: CaptionStyle;
}

export interface VideoMetadata {
  filePath: string;
  fileName: string;
  duration: number; // seconds
  width: number;
  height: number;
  hasAudio: boolean;
  fileSize: number;
}

export interface TranscribeProgress {
  jobId: string;
  stage: 'probing' | 'extracting' | 'transcribing' | 'finalizing';
  percent: number;
  etaSeconds: number | null;
  message: string;
}

export interface ExportProgress {
  jobId: string;
  percent: number;
  etaSeconds: number | null;
  message: string;
}

export interface ExportOptions {
  jobId: string;
  videoPath: string;
  segments: CaptionSegment[];
  style: CaptionStyle;
  format: ExportFormat;
  resolution: ExportResolution;
  outputPath: string;
  videoWidth: number;
  videoHeight: number;
  videoDuration: number;
}

export interface ExportResult {
  success: boolean;
  outputPath?: string;
  error?: string;
  cancelled?: boolean;
}

export interface ModelInfo {
  id: WhisperModelId;
  name: string;
  sizeLabel: string;
  sizeBytes: number;
  speedLabel: string;
  accuracyLabel: string;
  bundled: boolean;
  proOnly: boolean;
  downloaded: boolean;
  filePath: string;
  downloadUrl: string;
}

export interface ModelDownloadProgress {
  modelId: WhisperModelId;
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
}

export interface LicenseState {
  tier: LicenseTier;
  email: string | null;
  maskedKey: string | null;
  rawKeyForCopy: string | null;
  instanceId: string | null;
  activatedAt: string | null;
  lastVerifiedAt: string | null;
  offlineGraceUntil: string | null;
  machineIdHash: string;
  freeExportsUsed: number;
  freeExportsLimit: number;
  isGraceExpired: boolean;
  graceWarning: string | null;
  isDevMode: boolean;
  isMockMode: boolean;
  portalUrl: string;
  supportEmail: string;
}

export interface CustomCaptionPreset {
  id: string;
  name: string;
  style: CaptionStyle;
}

export interface RecentProjectEntry {
  filePath: string;
  name: string;
  videoPath: string;
  updatedAt: string;
}

export interface CapsifyProjectFile {
  version: number;
  name: string;
  videoPath: string;
  language: string;
  detectedLanguage?: string;
  scriptMode: ScriptMode;
  originalSegments: CaptionSegment[];
  romanSegments: CaptionSegment[];
  style: CaptionStyle;
  updatedAt: string;
}

export interface AppSettings {
  schemaVersion: number;
  defaultExportFolder: string;
  defaultExportResolution: ExportResolution;
  defaultModel: WhisperModelId;
  defaultPreset: CaptionPresetId;
  theme: 'dark' | 'light';
  customPresets?: CustomCaptionPreset[];
  onboardingCompleted: boolean;
  recentProjects: RecentProjectEntry[];
}

export interface BatchItem {
  id: string;
  filePath: string;
  fileName: string;
  status: 'queued' | 'transcribing' | 'exporting' | 'done' | 'error' | 'cancelled';
  progress: number;
  stageMessage: string;
  outputPath?: string;
  error?: string;
}

export interface BatchJobOptions {
  items: { id: string; filePath: string }[];
  language: string;
  scriptMode?: ScriptMode;
  modelId: WhisperModelId;
  style: CaptionStyle;
  resolution: ExportResolution;
  exportFolder: string;
}

export interface UpdateStatusPayload {
  status: 'checking' | 'available' | 'downloading' | 'ready' | 'up-to-date' | 'error';
  version?: string;
  releaseNotes?: string;
  percent?: number;
  message: string;
}
