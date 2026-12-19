import React from 'react';
import Link from 'next/link';
import { Check, Sparkles } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/config';
import { ActionButton } from './ActionButton';

export const PricingSection: React.FC = () => {
  const plans = [
    {
      name: 'Free Trial',
      price: '$0',
      subtitle: 'Try the full workflow offline',
      popular: false,
      features: [
        '3 MP4 exports (with small watermark)',
        'Videos up to 60 seconds',
        '6 built-in caption presets',
        'Unlimited SRT, VTT & ASS exports',
      ],
      cta: (
        <Link
          href="/download"
          className="block w-full text-center py-2.5 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:border-violet-500 text-sm font-semibold text-zinc-900 dark:text-white transition-colors"
        >
          Download Free Trial
        </Link>
      ),
    },
    {
      name: 'Lite',
      price: '$19',
      subtitle: 'One-time payment • 2 devices',
      popular: false,
      features: [
        'Unlimited exports, no watermark',
        '6 built-in caption presets + custom presets',
        'Videos up to 30 minutes',
        '1 video at a time (single editor)',
        '2 Windows devices per key',
      ],
      cta: (
        <ActionButton
          href={SITE_CONFIG.checkoutLiteUrl}
          external
          className="block w-full text-center py-2.5 px-4 rounded-xl bg-zinc-900 dark:bg-zinc-800 hover:bg-zinc-800 dark:hover:bg-zinc-700 text-white text-sm font-semibold transition-colors"
        >
          Buy Lite — $19
        </ActionButton>
      ),
    },
    {
      name: 'Pro',
      price: '$39',
      subtitle: 'One-time payment • 2 devices',
      popular: true,
      features: [
        'Everything in Lite',
        'All 12 caption presets + 20 animations',
        'Batch mode (up to 20 videos at once)',
        'All 20+ languages + larger AI models',
        '2 Windows devices per key',
      ],
      cta: (
        <ActionButton
          href={SITE_CONFIG.checkoutProUrl}
          external
          className="block w-full text-center py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white text-sm font-semibold shadow-lg shadow-violet-600/25 transition-all"
        >
          Buy Pro — $39
        </ActionButton>
      ),
    },
  ];

  return (
    <section id="pricing" className="py-20 px-4 sm:px-6 max-w-6xl mx-auto">
      <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
        {SITE_CONFIG.launchOffer && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/15 text-violet-400 border border-violet-500/30 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Launch price
          </span>
        )}
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
          Pay once. Caption forever.
        </h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          No monthly subscriptions, no per-minute credits, and no surprise renewals.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`relative rounded-2xl p-6 flex flex-col justify-between border ${
              plan.popular
                ? 'border-violet-500 bg-zinc-50 dark:bg-zinc-900 shadow-xl shadow-violet-500/10'
                : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60'
            }`}
          >
            {plan.popular && (
              <span className="absolute -top-3 left-6 px-3 py-0.5 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 text-white text-xs font-semibold">
                Most popular
              </span>
            )}

            <div>
              <div className="flex items-baseline justify-between">
                <h3 className="text-lg font-bold">{plan.name}</h3>
                {SITE_CONFIG.launchOffer && plan.price !== '$0' && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                    Launch price
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold">{plan.price}</span>
                {plan.price !== '$0' && (
                  <span className="text-xs text-zinc-500">one-time</span>
                )}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{plan.subtitle}</p>

              <ul className="mt-6 space-y-3 text-sm text-zinc-700 dark:text-zinc-300">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">{plan.cta}</div>
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-zinc-500 mt-6">
        {SITE_CONFIG.updatesNote} • Payments processed securely by Lemon Squeezy (Merchant of Record).
      </p>
    </section>
  );
};
