import React from 'react';
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { BEHIND_TYPE, FPS, fr, MATTE_START } from '../data/timeline';
import { invertAt, rgbAt, rig } from '../lib/motion';
import { BehindType } from './Kinetic';
import { SplitOverlay } from './Split';

/**
 * Camera-driven world: the reframed 9:16 footage, giant type behind the singer, the roto matte on top of
 * that type (only while a behind-word is up), and the split-screen VS overlay — all under one transform.
 */
export const World: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const r = rig(t);
  const rad = (r.rot * Math.PI) / 180;
  const cover = 1 + 1.85 * Math.abs(Math.sin(rad)) + (2 * Math.abs(r.x)) / 1080 + (2 * Math.abs(r.y)) / 1920;
  const scale = Math.max(r.scale, cover);
  const rgb = rgbAt(t);
  const inv = invertAt(frame);
  const filters = [rgb > 0.5 ? 'url(#rgb-world)' : '', inv ? 'invert(1) contrast(1.4)' : ''].filter(Boolean).join(' ');

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#0d0c12' }}>
      <svg style={{ position: 'absolute', width: 0, height: 0 }}>
        <defs>
          <filter id="rgb-world" x="-5%" y="0%" width="110%" height="100%" colorInterpolationFilters="sRGB">
            <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feOffset in="r" dx={rgb.toFixed(2)} dy="0" result="r2" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feOffset in="b" dx={(-rgb).toFixed(2)} dy="0" result="b2" />
            <feBlend in="r2" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b2" mode="screen" />
          </filter>
        </defs>
      </svg>
      <AbsoluteFill
        style={{
          transform: `translate(${r.x}px, ${r.y}px) rotate(${r.rot}deg) scale(${scale})`,
          transformOrigin: '50% 38%',
          filter: filters || undefined,
        }}
      >
        <OffthreadVideo src={staticFile('clip-main.mp4')} muted style={{ width: '100%', height: '100%' }} />
        <BehindType />
        {BEHIND_TYPE.map((c) => (
          <Sequence key={c.text} from={fr(c.from)} durationInFrames={fr(c.to) - fr(c.from)} name={`Matte · ${c.text}`}>
            <OffthreadVideo
              src={staticFile('clip-fg.webm')}
              transparent
              muted
              trimBefore={fr(c.from) - fr(MATTE_START)}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
            />
          </Sequence>
        ))}
        <SplitOverlay />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
