import type { Metadata } from 'next';
import Link from 'next/link';
import { Download, ShieldAlert, CheckCircle2, KeyRound, Monitor } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/config';
import { ActionButton } from '@/components/ActionButton';

export const metadata: Metadata = {
  title: 'Download Capsify for Windows',
  description:
    'Download Capsify for Windows 10/11 (64-bit). Includes Free Trial with 3 exports and offline AI transcription.',
  alternates: { canonical: '/download' },
};

export default function DownloadPage() {
  return (
    <div className="py-16 px-4 sm:px-6 max-w-4xl mx-auto space-y-14">
      {/* Header + Download CTA */}
      <section className="text-center space-y-5">
        <span className="inline-block px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-500 text-xs font-semibold">
          Version {SITE_CONFIG.appVersion} • Windows 10/11 (64-bit)
        </span>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
          Download Capsify
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400 max-w-xl mx-auto text-sm sm:text-base">
          Includes the Free Trial (3 MP4 exports up to 60s, unlimited SRT/VTT/ASS) and bundled
          offline Whisper AI models.
        </p>

        <div className="pt-2">
          <ActionButton
            href={SITE_CONFIG.downloadUrl}
            external
            comingSoonLabel="Coming soon — Installer uploading"
            className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-bold text-base shadow-xl shadow-violet-600/25 transition-all"
          >
            <Download className="w-5 h-5" />
            Download Capsify Setup (.exe)
          </ActionButton>
        </div>
      </section>

      {/* System Requirements */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-6">
        <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
          <Monitor className="w-5 h-5 text-violet-500" />
          System Requirements
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
            <div className="text-xs text-zinc-500">Operating System</div>
            <div className="font-semibold mt-1">Windows 10 / 11 (64-bit)</div>
          </div>
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
            <div className="text-xs text-zinc-500">Memory (RAM)</div>
            <div className="font-semibold mt-1">8 GB RAM recommended</div>
          </div>
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
            <div className="text-xs text-zinc-500">Disk Space</div>
            <div className="font-semibold mt-1">~1 GB free disk space</div>
          </div>
        </div>
      </section>

      {/* 3-Step Install Guide + SmartScreen CSS Illustration */}
      <section className="space-y-6">
        <h2 className="text-2xl font-bold">3-Step Install Guide</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 space-y-2">
            <div className="text-xs font-bold text-violet-500">STEP 1</div>
            <h3 className="font-bold">Run the Installer</h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Double-click <code className="text-xs">Capsify-Setup-{SITE_CONFIG.appVersion}.exe</code>{' '}
              from your Downloads folder.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 space-y-2">
            <div className="text-xs font-bold text-violet-500">STEP 2</div>
            <h3 className="font-bold">Bypass SmartScreen</h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Because Capsify is new and not yet code-signed, click{' '}
              <strong>More info</strong> → <strong>Run anyway</strong> if Windows Defender
              SmartScreen appears.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 space-y-2">
            <div className="text-xs font-bold text-violet-500">STEP 3</div>
            <h3 className="font-bold">Start Captioning</h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Launch Capsify from your Desktop or Start Menu and drop your first video.
            </p>
          </div>
        </div>

        {/* CSS-drawn SmartScreen Illustration */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-blue-950 text-white p-6 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-200">
            <ShieldAlert className="w-4 h-4" />
            Windows protected your PC (SmartScreen Example)
          </div>
          <p className="text-sm text-blue-100 max-w-2xl">
            Microsoft Defender SmartScreen prevented an unrecognized app from starting. Running
            this app might put your PC at risk.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="underline text-xs text-white font-semibold px-2 py-1 rounded bg-white/10">
              1. Click &ldquo;More info&rdquo;
            </span>
            <span className="text-blue-300">→</span>
            <span className="px-4 py-1.5 rounded bg-white/20 border border-white/40 text-xs font-semibold">
              2. Click &ldquo;Run anyway&rdquo;
            </span>
          </div>
        </div>
      </section>

      {/* How to Activate License */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-6 space-y-3">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-violet-500" />
          How to activate your Lite or Pro license
        </h2>
        <ol className="list-decimal list-inside space-y-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          <li>Open Capsify and click <strong>Settings</strong> in the bottom-left sidebar.</li>
          <li>Scroll to <strong>License &amp; Activation</strong>.</li>
          <li>Paste the license key from your Lemon Squeezy receipt email and click <strong>Activate</strong>.</li>
        </ol>
        <div className="pt-2 flex items-center gap-2 text-xs text-zinc-500">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          Need help? Visit our{' '}
          <Link href="/support" className="text-violet-500 hover:underline font-medium">
            Support page
          </Link>
          .
        </div>
      </section>
    </div>
  );
}
