import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 1400; // smooth 0 -> 100%
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const next = Math.min(100, Math.round((elapsed / duration) * 100));
      setPercent(next);
      if (next < 100) {
        raf = requestAnimationFrame(tick);
      } else {
        setTimeout(onComplete, 180);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-zinc-950 text-white select-none">
      <div className="w-full max-w-xs text-center space-y-6 px-6">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center shadow-2xl shadow-violet-500/30">
          <Sparkles className="w-8 h-8 text-white" />
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight">Capsify</h1>
          <p className="text-xs font-medium tracking-wide text-violet-400">
            Developed by Sheri
          </p>
        </div>

        <div className="space-y-2">
          <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-blue-500 transition-all duration-75"
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="text-xs font-mono text-zinc-400">{percent}%</div>
        </div>
      </div>
    </div>
  );
};
