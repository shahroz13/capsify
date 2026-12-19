import { CaptionAnimationId } from './types';

export interface CaptionAnimationOption {
  id: CaptionAnimationId;
  name: string;
  description: string;
}

export const CAPTION_ANIMATIONS: CaptionAnimationOption[] = [
  { id: 'none', name: 'None', description: 'Static text with no motion' },
  { id: 'pop-in', name: 'Pop-In', description: 'Snappy scale overshoot on active word' },
  { id: 'bounce', name: 'Bounce', description: 'Playful vertical hop' },
  { id: 'zoom-in', name: 'Zoom In', description: 'Smooth grow from 70% to 100%' },
  { id: 'zoom-out', name: 'Zoom Out', description: 'Punchy shrink from 130% to 100%' },
  { id: 'slide-up', name: 'Slide Up', description: 'Rises smoothly from below' },
  { id: 'slide-down', name: 'Slide Down', description: 'Drops in from above' },
  { id: 'slide-left', name: 'Slide Left', description: 'Glides in from the right' },
  { id: 'slide-right', name: 'Slide Right', description: 'Glides in from the left' },
  { id: 'fade', name: 'Fade', description: 'Clean soft opacity fade' },
  { id: 'blur-in', name: 'Blur Reveal', description: 'Sharpens from soft blur into focus' },
  { id: 'glow-pulse', name: 'Glow Pulse', description: 'Radiant pulse on active word' },
  { id: 'shake', name: 'Impact Shake', description: 'High-energy micro-shake' },
  { id: 'tilt-pop', name: 'Tilt Pop', description: 'Playful rotation tilt with pop' },
  { id: 'flip-in', name: 'Flip In', description: 'Vertical flip reveal' },
  { id: 'elastic', name: 'Elastic', description: 'Stretchy rubberband overshoot' },
  { id: 'typewriter', name: 'Typewriter', description: 'Words appear sequentially' },
  { id: 'karaoke-fill', name: 'Karaoke Sweep', description: 'Smooth color sweep across words' },
  { id: 'letter-expand', name: 'Letter Expand', description: 'Tracking expands into place' },
  { id: 'drop-slam', name: 'Drop Slam', description: 'Heavy slam from 150% scale' },
];
