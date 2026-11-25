import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CapLine, CaptionCue } from '../data/timeline';
import { beatPulse, clamp } from '../lib/motion';
import { Headphones } from './Icons';

const FONT = '"Montserrat", sans-serif';
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

/** Luminous white with a deep ice glow plus a soft dark under-shadow so it reads on bright footage. */
export const glow = (g: number) =>
  `0 0 2px #fff, 0 0 ${16 * g}px rgba(255,255,255,0.9), 0 0 ${42 * g}px rgba(150,210,255,0.85), 0 0 ${90 * g}px rgba(110,160,255,0.45), 0 8px 40px rgba(0,0,0,0.55)`;

const mainSize = (text: string) => Math.min(225, 900 / (text.length * 0.78));
const SUB_SIZE = 56;

const Line: React.FC<{ line: CapLine; lf: number; delay: number; exit: number; t: number; trailing?: React.ReactNode }> = ({
  line,
  lf,
  delay,
  exit,
  t,
  trailing,
}) => {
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
          marginRight: `-${0.34}em`,
          color: '#fff',
          textShadow: glow(0.8 * breathe),
          opacity: Math.min(1, age / 4) * (1 - exit),
          filter: `blur(${12 * (1 - k) + 16 * exit}px)`,
          whiteSpace: 'nowrap',
        }}
      >
        {line.text}
      </div>
    );
  }
  const size = mainSize(line.text);
  const s = spring({ frame: age, fps, config: { damping: 9, stiffness: 170, mass: 0.7 } });
  const k = easeOut(Math.min(1, age / 7));
  const land = 1 + 1.4 * Math.exp(-age / 4); // glow flare on impact
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: FONT,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 0.98,
        letterSpacing: `${0.4 - 0.38 * k + 0.12 * exit}em`,
        color: '#fff',
        textShadow: glow(land * breathe),
        transform: `scale(${(1.7 - 0.7 * s) * (1 + 0.06 * exit)})`,
        opacity: Math.min(1, age / 2) * (1 - exit),
        filter: `blur(${18 * (1 - k) + 18 * exit}px)`,
        whiteSpace: 'nowrap',
      }}
    >
      {line.text}
      {trailing}
    </div>
  );
};

/** Kinetic-MV caption: small wide-tracked lines + big glowing slammed words, top/bottom or centred. */
export const KineticCaption: React.FC<{ cue: CaptionCue; durationInFrames: number; fromSeconds: number }> = ({ cue, durationInFrames, fromSeconds }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = frame + (cue.preroll ?? 0);
  const t = fromSeconds + frame / fps;
  const exit = interpolate(frame, [durationInFrames - 6, durationInFrames], [0, 1], clamp);
  const block: React.CSSProperties = { position: 'absolute', left: -60, right: -60, display: 'flex', flexDirection: 'column', alignItems: 'center' };
  const iconAge = lf - ((cue.top?.length ? 6 : 0) + 8);
  const icon =
    cue.trailingIcon === 'headphones' && iconAge > 0 ? (
      <span style={{ marginLeft: 34, display: 'inline-flex', transform: `scale(${spring({ frame: iconAge, fps, config: { damping: 9 } })})` }}>
        <Headphones size={110} />
      </span>
    ) : undefined;
  const render = (lines: CapLine[], base: number) =>
    lines.map((l, i) => (
      <Line key={i} line={l} lf={lf} delay={base + i * 4} exit={exit} t={t} trailing={i === lines.length - 1 ? icon : undefined} />
    ));
  return (
    <>
      {cue.top && <div style={{ ...block, top: 175 }}>{render(cue.top, 0)}</div>}
      {cue.bottom && <div style={{ ...block, bottom: 1920 - 1600 }}>{render(cue.bottom, cue.top ? 6 : 0)}</div>}
      {cue.center && <div style={{ ...block, top: 0, bottom: 0, justifyContent: 'center' }}>{render(cue.center, 0)}</div>}
    </>
  );
};
