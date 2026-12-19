import React from 'react';
import Link from 'next/link';
import {
  Cpu,
  Clock,
  Sparkles,
  Zap,
  Move,
  Edit3,
  Bookmark,
  Film,
  FileText,
  Layers,
  Languages,
  Type,
  ShieldCheck,
  Download,
  UploadCloud,
  Palette,
} from 'lucide-react';
import { SITE_CONFIG } from '@/lib/config';
import { COMPARISON_ROWS, FEATURES, getFaqItems } from '@/lib/data';
import { DemoSection } from '@/components/DemoMockup';
import { PricingSection } from '@/components/PricingSection';
import { FaqAccordion } from '@/components/FaqAccordion';

function renderFeatureIcon(name: string) {
  const cls = 'w-5 h-5 text-violet-500';
  switch (name) {
    case 'cpu':
      return <Cpu className={cls} />;
    case 'clock':
      return <Clock className={cls} />;
    case 'sparkles':
      return <Sparkles className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
    case 'move':
      return <Move className={cls} />;
    case 'edit':
      return <Edit3 className={cls} />;
    case 'bookmark':
      return <Bookmark className={cls} />;
    case 'film':
      return <Film className={cls} />;
    case 'file':
      return <FileText className={cls} />;
    case 'layers':
      return <Layers className={cls} />;
    case 'languages':
      return <Languages className={cls} />;
    default:
      return <Type className={cls} />;
  }
}

