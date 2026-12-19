import type { Metadata } from 'next';
import Link from 'next/link';
import { FaqAccordion } from '@/components/FaqAccordion';
import { SITE_CONFIG } from '@/lib/config';
import { getFaqItems } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions',
  description:
    'Answers about Capsify offline AI transcription, licensing, devices, Windows SmartScreen, languages, and refunds.',
  alternates: { canonical: '/faq' },
};

export default function FaqPage() {
  const items = getFaqItems(SITE_CONFIG.portalUrl);

  return (
    <div className="py-16 px-4 sm:px-6 max-w-3xl mx-auto space-y-10">
      <div className="text-center space-y-3">
        <h1 className="text-4xl font-extrabold tracking-tight">Frequently Asked Questions</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Everything you need to know about Capsify on Windows.
        </p>
      </div>

      <FaqAccordion items={items} />

      <div className="text-center pt-4 text-sm text-zinc-600 dark:text-zinc-400">
        Still have questions?{' '}
        <Link href="/support" className="text-violet-500 font-semibold hover:underline">
          Contact Support →
        </Link>
      </div>
    </div>
  );
}
