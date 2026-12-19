import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Capsify handles your videos, audio, and license data.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <article className="py-16 px-4 sm:px-6 max-w-3xl mx-auto space-y-6 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
        Privacy Policy
      </h1>
      <p className="text-xs text-zinc-500">Last updated: {'{{EFFECTIVE_DATE}}'}</p>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">1. Offline Media Processing</h2>
        <p>
          Capsify processes all video and audio files 100% locally on your Windows PC. Your videos,
          audio tracks, and transcripts are never uploaded to our servers or any third-party cloud
          transcription service.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">2. License Verification</h2>
        <p>
          If you purchase a Lite or Pro license, payments are processed by{' '}
          <strong>Lemon Squeezy</strong> (our Merchant of Record). When you activate or verify a
          license key, the desktop app contacts Lemon Squeezy&apos;s license API solely to validate
          your key and bind it to a hashed machine identifier (up to 2 devices per key). Your
          license key and instance ID are encrypted locally using Windows{' '}
          <code>safeStorage</code>.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">3. Website Analytics</h2>
        <p>
          The Capsify desktop app contains no telemetry. Our marketing website may use
          privacy-friendly, cookie-less page-view analytics (Vercel Analytics) only when enabled.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">4. Contact</h2>
        <p>
          If you have any privacy questions, contact us at{' '}
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="text-violet-500 hover:underline font-medium"
          >
            {SITE_CONFIG.supportEmail}
          </a>
          .
        </p>
      </section>
    </article>
  );
}
