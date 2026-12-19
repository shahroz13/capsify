import React from 'react';
import {
  Sparkles,
  Home,
  Film,
  Layers,
  Settings,
  Sun,
  Moon,
  Crown,
} from 'lucide-react';
import { LicenseState } from '../../shared/types';

export type NavTab = 'home' | 'editor' | 'batch' | 'settings';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  hasMedia: boolean;
  license: LicenseState | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  hasMedia,
  license,
  theme,
  onToggleTheme,
}) => {
  const tier = license?.tier ?? 'free';

  const navItems: {
    id: NavTab;
    label: string;
    icon: React.ReactNode;
    badge?: string;
  }[] = [
    { id: 'home', label: 'New Project', icon: <Home className="w-4 h-4" /> },
    ...(hasMedia
      ? [{ id: 'editor' as NavTab, label: 'Editor', icon: <Film className="w-4 h-4" /> }]
      : []),
    {
      id: 'batch',
      label: 'Batch Mode',
      icon: <Layers className="w-4 h-4" />,
      badge: tier === 'pro' ? undefined : 'PRO',
    },
  ];

  return (
    <aside className="w-56 shrink-0 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 flex flex-col justify-between p-3 select-none">
      <div>
        <div className="flex items-center gap-2.5 px-2.5 py-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="font-bold text-sm tracking-tight text-zinc-900 dark:text-zinc-100">
              Capsify
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Offline AI Captions
            </div>
          </div>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/70'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/30">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 pt-3 border-t border-zinc-200 dark:border-zinc-800">
        <div className="px-2.5 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700/60">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 text-zinc-800 dark:text-zinc-200">
              <Crown
                className={`w-3.5 h-3.5 ${
                  tier === 'pro'
                    ? 'text-amber-400'
                    : tier === 'lite'
                      ? 'text-indigo-400'
                      : 'text-zinc-400'
                }`}
              />
              {tier === 'pro' ? 'Pro Plan' : tier === 'lite' ? 'Lite Plan' : 'Free Trial'}
            </span>
          </div>
          {tier === 'free' && license && (
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
              {Math.max(0, license.freeExportsLimit - license.freeExportsUsed)} of{' '}
              {license.freeExportsLimit} watermarked exports left
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <button
            onClick={onToggleTheme}
            className="flex-1 flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            {theme === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => onSelectTab('settings')}
            title="Settings"
            aria-label="Open Settings"
            className={`p-2 rounded-lg border transition-colors ${
              activeTab === 'settings'
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
