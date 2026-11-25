import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { fr, T, WHIP_CUTS } from '../data/timeline';
import { clamp } from '../lib/motion';

/** Global overlays: light streaks on whip cuts, white flashes on the heavy hits and into the end card. */
export const TransitionFX: React.FC = () => {
  const frame = useCurrentFrame();
  const streaks = WHIP_CUTS.map((c) => {
    const d = frame - fr(c);
    if (d < -6 || d > 7) return null;
    const p = (d + 6) / 13;
    const o = 1 - Math.abs(d) / 7;
    return (
      <div
        key={c}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.6 * o,
          mixBlendMode: 'screen',
          background:
            'linear-gradient(100deg, rgba(0,0,0,0) 20%, rgba(90,160,255,0.75) 42%, rgba(255,255,255,0.9) 50%, rgba(190,230,255,0.75) 58%, rgba(0,0,0,0) 80%)',
          transform: `translateX(${interpolate(p, [0, 1], [900, -900])}px)`,
          filter: 'blur(18px)',
        }}
      />
    );
  });

  // Reveal: 2-frame negative (in WhipFrame), then a white pop. Back from the cutaway: white pop.
  const flashAt = (s: number, peak: number) => {
    const d = frame - fr(s);
    return d >= 0 && d < 5 ? peak * Math.exp(-d / 1.4) : 0;
  };
  const flash = Math.max(flashAt(T.reveal + 2 / 30, 0.85), flashAt(T.back, 0.7), flashAt(T.hook2, 0.25));

  // Into the end card: off-white pop over the last CTA frames, then the black card.
  const endFlash = Math.max(flashAt(T.end - 2 / 30, 1), 0);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {streaks}
      {flash > 0.01 && <AbsoluteFill style={{ backgroundColor: '#ffffff', opacity: flash }} />}
      {endFlash > 0.01 && <AbsoluteFill style={{ backgroundColor: '#F4F1EA', opacity: endFlash }} />}
    </AbsoluteFill>
  );
};
