import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { type CapLine, type CaptionCue, SINGER } from '../data/timeline';
import { beatPulse, clamp, easeOut } from '../lib/motion';
import { glow } from './Kinetic';

const FONT = '"Montserrat", sans-serif';
const SUB_SIZE = 54;
export const mainSize = (text: string) => Math.min(220, 880 / (text.length * 0.78));

const Line: React.FC<{ line: CapLine; lf: number; delay: number; exit: number; t: number; rgb?: string }> = ({ line, lf, delay, exit, t, rgb }) => {
  const { fps } = useVideoConfig();
  const age = lf - delay;
  if (age < 0) return <div style={{ height: line.role === 'main' ? mainSize(line.text) : SUB_SIZE * 1.3 }} />;
  const breathe = 1 + 0.35 * beatPulse(t);
  if (line.role === 'sub') {
    const k = easeOut(Math.min(1, age / 10));
    return (
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: SUB_SIZE,
          lineHeight: 1.3,
          letterSpacing: `${1.1 - 0.76 * k + 0.2 * exit}em`,
          marginRight: '-0.34em',
          color: '#fff',
          textShadow: glow(0.8 * breathe, rgb),
          opacity: Math.min(1, age / 4) * (1 - exit),
          filter: `blur(${12 * (1 - k) + 16 * exit}px)`,
          whiteSpace: 'nowrap',
        }}
      >
        {line.text}
      </div>
    );
  }
  const s = spring({ frame: age, fps, config: { damping: 9, stiffness: 170, mass: 0.7 } });
  const k = easeOut(Math.min(1, age / 7));
  const land = 1 + 1.4 * Math.exp(-age / 4);
  return (
    <div
      style={{
        fontFamily: FONT,
        fontWeight: 900,
        fontSize: mainSize(line.text),
        lineHeight: 0.98,
        letterSpacing: `${0.4 - 0.38 * k + 0.12 * exit}em`,
        color: '#fff',
        textShadow: glow(land * breathe, rgb),
        transform: `scale(${(1.7 - 0.7 * s) * (1 + 0.06 * exit)})`,
        opacity: Math.min(1, age / 2) * (1 - exit),
        filter: `blur(${18 * (1 - k) + 18 * exit}px)`,
        whiteSpace: 'nowrap',
      }}
    >
      {line.text}
    </div>
  );
};

/** Kinetic caption block in the lower third (clear of faces and the Shorts UI): small tracked line + slammed word. */
export const KineticCaption: React.FC<{ cue: CaptionCue; durationInFrames: number; fromSeconds: number }> = ({ cue, durationInFrames, fromSeconds }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = frame + (cue.preroll ?? 0);
  const t = fromSeconds + frame / fps;
  const exit = interpolate(frame, [durationInFrames - 6, durationInFrames], [0, 1], clamp);
  const rgb = cue.who ? SINGER[cue.who].rgb : undefined;
  const scrim = interpolate(frame, [0, 6, durationInFrames - 6, durationInFrames], [0, 1, 1, 0], clamp);
  return (
    <>
      <Scrim opacity={scrim} />
      <div style={{ position: 'absolute', left: -60, right: -60, bottom: 1920 - 1570, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {cue.lines.map((l, i) => (
          <Line key={i} line={l} lf={lf} delay={i * 4} exit={exit} t={t} rgb={rgb} />
        ))}
      </div>
    </>
  );
};

/** Soft dark pool under the lower-third type so it reads over white shirts and bright walls. */
export const Scrim: React.FC<{ opacity: number }> = ({ opacity }) => (
  <div
    style={{
      position: 'absolute',
      left: -100,
      right: -100,
      top: 1170,
      height: 520,
      background: 'radial-gradient(ellipse 60% 50% at 50% 55%, rgba(8,6,18,0.62) 0%, rgba(8,6,18,0.32) 55%, rgba(8,6,18,0) 100%)',
      opacity,
      pointerEvents: 'none',
    }}
  />
);
