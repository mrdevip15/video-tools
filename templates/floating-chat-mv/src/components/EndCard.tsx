import React from 'react';
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from 'remotion';
import { END_CREDIT } from '../data/timeline';
import { clamp } from '../lib/motion';
import { glow } from './Captions';

const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const DUST = Array.from({ length: 16 }, (_, i) => ({
  x: random(`ex${i}`) * 1080,
  y: random(`ey${i}`) * 1920,
  r: 14 + random(`er${i}`) * 60,
  v: 10 + random(`ev${i}`) * 25,
  o: 0.15 + random(`eo${i}`) * 0.3,
}));

/** Black end card: glowing "TO. X" tracking-snaps in over an anamorphic light line, then the credit. */
export const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const k = easeOut(Math.min(1, Math.max(0, frame - 3) / 14));
  const line = interpolate(frame, [0, 10], [0, 1], { ...clamp, easing: easeOut });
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
            background: 'radial-gradient(circle, rgba(190,228,255,0.8), rgba(190,228,255,0) 70%)',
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
          background: 'linear-gradient(90deg, rgba(150,210,255,0), #ffffff 50%, rgba(150,210,255,0))',
          boxShadow: '0 0 40px 10px rgba(120,190,255,0.6)',
          opacity: 0.85,
        }}
      />
      <div
        style={{
          fontFamily: '"Montserrat", sans-serif',
          fontWeight: 900,
          fontSize: 230,
          letterSpacing: `${1.2 - 1.12 * k}em`,
          marginRight: '-0.08em',
          color: '#fff',
          textShadow: glow(1 + 1.2 * Math.exp(-Math.max(0, frame - 10) / 6)),
          opacity: Math.min(1, Math.max(0, frame - 3) / 4),
          filter: `blur(${16 * (1 - k)}px)`,
          marginTop: -40,
          whiteSpace: 'nowrap',
        }}
      >
        TO. X
      </div>
      <div
        style={{
          marginTop: 40,
          opacity: sub,
          filter: `blur(${(1 - sub) * 8}px)`,
          fontFamily: '"Montserrat", sans-serif',
          fontWeight: 600,
          fontSize: 34,
          letterSpacing: `${0.6 - 0.28 * sub}em`,
          color: '#DDF0FF',
          textShadow: glow(0.5),
          whiteSpace: 'nowrap',
        }}
      >
        {END_CREDIT.toUpperCase()}
      </div>
    </AbsoluteFill>
  );
};
