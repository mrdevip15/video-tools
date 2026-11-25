import { Easing, interpolate } from 'remotion';
import { BEATS } from '../data/beats';
import { fr, RGB_HITS, T, WHIP_CUTS, ZOOM_SLAMS } from '../data/timeline';

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const lerp = (a: number, b: number, p: number) => a + (b - a) * Math.min(1, Math.max(0, p));

const easeOut = Easing.bezier(0.2, 0.8, 0.2, 1);
const easeInOut = Easing.bezier(0.33, 0, 0.2, 1);
const BAR = (4 * 60) / 97.51;

/** Decaying pulse (0..1) from the most recent beat. */
export const beatPulse = (t: number, decay = 9) => {
  let last = -Infinity;
  for (const b of BEATS) {
    if (b <= t) last = b;
    else break;
  }
  return last === -Infinity ? 0 : Math.exp(-(t - last) * decay);
};

/** Whip-pan state for a global frame: outgoing shot accelerates left, incoming decelerates from the right. */
export const whipState = (globalFrame: number) => {
  for (const c of WHIP_CUTS) {
    const d = globalFrame - fr(c);
    if (d >= -5 && d < 0) {
      const p = (d + 5) / 5;
      return { x: -260 * p * p, blur: 70 * p };
    }
    if (d >= 0 && d < 7) {
      const p = 1 - d / 7;
      return { x: 260 * p * p, blur: 70 * p };
    }
  }
  return { x: 0, blur: 0 };
};

/** RGB split amount (px) on the heavy hits only. */
export const rgbAt = (t: number) => {
  let v = 0;
  for (const s of RGB_HITS) if (t >= s && t - s < 0.6) v = Math.max(v, 18 * Math.exp(-(t - s) * 7));
  return v;
};

/** 2-frame negative flash on the chorus hit. */
export const invertAt = (globalFrame: number) => {
  const d = globalFrame - fr(T.reveal);
  return d >= 0 && d < 2;
};

export type Cam = { scale: number; x?: number; y?: number };

/** Unified virtual camera rig (handheld float, zoom-slams, Dutch tilt per bar, beat punch). */
export const rig = (t: number) => {
  let x = 7 * Math.sin(t * 1.27) + 3 * Math.sin(t * 2.9 + 0.7);
  let y = 6 * Math.sin(t * 1.05 + 1.3) + 2.5 * Math.sin(t * 3.3);
  let rot = 0.3 * Math.sin(t * 0.83);
  let scale = 1;
  for (const s of ZOOM_SLAMS) if (t >= s) scale *= 1 + 0.13 * Math.exp(-(t - s) * 6.5);
  if (t >= T.reveal && t < T.cutaway) {
    const k = (t - T.reveal) / BAR;
    const bar = Math.floor(k);
    const target = bar % 2 === 0 ? 1.3 : -1.3;
    const prev = bar === 0 ? 0 : -target;
    rot += lerp(prev, target, easeOut(Math.min(1, ((k - bar) * BAR) / 0.35)));
  }
  const punch = (t >= T.reveal && t < T.cutaway) || (t >= T.back && t < T.collage) || (t >= T.cta && t < T.end);
  if (punch) {
    const p = beatPulse(t);
    scale *= 1 + 0.016 * p;
    x += p * 6 * Math.sin(t * 97);
    y += p * 3 * Math.cos(t * 83);
  }
  return { x, y, rot, scale };
};

/** Footage A: hooks (0-5.51), then a slow push through the floating-chat chorus (5.51-22.78). */
export const camA = (t: number): Cam => {
  if (t < 1.74) return { scale: lerp(1.03, 1.07, t / 1.74) };
  if (t < 3.6) {
    const k = t - 1.74;
    const shake = Math.exp(-k * 9) * Math.sin(k * 62) * 16;
    return { scale: 1.2 + 0.025 * (k / 1.86), x: shake, y: shake * 0.4 };
  }
  if (t < T.reveal) return { scale: lerp(1.0, 1.04, (t - 3.6) / 1.91) };
  return { scale: lerp(1.02, 1.1, easeInOut((t - T.reveal) / (T.cutaway - T.reveal))) };
};

/** Footage B: back from the cutaway with "ENOUGH" behind her. */
export const camB = (t: number): Cam => ({ scale: lerp(1.1, 1.15, (t - T.back) / (T.collage - T.back)) });

/** Footage C: CTA slow push. */
export const camC = (t: number): Cam => ({ scale: lerp(1.02, 1.08, easeInOut((t - T.cta) / (T.end - T.cta))) });

export { interpolate };
