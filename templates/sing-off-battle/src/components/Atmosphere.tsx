import React from 'react';
import { AbsoluteFill, random, useCurrentFrame } from 'remotion';
import { FPS, LIGHT_LEAKS, T } from '../data/timeline';
import { beatPulse } from '../lib/motion';

const COLORS = ['255,214,170', '255,120,190', '120,220,255'];
const ORBS = Array.from({ length: 20 }, (_, i) => ({
  x: random(`ox${i}`) * 1080,
  y: random(`oy${i}`) * 1920,
  r: 18 + random(`or${i}`) * 95,
  speed: 14 + random(`os${i}`) * 34,
  sway: 12 + random(`ow${i}`) * 34,
  phase: random(`op${i}`) * 6.28,
  color: COLORS[i % 3],
  o: 0.14 + random(`oo${i}`) * 0.28,
  blur: 2 + random(`ob${i}`) * 12,
}));

/** Cinematic glue: grade wash, vignette, bokeh dust, anamorphic light leaks on song changes, film grain. */
export const Atmosphere: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const flicker = 1 + 0.5 * beatPulse(t);
  const cut = t >= T.cutaway && t < T.back;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {!cut && (
        <>
          <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(30,40,110,0.24) 0%, rgba(0,0,0,0) 45%, rgba(255,120,150,0.14) 100%)', mixBlendMode: 'soft-light' }} />
          <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, rgba(0,0,0,0) 46%, rgba(6,4,16,0.55) 100%)' }} />
        </>
      )}
      {ORBS.map((o, i) => {
        const span = 1920 + 300;
        const y = ((((o.y - o.speed * t) % span) + span) % span) - 150;
        const x = o.x + Math.sin(t * 0.6 + o.phase) * o.sway;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x - o.r,
              top: y - o.r,
              width: o.r * 2,
              height: o.r * 2,
              borderRadius: '50%',
              background: `radial-gradient(circle, rgba(${o.color},0.9) 0%, rgba(${o.color},0.35) 45%, rgba(${o.color},0) 70%)`,
              opacity: Math.min(0.7, o.o * flicker),
              filter: `blur(${o.blur}px)`,
              mixBlendMode: 'screen',
            }}
          />
        );
      })}
      {!cut &&
        LIGHT_LEAKS.map((l, i) => {
          const d = t - l;
          if (d < 0 || d > 1.1) return null;
          const o = 0.5 * (d < 0.12 ? d / 0.12 : Math.exp(-(d - 0.12) * 3.2));
          return (
            <div
              key={`${l}-${i}`}
              style={{
                position: 'absolute',
                left: -900 + d * 1500,
                top: [260, 980, 620][i % 3],
                width: 1900,
                height: 620,
                borderRadius: '50%',
                background: 'radial-gradient(ellipse, rgba(255,190,120,0.95) 0%, rgba(255,90,170,0.55) 38%, rgba(255,80,160,0) 70%)',
                filter: 'blur(36px)',
                opacity: o,
                mixBlendMode: 'screen',
              }}
            />
          );
        })}
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, opacity: 0.09, mixBlendMode: 'overlay' }}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 97} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};
