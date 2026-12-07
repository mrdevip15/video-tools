import React from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';
import { END_CREDIT, END_TITLE, SINGER, SONGS } from '../data/timeline';
import { clamp, easeOut } from '../lib/motion';
import { glow } from './Kinetic';

const FONT = '"Montserrat", sans-serif';
const DUST = Array.from({ length: 16 }, (_, i) => ({
  x: random(`ex${i}`) * 1080,
  y: random(`ey${i}`) * 1920,
  r: 14 + random(`er${i}`) * 60,
  v: 10 + random(`ev${i}`) * 25,
  o: 0.15 + random(`eo${i}`) * 0.3,
  c: i % 2 ? SINGER.I.rgb : SINGER.R.rgb,
}));

/** Black end card: SING-OFF tracking-snaps in over a two-colour light line, then the duo and the source credit. */
export const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const k = easeOut(Math.min(1, Math.max(0, frame - 3) / 14));
  const line = interpolate(frame, [0, 10], [0, 1], { ...clamp, easing: easeOut });
  const duo = interpolate(frame, [12, 24], [0, 1], clamp);
  const sub = interpolate(frame, [22, 36], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}>
      {DUST.map((d, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: d.x - d.r,
            top: d.y - d.r - d.v * (frame / 30),
            width: d.r * 2,
            height: d.r * 2,
            borderRadius: '50%',
            background: `radial-gradient(circle, rgba(${d.c},0.8), rgba(${d.c},0) 70%)`,
            opacity: d.o,
            filter: 'blur(4px)',
          }}
        />
      ))}
      <div
        style={{
          position: 'absolute',
          top: 905,
          left: 540 - 700 * line,
          width: 1400 * line,
          height: 6,
          borderRadius: 3,
          background: `linear-gradient(90deg, rgba(${SINGER.I.rgb},0), rgb(${SINGER.I.rgb}) 25%, #ffffff 50%, rgb(${SINGER.R.rgb}) 75%, rgba(${SINGER.R.rgb},0))`,
          boxShadow: '0 0 40px 10px rgba(200,170,255,0.5)',
          opacity: 0.9,
        }}
      />
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 190,
          letterSpacing: `${1.0 - 0.94 * k}em`,
          marginRight: '-0.06em',
          color: '#fff',
          textShadow: glow(1 + 1.2 * Math.exp(-Math.max(0, frame - 10) / 6), '200,170,255'),
          opacity: Math.min(1, Math.max(0, frame - 3) / 4),
          filter: `blur(${16 * (1 - k)}px)`,
          marginTop: -60,
          whiteSpace: 'nowrap',
        }}
      >
        {END_TITLE}
      </div>
      <div style={{ marginTop: 44, display: 'flex', gap: 28, alignItems: 'center', opacity: duo, filter: `blur(${(1 - duo) * 8}px)`, fontFamily: FONT, fontWeight: 900, fontSize: 62 }}>
        <span style={{ color: '#fff', textShadow: glow(0.9, SINGER.R.rgb) }}>{SINGER.R.name}</span>
        <span style={{ color: '#fff', fontSize: 44, opacity: 0.85 }}>×</span>
        <span style={{ color: '#fff', textShadow: glow(0.9, SINGER.I.rgb) }}>{SINGER.I.name}</span>
      </div>
      <div style={{ marginTop: 56, opacity: sub, fontFamily: FONT, fontWeight: 600, fontSize: 27, letterSpacing: '0.06em', color: '#E9E4FF', textShadow: glow(0.35), textAlign: 'center', lineHeight: 1.5 }}>
        {END_CREDIT}
        <br />
        <span style={{ fontSize: 22, opacity: 0.8 }}>{SONGS.map((s) => s.title).join('  ·  ')}</span>
      </div>
    </AbsoluteFill>
  );
};
