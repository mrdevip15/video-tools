import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraState } from './CameraRig';

const BOKEH_ORBS = Array.from({ length: 20 }, (_, i) => {
  const seed = i + 1;
  return {
    xPct: ((seed * 37 + 13) % 92) + 4,
    yBasePct: ((seed * 53 + 7) % 100),
    size: 8 + ((seed * 19) % 28),
    speed: 3.5 + ((seed * 11) % 7),
    blur: 2 + (seed % 5) * 2.5,
    alpha: 0.08 + ((seed * 7) % 14) * 0.014,
  };
});

export const AtmosphereLayer: React.FC<{ cam: CameraState }> = ({ cam }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;

  // Light-leak blooms peaking around section transitions (0s, 10.3s, 20.0s, 40.0s)
  const leakPulse =
    Math.exp(-Math.pow((time - 0.3) / 0.9, 2)) * 0.55 +
    Math.exp(-Math.pow((time - 10.4) / 1.1, 2)) * 0.45 +
    Math.exp(-Math.pow((time - 20.1) / 1.2, 2)) * 0.75 +
    Math.exp(-Math.pow((time - 40.1) / 1.0, 2)) * 0.65;

  const grainSeed = Math.floor(frame / 2) % 97;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {/* Subtle cinematic top/bottom contrast feathering (zero hard bars or HUD) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 42%, rgba(4,5,9,0.58) 100%), linear-gradient(180deg, rgba(5,6,10,0.42) 0%, rgba(5,6,10,0) 22%, rgba(5,6,10,0) 68%, rgba(5,6,10,0.72) 100%)',
        }}
      />

      {/* Soft out-of-focus floating bokeh dust particles */}
      <div style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
        {BOKEH_ORBS.map((orb, idx) => {
          const yPct = ((orb.yBasePct - time * orb.speed) % 110 + 110) % 110 - 5;
          const xDrift = Math.sin(time * 0.9 + idx) * 18;
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: `${orb.xPct}%`,
                top: `${yPct}%`,
                width: orb.size,
                height: orb.size,
                borderRadius: '50%',
                background:
                  idx % 3 === 0
                    ? 'radial-gradient(circle, rgba(185,215,255,0.9) 0%, rgba(185,215,255,0) 70%)'
                    : 'radial-gradient(circle, rgba(255,235,210,0.9) 0%, rgba(255,235,210,0) 70%)',
                opacity: orb.alpha * (0.75 + cam.pulse * 0.45),
                filter: `blur(${orb.blur}px)`,
                transform: `translateX(${xDrift}px)`,
              }}
            />
          );
        })}
      </div>

      {/* Anamorphic light leak glow on transitions */}
      {leakPulse > 0.02 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            mixBlendMode: 'screen',
            opacity: interpolate(leakPulse, [0, 0.8], [0, 0.65], { extrapolateRight: 'clamp' }),
            background:
              'radial-gradient(circle at 12% 18%, rgba(255, 130, 95, 0.55) 0%, rgba(255, 130, 95, 0) 48%), radial-gradient(circle at 88% 72%, rgba(130, 185, 255, 0.48) 0%, rgba(130, 185, 255, 0) 50%)',
          }}
        />
      )}

      {/* Fine organic film grain */}
      <svg
        width="1240"
        height="2080"
        style={{
          position: 'absolute',
          left: ((grainSeed * 31) % 120) - 60,
          top: ((grainSeed * 47) % 120) - 60,
          opacity: 0.045,
          mixBlendMode: 'overlay',
        }}
      >
        <filter id="ae-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves={2}
            seed={grainSeed}
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="1240" height="2080" filter="url(#ae-grain)" />
      </svg>
    </div>
  );
};
