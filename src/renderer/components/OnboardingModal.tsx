import React from 'react';
import { UploadCloud, Palette, Download, Play, X, Sparkles } from 'lucide-react';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTrySample: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onClose,
  onTrySample,
}) => {
  if (!isOpen) return null;

  const steps = [
    {
      num: '1',
      icon: <UploadCloud className="w-5 h-5 text-indigo-400" />,
      title: 'Drop a Video',
      desc: 'Drag any MP4, MOV, MKV, or audio clip. Capsify transcribes 100% offline on your PC with word-level timing.',
    },
    {
      num: '2',
      icon: <Palette className="w-5 h-5 text-violet-400" />,
      title: 'Pick a Caption Style',
      desc: 'Choose from 12 creator presets, 20 animations, and drag captions anywhere on your video.',
    },
    {
      num: '3',
      icon: <Download className="w-5 h-5 text-emerald-400" />,
      title: 'Export in Seconds',
      desc: 'Render crisp 1080×1920 MP4s with burned-in captions or export SRT, VTT, and ASS files.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <h2 className="font-bold text-base text-zinc-100">Welcome to Capsify</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {steps.map((s) => (
              <div
                key={s.num}
                className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                    {s.icon}
                  </div>
                  <span className="text-xs font-bold text-zinc-600">STEP {s.num}</span>
                </div>
                <h3 className="text-sm font-semibold text-zinc-100">{s.title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-800">
            <button
              onClick={() => {
                onClose();
                onTrySample();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/20"
            >
              <Play className="w-3.5 h-3.5" />
              Try with sample (10s English clip)
            </button>

            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold"
            >
              Get Started
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
