import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { fr, SINGER, T, WHIPS } from '../data/timeline';
import events from '../data/reframe-events.json';

/** Global overlays: coloured light streaks on focus whips, white hits on the big moments, flash into the end card. */
export const TransitionFX: React.FC = () => {
  const frame = useCurrentFrame();
  const streaks = WHIPS.map((c, i) => {
    const d = frame - fr(c);
    if (d < -5 || d > 7) return null;
    const p = (d + 5) / 12;
    const o = 1 - Math.abs(d) / 7;
    const to = events.whips[i].to as 'I' | 'R' | 'mid';
    const rgb = to === 'mid' ? '200,190,255' : SINGER[to].rgb;
    const dir = to === 'R' ? -1 : 1;
    return (
      <div
        key={c}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.6 * o,
          mixBlendMode: 'screen',
          background: `linear-gradient(100deg, rgba(0,0,0,0) 20%, rgba(${rgb},0.75) 42%, rgba(255,255,255,0.9) 50%, rgba(${rgb},0.75) 58%, rgba(0,0,0,0) 80%)`,
          transform: `translateX(${interpolate(p, [0, 1], [900 * dir, -900 * dir])}px)`,
          filter: 'blur(18px)',
        }}
      />
    );
  });

  const flashAt = (s: number, peak: number, decay = 1.4) => {
    const d = frame - fr(s);
    return d >= 0 && d < 6 ? peak * Math.exp(-d / decay) : 0;
  };
  const flash = Math.max(
    flashAt(T.teaserEnd, 0.95),
    flashAt(T.vsEnd, 0.5),
    flashAt(T.dance, 0.6),
    flashAt(T.danceEnd, 0.45),
    flashAt(T.hujan, 0.35, 2.5),
    flashAt(T.redEyes, 1, 0.6),
    flashAt(T.fashion, 0.55),
    flashAt(T.back, 0.75),
    flashAt(T.cta, 0.35),
  );
  const endFlash = flashAt(T.end - 2 / 30, 1);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {streaks}
      {flash > 0.01 && <AbsoluteFill style={{ backgroundColor: '#ffffff', opacity: flash }} />}
      {endFlash > 0.01 && <AbsoluteFill style={{ backgroundColor: '#F4F1EA', opacity: endFlash }} />}
    </AbsoluteFill>
  );
};
