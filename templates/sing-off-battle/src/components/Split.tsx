import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { FPS, SINGER, SPLITS } from '../data/timeline';
import { clamp, easeOut, lerp } from '../lib/motion';
import { glow } from './Kinetic';

const FONT = '"Montserrat", sans-serif';

/** Stacked VS split (INDAHKUS top, RZD bottom): glowing seam, slammed VS, names sliding in from the sides. */
export const SplitOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const s = SPLITS.find((x) => t >= x.from && t < x.to);
  if (!s) return null;
  const lf = (t - s.from) * FPS;
  const exit = interpolate(t, [s.to - 0.15, s.to], [0, 1], clamp);
  const wipe = easeOut(Math.min(1, lf / 8));
  const vsK = easeOut(Math.min(1, Math.max(0, lf - 3) / 7));
  const vsShake = lf > 3 && lf < 16 ? Math.exp(-(lf - 3) / 4) * Math.sin(lf * 2.3) * 14 : 0;
  const nameK = (delay: number) => easeOut(Math.min(1, Math.max(0, lf - delay) / 9));
  const subK = easeOut(Math.min(1, Math.max(0, lf - 12) / 10));
  const I = SINGER.I;
  const R = SINGER.R;
  return (
    <>
      {/* seam shadow + light line */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 960 - 40, height: 80, background: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0.45) 50%, rgba(0,0,0,0))', opacity: wipe * (1 - exit) }} />
      <div
        style={{
          position: 'absolute',
          left: 540 - 700 * wipe,
          width: 1400 * wipe,
          top: 960 - 4,
          height: 8,
          borderRadius: 4,
          background: `linear-gradient(90deg, rgba(${I.rgb},0) 0%, rgb(${I.rgb}) 22%, #ffffff 50%, rgb(${R.rgb}) 78%, rgba(${R.rgb},0) 100%)`,
          boxShadow: '0 0 34px 8px rgba(255,255,255,0.4)',
          opacity: 1 - exit,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 960,
          textAlign: 'center',
          transform: `translate(${vsShake}px, -50%) rotate(-7deg) scale(${lerp(2.8, 1, vsK)})`,
          fontFamily: FONT,
          fontStyle: 'italic',
          fontWeight: 900,
          fontSize: 200,
          lineHeight: 1,
          color: '#fff',
          textShadow: `-9px 0 0 rgba(${I.rgb},0.95), 9px 0 0 rgba(${R.rgb},0.95), 0 0 40px rgba(255,255,255,0.9), 0 0 100px rgba(200,170,255,0.6)`,
          opacity: Math.min(1, Math.max(0, lf - 3) / 2) * (1 - exit),
          filter: `blur(${(1 - vsK) * 14}px)`,
        }}
      >
        VS
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 960 - 150,
          textAlign: 'center',
          transform: 'translateY(-50%)',
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 40,
          letterSpacing: `${lerp(1.0, 0.36, subK)}em`,
          marginRight: '-0.36em',
          color: '#fff',
          textShadow: glow(0.7),
          opacity: subK * (1 - exit),
          filter: `blur(${(1 - subK) * 10}px)`,
          whiteSpace: 'nowrap',
        }}
      >
        {s.sub}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 56,
          top: 960 - 260,
          transform: `translateX(${lerp(-500, 0, nameK(4))}px)`,
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 80,
          letterSpacing: '0.06em',
          color: '#fff',
          textShadow: glow(1, I.rgb),
          opacity: nameK(4) * (1 - exit),
        }}
      >
        {I.name}
      </div>
      <div
        style={{
          position: 'absolute',
          right: 56,
          top: 960 + 150,
          textAlign: 'right',
          transform: `translateX(${lerp(500, 0, nameK(7))}px)`,
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 80,
          letterSpacing: '0.06em',
          color: '#fff',
          textShadow: glow(1, R.rgb),
          opacity: nameK(7) * (1 - exit),
        }}
      >
        {R.name}
      </div>
    </>
  );
};
