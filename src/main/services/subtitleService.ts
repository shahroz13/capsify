import { CaptionAnimationId, CaptionSegment, CaptionStyle, WordTimestamp } from '../../shared/types';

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

export function applyWordDecorations(text: string, style: CaptionStyle): string {
  let out = text.trim();
  if (style.uppercase) {
    out = out.toUpperCase();
  }
  if (style.emoji) {
    const clean = out.toLowerCase().replace(/[^a-z]/g, '');
    const emoji = EMOJI_MAP[clean];
    if (emoji && !out.includes(emoji)) {
      out = `${out} ${emoji}`;
    }
  }
  return out;
}

export interface DisplayChunk {
  start: number;
  end: number;
  words: WordTimestamp[];
}

export function chunkSegmentsByMaxWords(
  segments: CaptionSegment[],
  maxWordsPerLine: number
): DisplayChunk[] {
  const limit = Math.max(1, Math.min(5, maxWordsPerLine));
  const chunks: DisplayChunk[] = [];

  for (const seg of segments) {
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
      chunks.push({
        start: slice[0].start,
        end: slice[slice.length - 1].end,
        words: slice,
      });
    }
  }

  return chunks;
}

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0');
}

function pad3(n: number): string {
  return String(Math.floor(n)).padStart(3, '0');
}

function formatSrtTime(seconds: number): string {
  const s = Math.max(0, seconds);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = Math.floor(s % 60);
  const ms = Math.round((s - Math.floor(s)) * 1000) % 1000;
  return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)},${pad3(ms)}`;
}

function formatVttTime(seconds: number): string {
  const s = Math.max(0, seconds);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = Math.floor(s % 60);
  const ms = Math.round((s - Math.floor(s)) * 1000) % 1000;
  return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}.${pad3(ms)}`;
}

function formatAssTime(seconds: number): string {
  const s = Math.max(0, seconds);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = Math.floor(s % 60);
  const cs = Math.min(99, Math.round((s - Math.floor(s)) * 100));
  return `${hrs}:${pad2(mins)}:${pad2(secs)}.${pad2(cs)}`;
}

/**
 * Convert #RRGGBB + opacity (0..1) into ASS &HAABBGGRR& color.
 * Note: in ASS alpha, 00 is opaque and FF is transparent.
 */
function hexToAssColor(hex: string, opacity = 1): string {
  const clean = hex.replace('#', '').padEnd(6, '0');
  const r = clean.slice(0, 2).toUpperCase();
  const g = clean.slice(2, 4).toUpperCase();
  const b = clean.slice(4, 6).toUpperCase();
  const alphaByte = Math.max(0, Math.min(255, Math.round((1 - opacity) * 255)))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
  return `&H${alphaByte}${b}${g}${r}`;
}

function escapeAssText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}');
}

const RTL_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const ARABIC_CAPABLE_FONTS = new Set(['Noto Sans Arabic', 'Cairo']);

function resolveAssFontFamily(segments: CaptionSegment[], preferred: string): string {
  const hasRtl = segments.some((s) => RTL_REGEX.test(s.text));
  if (hasRtl && !ARABIC_CAPABLE_FONTS.has(preferred)) {
    return 'Noto Sans Arabic';
  }
  return preferred;
}

function wrapRtlIfNeeded(assLine: string, rawText: string): string {
  return RTL_REGEX.test(rawText) ? `\u202B${assLine}\u202C` : assLine;
}

function resolveEffectiveAnimation(style: CaptionStyle): CaptionAnimationId {
  if (style.animation) return style.animation;
  if (style.presetId === 'pop-in') return 'pop-in';
  if (style.presetId === 'typewriter') return 'typewriter';
  if (style.presetId === 'karaoke') return 'karaoke-fill';
  return 'none';
}

