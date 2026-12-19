import type { Metadata } from 'next';
import { PricingSection } from '@/components/PricingSection';
import { COMPARISON_ROWS } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'One-time payment pricing for Capsify Lite ($19) and Pro ($39), plus a Free Trial.',
  alternates: { canonical: '/pricing' },
};

export default function PricingPage() {
  return (
    <div className="py-8">
      <PricingSection />

      <section className="py-12 px-4 sm:px-6 max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold text-center mb-8">
          Why creators switch from monthly subscriptions
        </h2>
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
    </div>
  );
}
