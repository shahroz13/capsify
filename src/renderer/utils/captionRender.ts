import { CaptionSegment, CaptionStyle, WordTimestamp } from '../../shared/types';

const EMOJI_MAP: Record<string, string> = {
  fire: '🔥',
  lit: '🔥',
  hot: '🔥',
  money: '💰',
  cash: '💵',
  rich: '💸',
  dollar: '💲',
  rocket: '🚀',
  launch: '🚀',
  fast: '⚡',
  power: '⚡',
  love: '❤️',
  heart: '❤️',
  laugh: '😂',
  funny: '😂',
  crazy: '🤯',
  mind: '🤯',
  wow: '😮',
  win: '🏆',
  winner: '🏆',
  best: '🏆',
  stop: '🛑',
  warning: '⚠️',
  secret: '🤫',
  idea: '💡',
  check: '✅',
  yes: '✅',
  no: '❌',
  world: '🌍',
  video: '🎬',
  music: '🎵',
  time: '⏰',
  star: '⭐',
  hundred: '💯',
};

export function decorateWord(text: string, style: CaptionStyle): string {
  let out = text.trim();
  if (style.uppercase) out = out.toUpperCase();
  if (style.emoji) {
    const clean = out.toLowerCase().replace(/[^a-z]/g, '');
    const emoji = EMOJI_MAP[clean];
    if (emoji && !out.includes(emoji)) {
      out = `${out} ${emoji}`;
    }
  }
  return out;
}

export interface PreviewChunk {
  start: number;
  end: number;
  words: WordTimestamp[];
}

export function getActiveChunk(
  segments: CaptionSegment[],
  currentTime: number,
  maxWordsPerLine: number
): PreviewChunk | null {
  const limit = Math.max(1, Math.min(5, maxWordsPerLine));
  for (const seg of segments) {
    if (currentTime < seg.start - 0.05 || currentTime > seg.end + 0.05) continue;
    const words =
      seg.words && seg.words.length > 0
        ? seg.words
        : seg.text
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map((w, idx, arr) => {
              const dur = Math.max(0.1, seg.end - seg.start);
              const step = dur / arr.length;
              return {
                id: `${seg.id}-w-${idx}`,
                text: w,
                start: seg.start + idx * step,
                end: seg.start + (idx + 1) * step,
              };
            });

    for (let i = 0; i < words.length; i += limit) {
      const slice = words.slice(i, i + limit);
      if (slice.length === 0) continue;
      const chunkStart = slice[0].start;
      const chunkEnd = slice[slice.length - 1].end;
      if (currentTime >= chunkStart - 0.04 && currentTime <= chunkEnd + 0.08) {
        return { start: chunkStart, end: chunkEnd, words: slice };
      }
    }
  }
  return null;
}

export function isRtlText(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').padEnd(6, '0');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
