import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { BEHIND_TYPE, CUTAWAY_WORDS, FPS, fr, SINGER, T } from '../data/timeline';
import { beatPulse, clamp, easeOut, lerp } from '../lib/motion';

const FONT = '"Montserrat", sans-serif';

/** Luminous white with a deep glow in the singer colour (or ice) and a soft dark under-shadow. */
export const glow = (g: number, rgb = '150,210,255') =>
  `0 0 2px #fff, 0 0 ${16 * g}px rgba(255,255,255,0.9), 0 0 ${42 * g}px rgba(${rgb},0.9), 0 0 ${95 * g}px rgba(${rgb},0.5), 0 8px 40px rgba(0,0,0,0.5)`;

/** Giant display type between the footage and the roto matte, so it sits behind the singer. */
export const BehindType: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <>
      {BEHIND_TYPE.map((cue) => {
        if (t < cue.from || t >= cue.to) return null;
        const age = t - cue.from;
        const k = easeOut(Math.min(1, age / 0.42));
        const exit = interpolate(t, [cue.to - 0.35, cue.to], [0, 1], clamp);
        const drift = 1 + 0.05 * (age / (cue.to - cue.from));
        const blur = lerp(24, 0, Math.min(1, age / 0.28)) + 18 * exit;
        const rgb = SINGER[cue.who].rgb;
        const pulse = 1 + 0.5 * beatPulse(t, 7);
        const base: React.CSSProperties = {
          position: 'absolute',
          left: -300,
          right: -300,
          top: cue.y,
          textAlign: 'center',
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: cue.size,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        };
        return (
          <React.Fragment key={cue.text}>
            {/* outline echo, larger and slower, for depth */}
            <div
              style={{
                ...base,
                transform: `translateY(-50%) scale(${lerp(1.6, 1.22, k) * drift})`,
                letterSpacing: `${lerp(0.5, 0.08, k)}em`,
                color: 'transparent',
                WebkitTextStroke: `3px rgba(${rgb},0.75)`,
                opacity: 0.55 * Math.min(1, age * 6) * (1 - exit),
                filter: `blur(${blur * 0.6 + 1}px)`,
              }}
            >
              {cue.text}
            </div>
            <div
              style={{
                ...base,
                transform: `translateY(-50%) scale(${lerp(1.35, 1, k) * drift})`,
                letterSpacing: `${lerp(0.7, 0.04, k)}em`,
                color: '#ffffff',
                textShadow: glow(pulse, rgb),
                opacity: Math.min(1, age * 8) * (1 - exit),
                filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
              }}
            >
              {cue.text}
            </div>
          </React.Fragment>
        );
      })}
    </>
  );
};

const Slam: React.FC<{ text: string; local: number; size: number; y: number; settleTo?: number; settleAt?: number; split?: boolean }> = ({
  text,
  local,
  size,
  y,
  settleTo,
  settleAt,
  split,
}) => {
  if (local < 0) return null;
  const e = easeOut(Math.min(1, local / 6));
  const shake = local < 14 ? Math.exp(-local / 4) * Math.sin(local * 2.4) * 20 : 0;
  const shift =
    settleTo !== undefined && settleAt !== undefined ? interpolate(local, [settleAt, settleAt + 6], [0, settleTo], { ...clamp, easing: easeOut }) : 0;
  const shadow = split
    ? `-6px 0 0 rgba(${SINGER.I.rgb},0.85), 6px 0 0 rgba(${SINGER.R.rgb},0.85), 0 0 30px rgba(255,255,255,0.8), 0 0 80px rgba(180,160,255,0.6)`
    : glow(1 + 1.2 * Math.exp(-local / 5));
  return (
    <div
      style={{
        position: 'absolute',
        left: -100,
        right: -100,
        top: y + shift,
        textAlign: 'center',
        transform: `translate(${shake}px, -50%) perspective(900px) rotateX(${(1 - e) * 70}deg) scale(${lerp(2.4, 1, e)})`,
        fontFamily: FONT,
        fontWeight: 900,
        fontSize: size,
        letterSpacing: '0.03em',
        color: '#fff',
        textShadow: shadow,
        opacity: Math.min(1, local / 2),
        filter: `blur(${(1 - e) * 16}px)`,
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
};

/** Hard black cutaway: off-white flash, then two 3D slams; the second one in both singer colours. */
export const Cutaway: React.FC = () => {
  const frame = useCurrentFrame();
  const second = fr(T.cutaway2) - fr(T.cutaway);
  const flash = frame < 3 ? 1 : 0;
  const flash2 = frame >= second && frame < second + 2 ? 0.35 : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <Slam text={CUTAWAY_WORDS.first} local={frame} size={178} y={860} settleTo={-80} settleAt={second} />
      <Slam text={CUTAWAY_WORDS.second} local={frame - second} size={108} y={1050} split />
      {flash > 0 && <AbsoluteFill style={{ backgroundColor: '#F4F1EA' }} />}
      {flash2 > 0 && <AbsoluteFill style={{ backgroundColor: '#fff', opacity: flash2 }} />}
    </AbsoluteFill>
  );
};
