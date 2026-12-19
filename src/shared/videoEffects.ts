import { VideoEffectId } from './types';

export interface VideoEffectOption {
  id: VideoEffectId;
  name: string;
  cssFilter: string;
  ffmpegFilter: string;
}

export const VIDEO_EFFECTS: VideoEffectOption[] = [
  { id: 'none', name: 'None (Original)', cssFilter: 'none', ffmpegFilter: '' },
  {
    id: 'cinematic',
    name: 'Cinematic Contrast',
    cssFilter: 'contrast(1.14) saturate(1.12) brightness(0.96)',
    ffmpegFilter: 'eq=contrast=1.14:saturation=1.12:brightness=-0.03',
  },
  {
    id: 'warm',
    name: 'Warm Golden',
    cssFilter: 'sepia(0.18) saturate(1.22) brightness(1.03)',
    ffmpegFilter: 'eq=saturation=1.2:brightness=0.02,colorbalance=rs=0.06:gs=0.02:bs=-0.06',
  },
  {
    id: 'cool',
    name: 'Cool Crisp',
    cssFilter: 'saturate(1.08) contrast(1.06) hue-rotate(-8deg)',
    ffmpegFilter: 'eq=contrast=1.06:saturation=1.08,colorbalance=rs=-0.05:bs=0.07',
  },
  {
    id: 'bw',
    name: 'B&W Noir',
    cssFilter: 'grayscale(1) contrast(1.2)',
    ffmpegFilter: 'hue=s=0,eq=contrast=1.2',
  },
  {
    id: 'vivid',
    name: 'Vivid Pop',
    cssFilter: 'saturate(1.38) contrast(1.1)',
    ffmpegFilter: 'eq=saturation=1.38:contrast=1.1',
  },
  {
    id: 'vintage',
    name: 'Vintage Film',
    cssFilter: 'sepia(0.32) contrast(0.95) brightness(0.98)',
    ffmpegFilter: 'eq=contrast=0.95:saturation=0.75,colorbalance=rs=0.08:gs=0.03:bs=-0.08',
  },
  {
    id: 'dark-mood',
    name: 'Dark Moody',
    cssFilter: 'brightness(0.86) contrast(1.22) saturate(0.9)',
    ffmpegFilter: 'eq=brightness=-0.08:contrast=1.22:saturation=0.9',
  },
  {
    id: 'high-contrast',
    name: 'High Contrast',
    cssFilter: 'contrast(1.32) saturate(1.05)',
    ffmpegFilter: 'eq=contrast=1.32:saturation=1.05',
  },
  {
    id: 'soft-glow',
    name: 'Soft Bright',
    cssFilter: 'brightness(1.08) contrast(0.95) saturate(1.08)',
    ffmpegFilter: 'eq=brightness=0.06:contrast=0.95:saturation=1.08',
  },
];

export function getVideoEffect(id?: VideoEffectId): VideoEffectOption {
  return VIDEO_EFFECTS.find((e) => e.id === id) || VIDEO_EFFECTS[0];
}
