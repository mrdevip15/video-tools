import { Easing } from 'remotion';
import { BEATS } from '../data/beats';
import { BAR, fr, RGB_HITS, T, TILT_RANGE, ZOOM_SLAMS } from '../data/timeline';

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const lerp = (a: number, b: number, p: number) => a + (b - a) * Math.min(1, Math.max(0, p));
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.33, 0, 0.2, 1);

/** Decaying pulse (0..1) from the most recent beat. */
export const beatPulse = (t: number, decay = 9) => {
  let last = -Infinity;
  for (const b of BEATS) {
    if (b <= t) last = b;
    else break;
  }
  return last === -Infinity ? 0 : Math.exp(-(t - last) * decay);
};

/** RGB split amount (px) on the heavy hits only. */
export const rgbAt = (t: number) => {
  let v = 0;
  for (const s of RGB_HITS) if (t >= s && t - s < 0.6) v = Math.max(v, 20 * Math.exp(-(t - s) * 7));
  return v;
};

/** Anime-style impact frames on the red-eyes payoff: alternating inverted frames after the white hit. */
export const invertAt = (frame: number) => {
  const d = frame - fr(T.redEyes);
  return d === 1 || d === 3;
};

/** Decaying camera shake after the big hits. */
const SHAKES = [0, T.teaserEnd, T.redEyes, T.fashion, T.back];
const shake = (t: number) => {
  let x = 0;
  let y = 0;
  for (const s of SHAKES) {
    const k = t - s;
    if (k >= 0 && k < 0.7) {
      const a = Math.exp(-k * 8) * (s === T.redEyes ? 30 : 18);
      x += a * Math.sin(k * 71);
      y += a * 0.6 * Math.cos(k * 53);
    }
  }
  return { x, y };
};

/** Unified virtual camera: handheld float, zoom-slams, teaser push, Dutch tilt per bar, beat punch, shake. */
export const rig = (t: number) => {
  let x = 7 * Math.sin(t * 1.27) + 3 * Math.sin(t * 2.9 + 0.7);
  let y = 6 * Math.sin(t * 1.05 + 1.3) + 2.5 * Math.sin(t * 3.3);
  let rot = 0.25 * Math.sin(t * 0.83);
  let scale = 1.03;
  if (t < T.teaserEnd) scale = lerp(1.04, 1.16, easeInOut(t / T.teaserEnd));
  for (const s of ZOOM_SLAMS) if (t >= s) scale *= 1 + 0.12 * Math.exp(-(t - s) * 6.5);
  if (t >= TILT_RANGE[0] && t < TILT_RANGE[1]) {
    const k = (t - TILT_RANGE[0]) / BAR;
    const bar = Math.floor(k);
    const target = bar % 2 === 0 ? 1.4 : -1.4;
    const prev = bar === 0 ? 0 : -target;
    rot += lerp(prev, target, easeOut(Math.min(1, ((k - bar) * BAR) / 0.3)));
  }
  if (t >= T.teaserEnd) {
    const p = beatPulse(t);
    scale *= 1 + 0.018 * p;
    x += p * 5 * Math.sin(t * 97);
    y += p * 3 * Math.cos(t * 83);
  }
  const s = shake(t);
  return { x: x + s.x, y: y + s.y, rot, scale };
};
