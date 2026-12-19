import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Capsify software license grant, device limits, and terms of use.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <article className="py-16 px-4 sm:px-6 max-w-3xl mx-auto space-y-6 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
        Terms of Service
      </h1>
      <p className="text-xs text-zinc-500">Last updated: {'{{EFFECTIVE_DATE}}'}</p>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">1. License Grant</h2>
        <p>
          Purchasing a Capsify Lite or Pro license grants you a non-exclusive, non-transferable
          license to install and use Capsify on up to <strong>2 Windows devices</strong>. You may
          use exported videos and subtitle files for both personal and commercial projects. You may
          not share, resell, or redistribute license keys.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">2. Merchant of Record</h2>
        <p>
          All orders and payments are processed by <strong>Lemon Squeezy</strong> as Merchant of
          Record, who handles billing, tax collection, and receipts.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">3. Updates &amp; Availability</h2>
        <p>
          Paid licenses include {SITE_CONFIG.updatesNote}. We may release bug fixes, model
          compatibility updates, and improvements over time.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">4. Termination for Abuse</h2>
        <p>
          We reserve the right to revoke or disable license keys found to be publicly shared,
          pirated, or used in violation of these terms.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">5. Disclaimer &amp; Governing Law</h2>
        <p>
          Capsify is provided &ldquo;as is&rdquo; without warranties of any kind. To the maximum
          extent permitted by law, Capsify is not liable for indirect or consequential damages.
          These terms are governed by the laws of {'{{COUNTRY}}'}.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">6. Contact</h2>
        <p>
          Questions? Email{' '}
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