export default function HomePage() {
  const faqItems = getFaqItems(SITE_CONFIG.portalUrl);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Capsify',
    operatingSystem: 'Windows 10, Windows 11',
    applicationCategory: 'MultimediaApplication',
    softwareVersion: SITE_CONFIG.appVersion,
    offers: [
      { '@type': 'Offer', price: '0', priceCurrency: 'USD', name: 'Free Trial' },
      { '@type': 'Offer', price: '19', priceCurrency: 'USD', name: 'Capsify Lite' },
      { '@type': 'Offer', price: '39', priceCurrency: 'USD', name: 'Capsify Pro' },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero */}
      <section className="pt-20 pb-14 px-4 sm:px-6 max-w-5xl mx-auto text-center animate-fade-up">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-600 dark:text-violet-400 text-xs font-semibold mb-6">
          <ShieldCheck className="w-4 h-4" />
          100% Offline Windows Desktop App
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08] text-zinc-900 dark:text-white">
          Add animated captions to your Shorts in minutes.{' '}
          <span className="bg-gradient-to-r from-violet-500 to-blue-500 bg-clip-text text-transparent">
            Offline. No subscription.
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          Capsify transcribes your video on your own PC with AI, and burns in eye-catching captions.
          Also supports Hindi, Urdu and Hinglish.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/download"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-semibold text-sm shadow-lg shadow-violet-600/25 transition-all"
          >
            <Download className="w-4 h-4" />
            Download Free Trial
          </Link>
          <Link
            href="/pricing"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:border-violet-500 font-semibold text-sm text-zinc-900 dark:text-white transition-colors"
          >
            See Pricing
          </Link>
        </div>

        <p className="mt-5 text-xs text-zinc-500 dark:text-zinc-400 font-medium">
          Windows 10/11 • One-time payment • Your videos never leave your PC
        </p>
      </section>

      {/* Demo */}
      <DemoSection />

      {/* How It Works */}
      <section className="py-20 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="text-center max-w-xl mx-auto mb-12">
          <h2 className="text-3xl font-bold tracking-tight">How it works</h2>
          <p className="text-zinc-600 dark:text-zinc-400 mt-2 text-sm">
            From raw clip to captioned vertical video in three simple steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              icon: <UploadCloud className="w-5 h-5 text-violet-500" />,
              title: 'Drop your video',
              desc: 'Drag in any MP4, MOV, MKV, WebM, MP3, or WAV file. Whisper transcribes locally with word-level timing.',
            },
            {
              step: '02',
              icon: <Palette className="w-5 h-5 text-blue-500" />,
              title: 'Pick a caption style',
              desc: 'Choose from 12 presets, 20 animations, and drag your captions anywhere on the video preview.',
            },
            {
              step: '03',
              icon: <Download className="w-5 h-5 text-emerald-500" />,
              title: 'Export',
              desc: 'Render a crisp burned-in MP4 (1080×1920, 1080×1080, or original) or export SRT, VTT, and ASS.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-6 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                  {item.icon}
                </div>
                <span className="text-xs font-bold text-zinc-400">{item.step}</span>
              </div>
              <h3 className="text-lg font-bold">{item.title}</h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Built for short-form creators
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mt-2 text-sm">
            Every tool you need to transcribe, style, and export captions offline.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feat) => (
            <div
              key={feat.title}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 space-y-2.5"
            >
              <div className="w-9 h-9 rounded-lg bg-violet-500/10 flex items-center justify-center">
                {renderFeatureIcon(feat.icon)}
              </div>
              <h3 className="font-bold text-base">{feat.title}</h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {feat.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy Banner */}
      <section className="py-14 px-4 sm:px-6 max-w-5xl mx-auto">
        <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-r from-violet-500/10 to-blue-500/10 p-8 sm:p-10 text-center space-y-3">
          <ShieldCheck className="w-8 h-8 text-violet-500 mx-auto" />
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            100% offline processing. No account. No uploads.
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-300 max-w-xl mx-auto">
            Your unreleased footage, client clips, and audio stay on your own Windows drive from
            start to finish.
          </p>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="py-20 px-4 sm:px-6 max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold tracking-tight">
            Capsify vs. Subscription Caption Tools
          </h2>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
                <th className="py-3.5 px-5 font-semibold">Feature</th>
                <th className="py-3.5 px-5 font-bold text-violet-600 dark:text-violet-400">
                  Capsify
                </th>
                <th className="py-3.5 px-5 font-semibold text-zinc-500">
                  Typical Subscription Tools
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td className="py-3.5 px-5 font-medium">{row.feature}</td>
                  <td className="py-3.5 px-5 text-emerald-600 dark:text-emerald-400 font-medium">
                    {row.capsify}
                  </td>
                  <td className="py-3.5 px-5 text-zinc-500">{row.typical}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pricing */}
      <PricingSection />

      {/* FAQ */}
      <section id="faq" className="py-20 px-4 sm:px-6 max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold tracking-tight">Frequently Asked Questions</h2>
        </div>
        <FaqAccordion items={faqItems} />
      </section>

      {/*
        =======================================================================
        TESTIMONIALS SECTION (Commented out until real customer reviews arrive)
        =======================================================================
        <section className="py-16 px-4 sm:px-6 max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-10">Loved by Creators</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-zinc-800 p-6">
              <p className="text-sm text-zinc-300">"Quote here"</p>
              <p className="mt-4 text-xs text-zinc-500">— Creator Name</p>
            </div>
          </div>
        </section>
      */}

      {/* Final CTA */}
      <section className="py-20 px-4 sm:px-6 max-w-5xl mx-auto">
        <div className="rounded-3xl bg-gradient-to-r from-violet-600 to-blue-600 p-8 sm:p-12 text-center text-white space-y-5 shadow-2xl shadow-violet-600/20">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Ready to caption your next Short offline?
          </h2>
          <p className="text-sm sm:text-base text-violet-100 max-w-xl mx-auto">
            Start with the Free Trial — 3 exports included, no account required.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/download"
              className="px-6 py-3 rounded-xl bg-white text-zinc-900 font-semibold text-sm hover:bg-zinc-100 transition-colors"
            >
              Download Free Trial
            </Link>
            <Link
              href="/pricing"
              className="px-6 py-3 rounded-xl border border-white/40 text-white font-semibold text-sm hover:bg-white/10 transition-colors"
            >
              See Pricing
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
