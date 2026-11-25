import { interpolate, spring } from 'remotion';
import { BEATS } from '../data/beats';
import { getBarIndex, getBeatPulse } from './BeatEngine';

export interface CameraState {
  scale: number;
  x: number;
  y: number;
  rotateDeg: number;
  blurPx: number;
  rgbSplitPx: number;
  brightness: number;
  contrast: number;
  pulse: number;
}

export const computeCameraState = (frame: number, fps: number): CameraState => {
  const time = frame / fps;
  const pulse = getBeatPulse(frame, BEATS, 9);
  const bar = getBarIndex(frame, BEATS);

  // Opening zoom-slam (0.00 - 0.38s)
  const openT = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 170, mass: 0.7 },
  });
  const openScaleOffset = time < 0.5 ? interpolate(openT, [0, 1], [0.42, 0]) : 0;
  const openBlur = time < 0.35 ? interpolate(time, [0, 0.32], [11, 0], { extrapolateRight: 'clamp' }) : 0;

  // Section-driven framing variety so static shot feels like multi-angle AE edits
  let baseScale = 1.06;
  let baseX = 0;
  let baseY = 0;
  let baseRot = 0;

  if (time < 5.3) {
    // Verse 1A: medium tight portrait with slow push
    baseScale = interpolate(time, [0, 5.3], [1.06, 1.12], { extrapolateClamp: true } as never);
    baseX = interpolate(time, [0, 5.3], [-12, 10]);
  } else if (time < 10.32) {
    // Verse 1B: tighter intimate close-up, slight drift left
    baseScale = interpolate(time, [5.3, 10.32], [1.18, 1.14]);
    baseX = interpolate(time, [5.3, 10.32], [18, -14]);
    baseY = -20;
    baseRot = interpolate(time, [5.3, 10.32], [0.9, -0.6]);
  } else if (time < 19.95) {
    // Pre-Chorus: breathing pull-back for massive behind-subject depth type
    baseScale = interpolate(time, [10.32, 19.95], [1.08, 1.02]);
    baseX = Math.sin(time * 0.55) * 14;
    baseY = 18;
    baseRot = Math.cos(time * 0.45) * 0.7;
  } else if (time < 37.36) {
    // Chorus: alternate framing per 4-beat bar (close-up vs medium + Dutch tilt)
    const mod = bar % 4;
    if (mod === 0) {
      baseScale = 1.15;
      baseX = -16;
      baseY = -14;
      baseRot = -1.2;
    } else if (mod === 1) {
      baseScale = 1.07;
      baseX = 20;
      baseY = 10;
      baseRot = 1.1;
    } else if (mod === 2) {
      baseScale = 1.22;
      baseX = -8;
      baseY = -28;
      baseRot = 0.6;
    } else {
      baseScale = 1.05;
      baseX = 12;
      baseY = 16;
      baseRot = -0.9;
    }
  } else if (time >= 39.98) {
    // Post-chorus: energetic zoom push per beat
    baseScale = 1.1 + (bar % 2 === 0 ? 0.08 : 0.0);
    baseRot = (bar % 2 === 0 ? 1 : -1) * 1.4;
  }

  // Organic handheld float
  const floatX = Math.sin(time * 1.35) * 7 + Math.cos(time * 0.7) * 4;
  const floatY = Math.cos(time * 1.1) * 6 + Math.sin(time * 0.6) * 3;
  const floatRot = Math.sin(time * 0.85) * 0.45;

  // On-beat punch + damped micro-shake recoil
  const isEnergetic = time >= 19.95 || time < 3.4;
  const beatPunchScale = pulse * (isEnergetic ? 0.042 : 0.015);
  const shakeX = isEnergetic ? Math.sin(frame * 2.4) * pulse * 9 : 0;
  const shakeY = isEnergetic ? Math.cos(frame * 3.1) * pulse * 6 : 0;

  // Whip/zoom-blur pulse right on Chorus drop & strong hits
  const chorusDropBlur =
    time >= 19.95 && time <= 20.22
      ? interpolate(time, [19.95, 20.22], [10, 0], { extrapolateRight: 'clamp' })
      : 0;
  const rackBlur =
    time >= 35.02 && time <= 37.36
      ? interpolate(time, [35.02, 36.1, 37.36], [0, 5.5, 7], { extrapolateClamp: true } as never)
      : 0;
  const beatBlur = isEnergetic && pulse > 0.62 ? (pulse - 0.62) * 8 : 0;

  // RGB chromatic split spikes on heavy drops & post-chorus
  let rgbSplitPx = 0;
  if (time < 0.35) rgbSplitPx = (1 - time / 0.35) * 7;
  else if (time >= 19.95 && time <= 20.35) rgbSplitPx = 8 * (1 - (time - 19.95) / 0.4);
  else if (time >= 39.98 && time < 46.85 && pulse > 0.48) rgbSplitPx = (pulse - 0.48) * 14;
  else if (isEnergetic && pulse > 0.72) rgbSplitPx = (pulse - 0.72) * 11;

  // Exposure dynamics
  let brightness = 1.0;
  if (time < 0.25) brightness = interpolate(time, [0, 0.25], [0.25, 1.0]);
  else if (time >= 46.85) brightness = interpolate(time, [46.85, 48.0], [0.95, 0], { extrapolateRight: 'clamp' });
  else if (time >= 39.98) brightness = 0.86 + pulse * 0.22;

  return {
    scale: baseScale + openScaleOffset + beatPunchScale,
    x: baseX + floatX + shakeX,
    y: baseY + floatY + shakeY,
    rotateDeg: baseRot + floatRot,
    blurPx: openBlur + chorusDropBlur + rackBlur + beatBlur,
    rgbSplitPx,
    brightness,
    contrast: time >= 19.95 ? 1.08 + pulse * 0.06 : 1.04,
    pulse,
  };
};