function getAssWordAnimTags(anim: CaptionAnimationId): string {
  switch (anim) {
    case 'pop-in':
      return '\\fscx114\\fscy114\\t(0,110,\\fscx100\\fscy100)';
    case 'bounce':
      return '\\fscx108\\fscy112\\t(0,90,\\fscx100\\fscy96)\\t(90,180,\\fscx100\\fscy100)';
    case 'zoom-in':
      return '\\fscx75\\fscy75\\t(0,140,\\fscx100\\fscy100)';
    case 'zoom-out':
      return '\\fscx130\\fscy130\\t(0,140,\\fscx100\\fscy100)';
    case 'slide-up':
    case 'slide-down':
    case 'slide-left':
    case 'slide-right':
      return '\\alpha&HAA&\\t(0,120,\\alpha&H00&)\\fscx106\\fscy106\\t(0,120,\\fscx100\\fscy100)';
    case 'fade':
      return '\\alpha&HCC&\\t(0,160,\\alpha&H00&)';
    case 'blur-in':
      return '\\blur8\\t(0,160,\\blur0)';
    case 'glow-pulse':
      return '\\blur5\\fscx106\\fscy106\\t(0,160,\\blur1\\fscx100\\fscy100)';
    case 'shake':
      return '\\frz-4\\t(0,60,\\frz4)\\t(60,120,\\frz-2)\\t(120,180,\\frz0)';
    case 'tilt-pop':
      return '\\frz-6\\fscx112\\fscy112\\t(0,150,\\frz0\\fscx100\\fscy100)';
    case 'flip-in':
      return '\\fscy20\\t(0,150,\\fscy100)';
    case 'elastic':
      return '\\fscx70\\fscy125\\t(0,100,\\fscx115\\fscy90)\\t(100,200,\\fscx100\\fscy100)';
    case 'letter-expand':
      return '\\fsp-4\\t(0,150,\\fsp1)';
    case 'drop-slam':
      return '\\fscx150\\fscy150\\t(0,120,\\fscx100\\fscy100)';
    default:
      return '';
  }
}

export function generateSrt(segments: CaptionSegment[], style: CaptionStyle): string {
  const chunks = chunkSegmentsByMaxWords(segments, style.maxWordsPerLine);
  return chunks
    .map((chunk, index) => {
      const line = chunk.words.map((w) => applyWordDecorations(w.text, style)).join(' ');
      return `${index + 1}\n${formatSrtTime(chunk.start)} --> ${formatSrtTime(chunk.end)}\n${line}\n`;
    })
    .join('\n');
}

export function generateVtt(segments: CaptionSegment[], style: CaptionStyle): string {
  const chunks = chunkSegmentsByMaxWords(segments, style.maxWordsPerLine);
  const body = chunks
    .map((chunk) => {
      const line = chunk.words.map((w) => applyWordDecorations(w.text, style)).join(' ');
      return `${formatVttTime(chunk.start)} --> ${formatVttTime(chunk.end)}\n${line}\n`;
    })
    .join('\n');
  return `WEBVTT\n\n${body}`;
}

