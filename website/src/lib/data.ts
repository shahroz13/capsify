export interface FeatureItem {
  title: string;
  description: string;
  icon: string;
}

export interface FaqItem {
  question: string;
  answer: string;
  link?: { label: string; href: string; external?: boolean };
}

export const FEATURES: FeatureItem[] = [
  {
    title: 'Offline AI Transcription (Whisper)',
    description:
      'Runs 100% locally on your Windows PC using bundled Whisper models. No cloud queues or upload limits.',
    icon: 'cpu',
  },
  {
    title: 'Word-Level Timing',
    description:
      'Every spoken word gets its own timestamp so active-word highlights and animations stay locked to your voice.',
    icon: 'clock',
  },
  {
    title: '12 Caption Presets',
    description:
      'Word Highlight, Karaoke, Pop-In Bounce, Outline Bold (MrBeast style), Minimal White, Boxed, Neon, and more.',
    icon: 'sparkles',
  },
  {
    title: '20 Caption Animations',
    description:
      'Pop-In, Bounce, Zoom, Slide, Blur Reveal, Glow Pulse, Impact Shake, Elastic, Typewriter, and Karaoke Sweep.',
    icon: 'zap',
  },
  {
    title: 'Drag Captions Anywhere',
    description:
      'Click and drag captions directly on the video preview to place them anywhere, or snap to Top, Middle, or Bottom.',
    icon: 'move',
  },
  {
    title: 'Edit Text & Timing',
    description:
      'Fix any word, adjust start/end timestamps, split or merge lines, undo/redo, and click any word to jump playback.',
    icon: 'edit',
  },
  {
    title: 'Custom Presets',
    description:
      'Save your exact font, colors, outline, shadow, and animation combination as a reusable custom preset.',
    icon: 'bookmark',
  },
  {
    title: 'Burn-In MP4 Export',
    description:
      'Render ready-to-post MP4s in 1080×1920 (9:16), 1080×1080 (1:1), or original resolution with bundled FFmpeg.',
    icon: 'film',
  },
  {
    title: 'SRT, VTT & ASS Export',
    description:
      'Need clean subtitle files for Premiere, DaVinci Resolve, or YouTube? Export SRT, VTT, or styled ASS in one click.',
    icon: 'file',
  },
  {
    title: 'Batch Mode (Pro)',
    description:
      'Queue up to 20 videos, apply one preset across the entire batch, and process sequentially with per-item retry.',
    icon: 'layers',
  },
  {
    title: '20+ Languages + Hindi, Urdu & Hinglish',
    description:
      'English-first with Spanish, French, German, Arabic, Hindi, Urdu (full RTL + Devanagari), and an optional Roman (Hinglish) mode.',
    icon: 'languages',
  },
  {
    title: 'Bundled Fonts & Auto-Update',
    description:
      'Ships with 6 Google Fonts (Latin, Arabic/Urdu, Devanagari) and automatic background updates via GitHub Releases.',
    icon: 'type',
  },
];

export const COMPARISON_ROWS = [
  {
    feature: 'Video & audio processing',
    capsify: '100% offline on your PC',
    typical: 'Uploaded to cloud servers',
  },
  {
    feature: 'Pricing model',
    capsify: 'One-time payment ($19 or $39)',
    typical: '$15–$40 every month forever',
  },
  {
    feature: 'Watermark on paid plans',
    capsify: 'None',
    typical: 'Removed only on higher tiers',
  },
  {
    feature: 'Batch processing (up to 20 videos)',
    capsify: 'Included in Pro ($39 once)',
    typical: 'Locked behind expensive team plans',
  },
  {
    feature: 'Account & login required',
    capsify: 'No account needed',
    typical: 'Mandatory account & tracking',
  },
  {
    feature: 'Works without internet',
    capsify: 'Yes (7-day license grace)',
    typical: 'No — fails offline',
  },
];

export function getFaqItems(portalUrl: string): FaqItem[] {
  return [
    {
      question: 'Is Capsify really 100% offline?',
      answer:
        'Yes. Both audio extraction (FFmpeg) and AI speech recognition (whisper.cpp) run locally on your Windows PC. Your videos and audio never leave your computer. An internet connection is only used if you activate a license key, download optional larger AI models, or check for app updates.',
    },
    {
      question: 'What do I get in the Free Trial?',
      answer:
        'The Free Trial includes 3 MP4 exports (up to 60 seconds per video) with a small "Made with Capsify" watermark in the bottom-right corner, 6 caption presets, and unlimited SRT/VTT/ASS exports so you can test the full workflow before buying.',
    },
    {
      question: 'I lost my license key — how do I recover it?',
      answer:
        'Check your purchase confirmation email or open the customer billing portal to manage your order and recover your key.',
      link: { label: 'Open Customer Portal', href: portalUrl, external: true },
    },
    {
      question: 'How do I move my license to a new PC?',
      answer:
        'Open Capsify on your old PC, go to Settings > License, and click "Deactivate this device". That frees up the activation slot immediately so you can activate on your new Windows PC.',
    },
    {
      question: 'How many devices can I use with one key?',
      answer:
        'Each Lite or Pro license key works on up to 2 Windows devices at the same time. Reinstalling Capsify on the same PC reuses your existing slot automatically.',
    },
    {
      question: 'Windows says "Unknown publisher" (SmartScreen) — is it safe?',
      answer:
        'Yes. Capsify is a brand-new independent app and is not yet code-signed with an EV certificate. On the Windows SmartScreen prompt, click "More info" and then "Run anyway". See our Download page for step-by-step screenshots.',
      link: { label: 'View Install Guide', href: '/download' },
    },
    {
      question: 'Which languages are supported?',
      answer:
        'Capsify is English-first and supports 20+ languages including Auto-Detect, Spanish, French, German, Portuguese, Italian, Turkish, Indonesian, Arabic, Hindi, Urdu, Japanese, Korean, Chinese, and more — including full RTL support and an optional Roman (Hinglish) script toggle for Hindi and Urdu.',
    },
    {
      question: 'What video and audio formats are supported?',
      answer:
        'You can import MP4, MOV, MKV, WebM, MP3, and WAV files up to 30 minutes long, and export burned-in MP4s (1080×1920, 1080×1080, or original resolution) plus SRT, VTT, and ASS subtitle files.',
    },
    {
      question: 'Do you offer refunds?',
      answer:
        'Yes. If you run into technical issues that we cannot resolve or the software does not work as described, you can request a refund under our Refund Policy.',
      link: { label: 'Read Refund Policy', href: '/refund' },
    },
    {
      question: 'Does Capsify work on Mac?',
      answer:
        'Not yet — Capsify is currently built for Windows 10 and Windows 11 (64-bit) only.',
    },
  ];
}
