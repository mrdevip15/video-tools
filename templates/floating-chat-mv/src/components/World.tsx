import React from 'react';
import { AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame } from 'remotion';
import { FPS } from '../data/timeline';
import { type Cam, rig } from '../lib/motion';
import { WhipFrame } from './Whip';

/**
 * One camera-driven world: background footage, behind-subject layer, roto foreground (sua), front layer.
 * clip-main.mp4 and clip-fg.webm both start at output 0, so trimBefore = offset keeps everything lip-synced.
 */
export const World: React.FC<{
  id: string;
  offset: number;
  cam: (t: number) => Cam;
  matteFrom?: number; // global seconds from which the roto foreground is needed
  behind?: React.ReactNode;
  front?: React.ReactNode;
}> = ({ id, offset, cam, matteFrom, behind, front }) => {
  const frame = useCurrentFrame();
  const t = (frame + offset) / FPS;
  const c = cam(t);
  const r = rig(t);
  const x = (c.x ?? 0) + r.x;
  const y = (c.y ?? 0) + r.y;
  const rad = (r.rot * Math.PI) / 180;
  // Never reveal frame edges: cover rotation and translation.
  const cover = 1 + 1.85 * Math.abs(Math.sin(rad)) + (2 * Math.abs(x)) / 1080 + (2 * Math.abs(y)) / 1920;
  const scale = Math.max(c.scale * r.scale, cover);
  const useMatte = matteFrom !== undefined && t >= matteFrom;

  return (
    <WhipFrame id={id} offset={offset}>
      <AbsoluteFill style={{ backgroundColor: '#0e0d13' }}>
        <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) rotate(${r.rot}deg) scale(${scale})`, transformOrigin: '50% 36%' }}>
          <OffthreadVideo src={staticFile('clip-main.mp4')} muted trimBefore={offset} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          {behind}
          {useMatte && (
            <OffthreadVideo
              src={staticFile('clip-fg.webm')}
              transparent
              muted
              trimBefore={offset}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
            />
          )}
          {front}
        </AbsoluteFill>
      </AbsoluteFill>
    </WhipFrame>
  );
};