export function generateAss(
  segments: CaptionSegment[],
  style: CaptionStyle,
  playResX: number,
  playResY: number,
  addFreeWatermark: boolean
): string {
  const scaleFactor = playResY / 1080;
  const scaledFontSize = Math.max(24, Math.round(style.fontSize * scaleFactor));
  const scaledOutline = Math.max(0, Math.round(style.outlineWidth * scaleFactor));
  const scaledShadow = Math.max(0, Math.round((style.shadowBlur / 3) * scaleFactor));
  const marginV =
    style.position === 'top'
      ? Math.round(playResY * 0.1)
      : style.position === 'middle' || style.position === 'custom'
        ? 0
        : Math.round(playResY * 0.12);
  const alignment =
    style.position === 'top' ? 8 : style.position === 'middle' || style.position === 'custom' ? 5 : 2;
  const posTag =
    style.position === 'custom'
      ? `\\pos(${Math.round(((style.customX ?? 50) / 100) * playResX)},${Math.round(
          ((style.customY ?? 85) / 100) * playResY
        )})`
      : '';
  const assFont = resolveAssFontFamily(segments, style.fontFamily);
  const borderStyle = style.backgroundBox ? 3 : 1;

  const primaryAss = hexToAssColor(style.color, 1);
  const activeAss = hexToAssColor(style.activeWordColor, 1);
  const outlineAss = style.backgroundBox
    ? hexToAssColor(style.backgroundColor, style.backgroundOpacity)
    : hexToAssColor(style.outlineColor, 1);
  const backAss = style.backgroundBox
    ? hexToAssColor(style.backgroundColor, style.backgroundOpacity)
    : hexToAssColor(style.shadowColor, 0.85);

  const boldFlag = -1;
  const blurTag = style.shadowBlur > 0 ? `\\blur${Math.max(1, Math.round(style.shadowBlur / 4))}` : '';

  const header = `[Script Info]
Title: Capsify Export
ScriptType: v4.00+
PlayResX: ${playResX}
PlayResY: ${playResY}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${assFont},${scaledFontSize},${primaryAss},${activeAss},${outlineAss},${backAss},${boldFlag},0,0,0,100,100,0,0,${borderStyle},${scaledOutline},${scaledShadow},${alignment},40,40,${marginV},1
Style: Watermark,Inter,${Math.max(18, Math.round(24 * scaleFactor))},&H40FFFFFF,&H40FFFFFF,&H80000000,&H80000000,-1,0,0,0,100,100,0,0,1,2,1,3,24,24,24,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const chunks = chunkSegmentsByMaxWords(segments, style.maxWordsPerLine);
  const events: string[] = [];

  for (const chunk of chunks) {
    if (chunk.words.length === 0) continue;

    const chunkRawText = chunk.words.map((w) => w.text).join(' ');
    const baseTags = `${posTag}${blurTag}`;
    const effectiveAnim = resolveEffectiveAnimation(style);
    const wordAnimTags = getAssWordAnimTags(effectiveAnim);

    if (effectiveAnim === 'karaoke-fill') {
      const karaokeText = chunk.words
        .map((w) => {
          const durCs = Math.max(5, Math.round((w.end - w.start) * 100));
          const wordText = escapeAssText(applyWordDecorations(w.text, style));
          return `{\\kf${durCs}}${wordText}`;
        })
        .join(' ');
      events.push(
        `Dialogue: 0,${formatAssTime(chunk.start)},${formatAssTime(chunk.end)},Default,,0,0,0,,${
          baseTags ? `{${baseTags}}` : ''
        }${wrapRtlIfNeeded(karaokeText, chunkRawText)}`
      );
      continue;
    }

    if (effectiveAnim === 'typewriter') {
      for (let i = 0; i < chunk.words.length; i++) {
        const wStart = chunk.words[i].start;
        const wEnd = i === chunk.words.length - 1 ? chunk.end : chunk.words[i + 1].start;
        if (wEnd <= wStart) continue;
        const visibleWords = chunk.words
          .slice(0, i + 1)
          .map((w, idx) => {
            const wordText = escapeAssText(applyWordDecorations(w.text, style));
            if (idx === i) {
              return `{\\c${activeAss}}${wordText}{\\c${primaryAss}}`;
            }
            return wordText;
          })
          .join(' ');
        events.push(
          `Dialogue: 0,${formatAssTime(wStart)},${formatAssTime(wEnd)},Default,,0,0,0,,${
            baseTags ? `{${baseTags}}` : ''
          }${wrapRtlIfNeeded(visibleWords, chunkRawText)}`
        );
      }
      continue;
    }

    // Word-by-word active highlight + selected animation tags
    for (let i = 0; i < chunk.words.length; i++) {
      const activeWord = chunk.words[i];
      const wStart = activeWord.start;
      const wEnd = i === chunk.words.length - 1 ? chunk.end : Math.max(activeWord.end, chunk.words[i + 1].start);
      if (wEnd <= wStart) continue;

      const line = chunk.words
        .map((w, idx) => {
          const wordText = escapeAssText(applyWordDecorations(w.text, style));
          if (idx === i) {
            return `{\\c${activeAss}${wordAnimTags}}${wordText}{\\c${primaryAss}}`;
          }
          return wordText;
        })
        .join(' ');

      events.push(
        `Dialogue: 0,${formatAssTime(wStart)},${formatAssTime(wEnd)},Default,,0,0,0,,${
          baseTags ? `{${baseTags}}` : ''
        }${wrapRtlIfNeeded(line, chunkRawText)}`
      );
    }
  }

  if (addFreeWatermark) {
    const lastEnd = chunks.length > 0 ? Math.max(...chunks.map((c) => c.end)) + 2 : 60;
    events.push(
      `Dialogue: 1,${formatAssTime(0)},${formatAssTime(lastEnd)},Watermark,,0,0,0,,Made with Capsify`
    );
  }

  return `${header}${events.join('\n')}\n`;
}
