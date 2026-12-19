import React from 'react';
import { Play } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/config';

export const DemoSection: React.FC = () => {
  const demoUrl = SITE_CONFIG.demoVideoUrl.trim();
  const isYoutube = demoUrl.includes('youtube.com') || demoUrl.includes('youtu.be');

  return (
    <section className="py-12 px-4 sm:px-6 max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Video Demo / Poster */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-900 overflow-hidden aspect-video flex items-center justify-center relative shadow-xl">
          {demoUrl ? (
            isYoutube ? (
              <iframe
                src={demoUrl}
                title="Capsify Product Demo"
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video src={demoUrl} controls className="w-full h-full object-cover" />
            )
          ) : (
            <div className="text-center p-8 space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-br from-violet-600 to-blue-600 flex items-center justify-center text-white shadow-lg">
                <Play className="w-6 h-6 ml-0.5" />
              </div>
              <p className="text-sm font-semibold text-zinc-200">
                Capsify Desktop Workflow Preview
              </p>
              <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                Drop a clip, pick a preset, drag captions anywhere, and export 1080×1920 MP4s offline.
              </p>
            </div>
          )}
        </div>

        {/* CSS Before / After Mockup */}
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-900 p-4 flex flex-col justify-between aspect-[9/14] relative overflow-hidden">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Before
            </div>
            <div className="my-auto text-center space-y-2">
              <div className="w-16 h-16 mx-auto rounded-full bg-zinc-800 border border-zinc-700" />
              <div className="h-2.5 w-24 mx-auto rounded bg-zinc-800" />
              <div className="h-2 w-16 mx-auto rounded bg-zinc-800/70" />
            </div>
            <div className="text-center text-xs text-zinc-500">No captions • Easy to scroll past</div>
          </div>

          <div className="rounded-2xl border border-violet-500/40 bg-gradient-to-b from-zinc-900 to-indigo-950/60 p-4 flex flex-col justify-between aspect-[9/14] relative overflow-hidden shadow-lg shadow-violet-500/10">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-400">
              After (Capsify)
            </div>
            <div className="my-auto text-center space-y-3">
              <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-violet-500/30 to-blue-500/30 border border-violet-400/40" />
              <div className="px-2 py-1.5 rounded-lg">
                <p className="text-lg sm:text-xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                  ADD <span className="text-yellow-400">ANIMATED</span> CAPTIONS
                </p>
              </div>
            </div>
            <div className="text-center text-xs text-violet-300">
              Word-by-word highlight • 1080×1920
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
