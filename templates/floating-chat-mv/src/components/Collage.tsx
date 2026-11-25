import React from 'react';
import { AbsoluteFill, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { fr, T } from '../data/timeline';
import { beatPulse } from '../lib/motion';
import { WhipFrame } from './Whip';

const GUTTER = 8;
const PW = (1080 - GUTTER) / 2;
const PH = (1920 - GUTTER) / 2;

// Regions of clip-wide.mp4 (1920x960, graded, subtitles cropped off). All panels stay lip-synced.
const PANELS = [
  { col: 0, row: 0, z: 1.0, left: -745, top: 0, beat: 25.25 }, // medium close-up
  { col: 1, row: 0, z: 1.6, left: -1362, top: -64, beat: 25.88 }, // face extreme close-up
  { col: 0, row: 1, z: 1.0, left: -150, top: 0, beat: 26.49 }, // lamp + shelf, cosy room
  { col: 1, row: 1, z: 1.5, left: -1080, top: -360, beat: 27.11 }, // mic + sweater sleeve
];

/** 2x2 grid popping in on the "ba-ba-bum" beats (the Memoris "DIMANA AJA" grid, from one shot). */
export const Collage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const offset = fr(T.collage);
  const t = (frame + offset) / fps;
  const bump = 1 + 0.05 * Math.exp(-Math.max(0, t - T.collageBump) * 6) * (t >= T.collageBump ? 1 : 0) + 0.012 * beatPulse(t);
  const flash = t >= T.collageBump && t < T.collageBump + 0.1 ? 0.6 : 0;

  return (
    <WhipFrame id="collage" offset={offset}>
      <AbsoluteFill style={{ backgroundColor: '#ffffff' }}>
        {PANELS.map((p, i) => {
          const at = fr(p.beat) - offset;
          const s = frame < at ? 0 : spring({ frame: frame - at, fps, config: { damping: 12, stiffness: 200, mass: 0.6 } });
          if (s <= 0) return null;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: p.col * (PW + GUTTER),
                top: p.row * (PH + GUTTER),
                width: PW,
                height: PH,
                overflow: 'hidden',
                transform: `scale(${(0.6 + 0.4 * s) * (s >= 0.99 ? 1 : 1)})`,
                opacity: Math.min(1, s * 2),
              }}
            >
              <div style={{ position: 'absolute', inset: 0, transform: `scale(${bump})`, transformOrigin: '50% 40%' }}>
                <OffthreadVideo
                  src={staticFile('clip-wide.mp4')}
                  muted
                  trimBefore={offset}
                  style={{ position: 'absolute', left: p.left, top: p.top, width: 1920 * p.z, height: 960 * p.z, maxWidth: 'none' }}
                />
              </div>
              <div style={{ position: 'absolute', inset: 0, background: '#fff', opacity: Math.max(flash, (1 - s) * 0.8) }} />
            </div>
          );
        })}
      </AbsoluteFill>
    </WhipFrame>
  );
};
