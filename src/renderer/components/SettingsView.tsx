import React, { useEffect, useState } from 'react';
import {
  FolderOpen,
  Download,
  KeyRound,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Copy,
  ExternalLink,
  Mail,
  HelpCircle,
  FileText,
  Bug,
} from 'lucide-react';
import {
  AppSettings,
  CaptionPresetId,
  ExportResolution,
  LicenseState,
  ModelDownloadProgress,
  ModelInfo,
  WhisperModelId,
} from '../../shared/types';
import { CAPTION_PRESETS } from '../../shared/presets';
import { formatBytes } from '../utils/format';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  models: ModelInfo[];
  downloadProgress: Record<string, ModelDownloadProgress | undefined>;
  onDownloadModel: (id: WhisperModelId) => void;
  onCancelDownload: (id: WhisperModelId) => void;
  license: LicenseState | null;
  onActivateLicense: (key: string) => Promise<{ success: boolean; message: string }>;
  onDeactivateLicense: () => Promise<{ success: boolean; message: string }>;
  onOpenOnboarding: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  models,
  downloadProgress,
  onDownloadModel,
  onCancelDownload,
  license,
  onActivateLicense,
  onDeactivateLicense,
  onOpenOnboarding,
}) => {
  const [licenseInput, setLicenseInput] = useState('');
  const [licenseMsg, setLicenseMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [activating, setActivating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [releaseNotes, setReleaseNotes] = useState<string>('');
  const [appVersion, setAppVersion] = useState<string>('1.0.0');
  const [cacheMsg, setCacheMsg] = useState<string | null>(null);

  useEffect(() => {
    window.capsify.getVersion().then(setAppVersion).catch(() => undefined);
    window.capsify.getReleaseNotes().then(setReleaseNotes).catch(() => undefined);
  }, []);

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseInput.trim()) return;
    setActivating(true);
    setLicenseMsg(null);
    const res = await onActivateLicense(licenseInput.trim());
    setLicenseMsg({ ok: res.success, text: res.message });
    if (res.success) setLicenseInput('');
    setActivating(false);
  };

  const handleDeactivate = async () => {
    setActivating(true);
    const res = await onDeactivateLicense();
    setLicenseMsg({ ok: res.success, text: res.message });
    setActivating(false);
  };

  const handleCopyKey = async () => {
    const ok = await window.capsify.copyLicenseKey();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCheckUpdates = async () => {
    setUpdateMsg('Checking for updates...');
    const res = await window.capsify.checkForUpdates();
    setUpdateMsg(res.message);
    if (res.releaseNotes) setReleaseNotes(res.releaseNotes);
  };

  const handleClearCache = async () => {
    const res = await window.capsify.clearCache();
    setCacheMsg(`Cleared ${formatBytes(res.clearedBytes)} of temporary files.`);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Settings</h1>

        {/* General Preferences */}
        <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Preferences
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Default Export Folder
              </label>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={settings.defaultExportFolder}
                  className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-200 truncate"
                />
                <button
                  onClick={async () => {
                    const folder = await window.capsify.selectFolderDialog();
                    if (folder) onUpdateSettings({ defaultExportFolder: folder });
                  }}
                  className="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium flex items-center gap-1"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Browse
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Default Export Resolution
              </label>
              <select
                value={settings.defaultExportResolution}
                onChange={(e) =>
                  onUpdateSettings({
                    defaultExportResolution: e.target.value as ExportResolution,
                  })
                }
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
              >
                <option value="1080x1920">1080×1920 (9:16 Vertical)</option>
                <option value="original">Original Video Resolution</option>
                <option value="1080x1080">1080×1080 (1:1 Square)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Theme</label>
              <select
                value={settings.theme}
                onChange={(e) =>
                  onUpdateSettings({ theme: e.target.value as 'dark' | 'light' })
                }
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
              >
                <option value="dark">Dark (Default)</option>
                <option value="light">Light</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Default Whisper Model
              </label>
              <select
                value={settings.defaultModel}
                onChange={(e) =>
                  onUpdateSettings({ defaultModel: e.target.value as WhisperModelId })
                }
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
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
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Default Caption Preset
              </label>
              <select
                value={settings.defaultPreset}
                onChange={(e) =>
                  onUpdateSettings({ defaultPreset: e.target.value as CaptionPresetId })
                }
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
              >
                {CAPTION_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Whisper Models */}
        <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Offline Whisper Models
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Tiny and Base are bundled. Download Small or Medium from Hugging Face for higher
              accuracy.
            </p>
          </div>

          <div className="space-y-2.5">
            {models.map((m) => {
              const prog = downloadProgress[m.id];
              return (
                <div
                  key={m.id}
                  className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {m.name}
                      </span>
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
                        {m.sizeLabel}
                      </span>
                      {m.bundled && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-400">
                          Bundled
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {m.speedLabel} · {m.accuracyLabel}
                    </p>
                    {prog && prog.percent < 100 && (
                      <div className="mt-2 space-y-1">
                        <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full bg-indigo-500 transition-all"
                            style={{ width: `${prog.percent}%` }}
                          />
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          Downloading... {prog.percent}% ({formatBytes(prog.downloadedBytes)} /{' '}
                          {formatBytes(prog.totalBytes)})
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    {m.downloaded ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        Ready
                      </span>
                    ) : prog && prog.percent < 100 ? (
                      <button
                        onClick={() => onCancelDownload(m.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/15 text-red-400 text-xs font-medium"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    ) : (
                      <button
                        onClick={() => onDownloadModel(m.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* License */}
        <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-indigo-400" />
                License &amp; Activation
                {license?.isMockMode && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30">
                    MOCK MODE
                  </span>
                )}
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Current Plan:{' '}
                <strong className="uppercase text-indigo-400">{license?.tier || 'free'}</strong> ·
                Up to 2 devices · 7-day offline grace
              </p>
            </div>
            {license && (
              <span className="text-[11px] font-mono text-zinc-500">
                ID: {license.machineIdHash.slice(0, 12)}...
              </span>
            )}
          </div>

          {license?.graceWarning && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{license.graceWarning}</span>
            </div>
          )}

          {license && license.tier !== 'free' ? (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs">
                  <div className="font-semibold text-emerald-400">
                    Key: {license.maskedKey}
                  </div>
                  {license.email && (
                    <div className="text-zinc-300 mt-0.5">
                      Activated Email: <span className="font-medium">{license.email}</span>
                    </div>
                  )}
                  {license.offlineGraceUntil && (
                    <div className="text-zinc-400 mt-0.5">
                      Offline grace valid until{' '}
                      {new Date(license.offlineGraceUntil).toLocaleDateString()}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyKey}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copied ? 'Copied!' : 'Copy key'}
                  </button>
                  <button
                    disabled={activating}
                    onClick={handleDeactivate}
                    className="px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 text-xs font-semibold"
                  >
                    Deactivate this device
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-zinc-400">
                Deactivate first if you are moving to a new PC.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <form onSubmit={handleActivate} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter your license key (CAPS-XXXX-XXXX-XXXX-XXXX)..."
                  value={licenseInput}
                  onChange={(e) => setLicenseInput(e.target.value)}
                  className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono text-zinc-100"
                />
                <button
                  disabled={activating || !licenseInput.trim()}
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {activating ? 'Activating...' : 'Activate'}
                </button>
              </form>
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <button
                  type="button"
                  onClick={() => window.capsify.openCustomerPortal()}
                  className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300"
                >
                  Lost your key?
                  <ExternalLink className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => window.capsify.contactSupport()}
                  className="inline-flex items-center gap-1 hover:text-zinc-200"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Contact support
                </button>
              </div>
            </div>
          )}

          {licenseMsg && (
            <div
              className={`flex items-center gap-2 text-xs p-2.5 rounded-lg ${
                licenseMsg.ok
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'bg-red-500/10 text-red-400'
              }`}
            >
              {licenseMsg.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{licenseMsg.text}</span>
            </div>
          )}
        </section>

        {/* About & Help */}
        <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                About Capsify &amp; Help
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Version v{appVersion} · Windows 10/11 64-bit
              </p>
            </div>
            <button
              onClick={handleCheckUpdates}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Check for updates
            </button>
          </div>

          {updateMsg && <p className="text-xs text-zinc-400">{updateMsg}</p>}
          {releaseNotes && (
            <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 whitespace-pre-wrap">
              <div className="font-semibold text-zinc-200 mb-1">Latest Release Notes</div>
              {releaseNotes}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-800">
            <button
              onClick={onOpenOnboarding}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Onboarding Guide
            </button>
            <button
              onClick={() => window.capsify.openLogsFolder()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium"
            >
              <FileText className="w-3.5 h-3.5" />
              Open Logs Folder
            </button>
            <button
              onClick={() => window.capsify.reportBug()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium"
            >
              <Bug className="w-3.5 h-3.5" />
              Report a Bug
            </button>
            <button
              onClick={handleClearCache}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Temp Cache
            </button>
            {license?.isDevMode && (
              <button
                onClick={async () => {
                  await window.capsify.resetTrialCounter();
                  setCacheMsg('Dev: Free trial export counter reset to 0.');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 text-xs font-medium"
              >
                Reset trial counter
              </button>
            )}
          </div>
          {cacheMsg && <p className="text-xs text-zinc-400">{cacheMsg}</p>}
        </section>
      </div>
    </div>
  );
};
