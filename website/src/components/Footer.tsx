import React from 'react';
import Link from 'next/link';
import { LogoMark } from './Navbar';
import { SITE_CONFIG } from '@/lib/config';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <LogoMark />
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xs">
            Offline AI auto-captions for Shorts, Reels, and TikTok creators on Windows 10/11.
          </p>
          <p className="text-xs text-zinc-500">
            Support:{' '}
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}`}
              className="text-violet-600 dark:text-violet-400 hover:underline"
            >
              {SITE_CONFIG.supportEmail}
            </a>
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
            Product
          </h3>
          <ul className="space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
            <li><Link href="/#features" className="hover:text-zinc-900 dark:hover:text-white">Features</Link></li>
            <li><Link href="/pricing" className="hover:text-zinc-900 dark:hover:text-white">Pricing</Link></li>
            <li><Link href="/download" className="hover:text-zinc-900 dark:hover:text-white">Download</Link></li>
            <li><Link href="/faq" className="hover:text-zinc-900 dark:hover:text-white">FAQ</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
            Help
          </h3>
          <ul className="space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
            <li><Link href="/support" className="hover:text-zinc-900 dark:hover:text-white">Support</Link></li>
            <li>
              <a
                href={SITE_CONFIG.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-zinc-900 dark:hover:text-white"
              >
                License Portal
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
            Legal
          </h3>
          <ul className="space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
            <li><Link href="/privacy" className="hover:text-zinc-900 dark:hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-zinc-900 dark:hover:text-white">Terms of Service</Link></li>
            <li><Link href="/refund" className="hover:text-zinc-900 dark:hover:text-white">Refund Policy</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-zinc-200 dark:border-zinc-800/80 py-5 px-4 text-center text-xs text-zinc-500">
        © {new Date().getFullYear()} Capsify. All rights reserved. Payments processed by Lemon Squeezy (Merchant of Record).
      </div>
    </footer>
  );
};
