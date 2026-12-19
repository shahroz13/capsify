'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { FaqItem } from '@/lib/data';

export const FaqAccordion: React.FC<{ items: FaqItem[] }> = ({ items }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.question}
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 overflow-hidden"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-zinc-900 dark:text-zinc-100"
            >
              <span>{item.question}</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 text-zinc-500 transition-transform ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-5 pb-4 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed space-y-2">
                <p>{item.answer}</p>
                {item.link && (
                  <p>
                    {item.link.external ? (
                      <a
                        href={item.link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-violet-600 dark:text-violet-400 font-medium hover:underline"
                      >
                        {item.link.label} →
                      </a>
                    ) : (
                      <Link
                        href={item.link.href}
                        className="text-violet-600 dark:text-violet-400 font-medium hover:underline"
                      >
                        {item.link.label} →
                      </Link>
                    )}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
