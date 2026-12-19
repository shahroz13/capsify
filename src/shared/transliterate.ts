import { CaptionSegment } from './types';

const DEVANAGARI_REGEX = /[\u0900-\u097F]/;
const ARABIC_URDU_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

const DEVA_VOWELS: Record<string, string> = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo',
  'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'अं': 'an', 'अः': 'ah',
};

const DEVA_MATRAS: Record<string, string> = {
  'ा': 'a', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'n', 'ँ': 'n', 'ः': 'h', '्': '',
};

const DEVA_CONSONANTS: Record<string, string> = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh',
  'ष': 'sh', 'स': 's', 'ह': 'h', 'क़': 'q', 'ख़': 'kh',
  'ग़': 'gh', 'ज़': 'z', 'ड़': 'r', 'ढ़': 'rh', 'फ़': 'f',
  'य़': 'y', 'ॐ': 'om',
};

const URDU_MAP: Record<string, string> = {
  'ا': 'a', 'آ': 'aa', 'أ': 'a', 'إ': 'i', 'ب': 'b', 'پ': 'p',
  'ت': 't', 'ٹ': 't', 'ث': 's', 'ج': 'j', 'چ': 'ch', 'ح': 'h',
  'خ': 'kh', 'د': 'd', 'ڈ': 'd', 'ذ': 'z', 'ر': 'r', 'ڑ': 'r',
  'ز': 'z', 'ژ': 'zh', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'z',
  'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q',
  'ک': 'k', 'ك': 'k', 'گ': 'g', 'ل': 'l', 'م': 'm', 'ن': 'n',
  'ں': 'n', 'و': 'o', 'ؤ': 'o', 'ہ': 'h', 'ھ': 'h', 'ۃ': 't',
  'ة': 't', 'ء': '', 'ی': 'i', 'ي': 'i', 'ئ': 'y', 'ے': 'e',
  'َ': 'a', 'ِ': 'i', 'ُ': 'u', 'ً': 'an', 'ٍ': 'in', 'ٌ': 'un',
  'ّ': '', 'ْ': '', '،': ',', '۔': '.', '؟': '?',
};

export function hasIndicOrArabicScript(text: string): boolean {
  return DEVANAGARI_REGEX.test(text) || ARABIC_URDU_REGEX.test(text);
}

export function transliterateDevanagari(text: string): string {
  let out = '';
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];
    if (DEVA_VOWELS[ch]) {
      out += DEVA_VOWELS[ch];
    } else if (DEVA_CONSONANTS[ch]) {
      out += DEVA_CONSONANTS[ch];
      if (next && DEVA_MATRAS[next] !== undefined) {
        out += DEVA_MATRAS[next];
        i++;
      } else if (next && (DEVA_CONSONANTS[next] || DEVA_VOWELS[next])) {
        out += 'a';
      }
    } else if (DEVA_MATRAS[ch] !== undefined) {
      out += DEVA_MATRAS[ch];
    } else {
      out += ch;
    }
  }
  return out;
}

export function transliterateUrduArabic(text: string): string {
  let out = '';
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (URDU_MAP[ch] !== undefined) {
      out += URDU_MAP[ch];
    } else {
      out += ch;
    }
  }
  return out;
}

export function transliterateToRoman(text: string): string {
  if (!hasIndicOrArabicScript(text)) return text;
  let result = text;
  if (DEVANAGARI_REGEX.test(result)) {
    result = transliterateDevanagari(result);
  }
  if (ARABIC_URDU_REGEX.test(result)) {
    result = transliterateUrduArabic(result);
  }
  return result.replace(/\s+/g, ' ').trim();
}

export function transliterateSegmentsToRoman(segments: CaptionSegment[]): CaptionSegment[] {
  return segments.map((seg) => {
    const romanWords = seg.words.map((w) => ({
      ...w,
      text: transliterateToRoman(w.text),
    }));
    return {
      ...seg,
      text: romanWords.map((w) => w.text).join(' ') || transliterateToRoman(seg.text),
      words: romanWords,
    };
  });
}
