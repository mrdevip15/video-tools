import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FPS } from '../data/timeline';
import { invertAt, rgbAt, whipState } from '../lib/motion';

/** Wraps a scene: whip-pan (slide + horizontal motion blur) on WHIP_CUTS, RGB split and negative flash on heavy hits. */
export const WhipFrame: React.FC<{ id: string; offset: number; children: React.ReactNode }> = ({ id, offset, children }) => {
  const frame = useCurrentFrame();
  const g = frame + offset;
  const { x, blur } = whipState(g);
  const rgb = rgbAt(g / FPS);
  const inv = invertAt(g);
  const filters = [blur > 0.5 ? `url(#mb-${id})` : '', rgb > 0.5 ? `url(#rgb-${id})` : '', inv ? 'invert(1)' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <svg style={{ position: 'absolute', width: 0, height: 0 }}>
        <defs>
          <filter id={`mb-${id}`} x="-30%" y="0%" width="160%" height="100%">
            <feGaussianBlur stdDeviation={`${blur.toFixed(2)} 0`} />
          </filter>
          <filter id={`rgb-${id}`} x="-5%" y="0%" width="110%" height="100%" colorInterpolationFilters="sRGB">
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
      <AbsoluteFill style={{ transform: `translateX(${x}px)`, filter: filters || undefined }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
