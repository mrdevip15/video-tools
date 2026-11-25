import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { BEHIND_TYPE, CUTAWAY_WORDS, FPS, fr, GLOW_CREDIT, T } from '../data/timeline';
import { clamp } from '../lib/motion';

const FONT = '"Montserrat", sans-serif';
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const GLOW =
  '0 0 18px rgba(255,255,255,0.95), 0 0 44px rgba(150,210,255,0.85), 0 0 90px rgba(120,170,255,0.45)';

/** Giant display type composited between the footage and the roto foreground (sits "behind" sua). */
export const BehindType: React.FC<{ offset: number }> = ({ offset }) => {
  const t = (useCurrentFrame() + offset) / FPS;
  return (
    <>
      {BEHIND_TYPE.map((cue) => {
        if (t < cue.from || t >= cue.to) return null;
        const age = t - cue.from;
        const k = easeOut(Math.min(1, age / 0.4));
        const exit = interpolate(t, [cue.to - 0.7, cue.to], [0, 1], clamp);
        const tracking = lerpN(0.7, 0.05, k);
        const scale = lerpN(1.3, 1, k) * (1 + 0.035 * (age / (cue.to - cue.from)));
        const blur = lerpN(22, 0, Math.min(1, age / 0.25)) + 16 * exit;
        return (
          <div
            key={cue.text}
            style={{
              position: 'absolute',
              left: -200,
              right: -200,
              top: cue.y,
              textAlign: 'center',
              transform: `translateY(-50%) scale(${scale})`,
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: cue.size,
              lineHeight: 1,
              letterSpacing: `${tracking}em`,
              color: '#ffffff',
              textShadow: GLOW,
              whiteSpace: 'nowrap',
              opacity: Math.min(1, age * 8) * (1 - exit),
              filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
            }}
          >
            {cue.text}
          </div>
        );
      })}
    </>
  );
};

/** Small glowing "cover by sua" line under the reveal (front layer, moves with the camera). */
export const GlowCredit: React.FC<{ offset: number }> = ({ offset }) => {
  const t = (useCurrentFrame() + offset) / FPS;
  if (t < GLOW_CREDIT.from || t >= GLOW_CREDIT.to) return null;
  const age = t - GLOW_CREDIT.from;
  const k = easeOut(Math.min(1, age / 0.5));
  const exit = interpolate(t, [GLOW_CREDIT.to - 0.5, GLOW_CREDIT.to], [0, 1], clamp);
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: GLOW_CREDIT.y,
        textAlign: 'center',
        fontFamily: FONT,
        fontWeight: 600,
        fontSize: 50,
        letterSpacing: `${lerpN(0.8, 0.32, k)}em`,
        color: '#fff',
        textShadow: GLOW,
        opacity: k * (1 - exit),
        filter: `blur(${lerpN(10, 0, k) + 10 * exit}px)`,
      }}
    >
      {GLOW_CREDIT.text}
    </div>
  );
};

const Slam: React.FC<{ text: string; local: number; size: number; y: number; settleTo?: number; settleAt?: number }> = ({ text, local, size, y, settleTo, settleAt }) => {
  if (local < 0) return null;
  const k = Math.min(1, local / 6);
  const e = easeOut(k);
  const shake = local < 14 ? Math.exp(-local / 4) * Math.sin(local * 2.4) * 18 : 0;
  const shift = settleTo !== undefined && settleAt !== undefined ? interpolate(local, [settleAt, settleAt + 6], [0, settleTo], { ...clamp, easing: easeOut }) : 0;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: y + shift,
        textAlign: 'center',
        transform: `translate(${shake}px, -50%) perspective(900px) rotateX(${(1 - e) * 70}deg) scale(${lerpN(2.4, 1, e)})`,
        fontFamily: FONT,
        fontWeight: 900,
        fontSize: size,
        letterSpacing: '0.04em',
        color: '#fff',
        textShadow: GLOW,
        opacity: Math.min(1, local / 2),
        filter: `blur(${(1 - e) * 16}px)`,
      }}
    >
      {text}
    </div>
  );
};

/** Hard full-screen cutaway: off-white flash, then black with 3D slams the two CUTAWAY_WORDS. */
export const Cutaway: React.FC = () => {
  const frame = useCurrentFrame();
  const enoughAt = fr(T.enoughSlam) - fr(T.cutaway);
  const flash = frame < 3 ? 1 : 0;
  const flash2 = frame >= enoughAt && frame < enoughAt + 2 ? 0.35 : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <Slam text={CUTAWAY_WORDS.first} local={frame} size={190} y={890} settleTo={-70} settleAt={enoughAt} />
      <Slam text={CUTAWAY_WORDS.second} local={frame - enoughAt} size={250} y={1090} />
      {flash > 0 && <AbsoluteFill style={{ backgroundColor: '#F4F1EA' }} />}
      {flash2 > 0 && <AbsoluteFill style={{ backgroundColor: '#fff', opacity: flash2 }} />}
    </AbsoluteFill>
  );
};

const lerpN = (a: number, b: number, p: number) => a + (b - a) * p;
