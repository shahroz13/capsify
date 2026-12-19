import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail, Bug, HelpCircle, ExternalLink } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Support',
  description: 'Get help with Capsify, report a bug, or manage your license.',
  alternates: { canonical: '/support' },
};

export default function SupportPage() {
  return (
    <div className="py-16 px-4 sm:px-6 max-w-3xl mx-auto space-y-10">
      <div className="text-center space-y-3">
        <h1 className="text-4xl font-extrabold tracking-tight">Support</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Need help with installation, licensing, or a bug? We typically reply within{' '}
          <strong>{'{{REPLY_TIME}}'}</strong>.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-6 space-y-3">
          <Mail className="w-6 h-6 text-violet-500" />
          <h2 className="text-lg font-bold">Email Support</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Reach us directly for licensing, billing, or technical assistance.
          </p>
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}?subject=Capsify%20Support`}
            className="inline-block text-sm font-semibold text-violet-500 hover:underline"
          >
            {SITE_CONFIG.supportEmail} →
          </a>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-6 space-y-3">
          <HelpCircle className="w-6 h-6 text-blue-500" />
          <h2 className="text-lg font-bold">Quick Links</h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/faq" className="text-violet-500 hover:underline">
                Read the FAQ →
              </Link>
            </li>
            <li>
              <Link href="/download" className="text-violet-500 hover:underline">
                Windows SmartScreen Install Guide →
              </Link>
            </li>
            <li>
              <a
                href={SITE_CONFIG.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-violet-500 hover:underline"
              >
                Lost your key? Open Customer Portal
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </li>
          </ul>
        </div>
      </div>

      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-6 space-y-3">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Bug className="w-5 h-5 text-violet-500" />
          How to Report a Bug
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          In Capsify, you can click <strong>Help → Report a Bug</strong> or email{' '}
          <span className="font-medium text-zinc-900 dark:text-zinc-200">
            {SITE_CONFIG.supportEmail}
          </span>{' '}
          with:
        </p>
        <ul className="list-disc list-inside space-y-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          <li>Your Capsify app version (found in Settings → About)</li>
          <li>Steps to reproduce the issue</li>
          <li>A screenshot of any error message</li>
          <li>
            Your log file from{' '}
            <code className="text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">
              %APPDATA%\capsify\logs\main.log
            </code>{' '}
            (or click <strong>Help → Open Logs Folder</strong> inside Capsify)
          </li>
        </ul>
      </section>
    </div>
  );
}
