import { BeatMarker } from '../data/beats';

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export const getBeatPulse = (
  frame: number,
  beats: BeatMarker[],
  decayFrames = 10,
): number => {
  let maxPulse = 0;
  for (let i = 0; i < beats.length; i++) {
    const diff = frame - beats[i].frame;
    if (diff >= 0 && diff <= decayFrames * 2) {
      const decay = Math.exp(-diff / (decayFrames * 0.45));
      const weighted = decay * (0.45 + 0.55 * beats[i].strength);
      if (weighted > maxPulse) {
        maxPulse = weighted;
      }
    }
  }
  return clamp01(maxPulse);
};

export const getBarIndex = (frame: number, beats: BeatMarker[]): number => {
  let passed = 0;
  for (let i = 0; i < beats.length; i++) {
    if (beats[i].frame <= frame) {
      passed++;
    } else {
      break;
    }
  }
  return Math.floor(passed / 4);
};

export const formatTimecode = (seconds: number): string => {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
};
