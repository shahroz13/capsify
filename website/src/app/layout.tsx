import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Analytics } from '@vercel/analytics/react';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SITE_CONFIG } from '@/lib/config';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.siteUrl),
  title: {
    default: 'Capsify — Offline AI Auto-Captions for Windows',
    template: '%s | Capsify',
  },
  description:
    'Add animated captions to your Shorts, Reels, and TikToks in minutes. 100% offline AI transcription on Windows. One-time payment, no subscription.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: SITE_CONFIG.siteUrl,
    siteName: 'Capsify',
    title: 'Capsify — Offline AI Auto-Captions for Windows',
    description:
      'Add animated captions to your Shorts in minutes. Offline. No subscription.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Capsify — Offline AI Auto-Captions for Windows',
    description:
      'Add animated captions to your Shorts in minutes. Offline. No subscription.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.className} min-h-screen flex flex-col bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 antialiased`}
      >
        <ThemeProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </ThemeProvider>
        {SITE_CONFIG.enableAnalytics && <Analytics />}
      </body>
    </html>
  );
}
