import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Refund Policy',
  description: 'Capsify refund window and how to request a refund.',
  alternates: { canonical: '/refund' },
};

export default function RefundPage() {
  return (
    <article className="py-16 px-4 sm:px-6 max-w-3xl mx-auto space-y-6 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
        Refund Policy
      </h1>
      <p className="text-xs text-zinc-500">Last updated: {'{{EFFECTIVE_DATE}}'}</p>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
          1. {'{{REFUND_DAYS}}'}-Day Refund Window
        </h2>
        <p>
          Because Capsify includes a Free Trial so you can test transcription, styling, and export
          before purchasing, refunds are available within{' '}
          <strong>{'{{REFUND_DAYS}}'} days</strong> of purchase if you experience a technical
          problem that our support team cannot resolve, or if the software does not work as
          described on a supported Windows 10/11 (64-bit) PC.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">2. How to Request a Refund</h2>
        <p>
          Email{' '}
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="text-violet-500 hover:underline font-medium"
          >
            {SITE_CONFIG.supportEmail}
          </a>{' '}
          with your <strong>Stripe receipt / order email</strong> and a brief description of the
          issue. Refunds are processed back to your original payment method via Stripe.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">3. License Deactivation</h2>
        <p>
          When a refund is issued, the associated license key is automatically disabled.
        </p>
      </section>
    </article>
  );
}
