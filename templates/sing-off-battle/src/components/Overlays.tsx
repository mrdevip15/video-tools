import React from 'react';
import { AbsoluteFill, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CAPTIONS, CTA, FPS, fr, SEGMENTS, SINGER, SONGS, T } from '../data/timeline';
import { beatPulse, clamp, easeOut, lerp } from '../lib/motion';
import { glow } from './Kinetic';
import { mainSize, Scrim } from './Captions';

const FONT = '"Montserrat", sans-serif';

/** Vertical singer name on the left edge plus a colour wash: tells the viewer whose turn it is. */
export const SideTags: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  if (t < T.teaserEnd || (t >= T.cutaway && t < T.back) || t >= T.cta) return null;
  const seg = SEGMENTS.find((s) => t >= s.from && t < s.to);
  if (!seg || (seg.mode !== 'I' && seg.mode !== 'R')) return null;
  if (CAPTIONS.some((c) => c.who && t >= c.from && t < c.to)) return null;
  const who = SINGER[seg.mode];
  const age = t - seg.from;
  const k = easeOut(Math.min(1, age / 0.35));
  const exit = interpolate(t, [seg.to - 0.1, seg.to], [0, 1], clamp);
  const o = k * (1 - exit);
  const pulse = 1 + 0.4 * beatPulse(t);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: `linear-gradient(90deg, rgba(${who.rgb},0.42) 0%, rgba(${who.rgb},0.12) 18%, rgba(${who.rgb},0) 36%)`, mixBlendMode: 'screen', opacity: o }} />
      <div
        style={{
          position: 'absolute',
          left: 30,
          top: 430,
          height: 1000,
          writingMode: 'vertical-rl',
          textAlign: 'center',
          transform: `rotate(180deg) translateY(${lerp(140, 0, k)}px)`,
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 108,
          lineHeight: 1,
          letterSpacing: `${lerp(0.45, 0.1, k)}em`,
          color: '#fff',
          textShadow: glow(pulse, who.rgb),
          opacity: o,
          filter: `blur(${(1 - k) * 12}px)`,
          whiteSpace: 'nowrap',
        }}
      >
        {who.name}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 150,
          top: 430 + 500 - 500 * k,
          width: 5,
          height: 1000 * k,
          borderRadius: 3,
          background: `linear-gradient(180deg, rgba(${who.rgb},0), rgb(${who.rgb}) 30%, #fff 50%, rgb(${who.rgb}) 70%, rgba(${who.rgb},0))`,
          boxShadow: `0 0 18px 3px rgba(${who.rgb},0.8)`,
          opacity: o,
        }}
      />
    </AbsoluteFill>
  );
};

const Note: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.9))' }}>
    <path d="M9 18.5a2.5 2.5 0 1 1-2.5-2.5c.55 0 1.05.18 1.5.48V5.5l11-2.5v12a2.5 2.5 0 1 1-2.5-2.5c.55 0 1.05.18 1.5.48V7.3L9 9.3v9.2z" fill="#fff" />
  </svg>
);

/** Song title + artist, top-left, on every song change (replaces the source's burned-in label). */
export const SongChips: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const s = [...SONGS].reverse().find((x) => t >= x.at && t < x.at + 2.1);
  if (!s || (t >= T.cutaway && t < T.back)) return null;
  const age = t - s.at;
  const k = easeOut(Math.min(1, age / 0.4));
  const exit = interpolate(age, [1.8, 2.1], [0, 1], clamp);
  return (
    <div
      style={{
        position: 'absolute',
        left: 58,
        top: 182,
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        transform: `translateX(${lerp(-90, 0, k)}px)`,
        opacity: k * (1 - exit),
        filter: `blur(${(1 - k) * 10 + exit * 10}px)`,
      }}
    >
      <Note size={52} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 46, letterSpacing: `${lerp(0.3, 0.02, k)}em`, color: '#fff', textShadow: glow(0.6), whiteSpace: 'nowrap' }}>
          {s.title}
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 23, letterSpacing: '0.22em', color: '#F2EEFF', textShadow: glow(0.35), whiteSpace: 'nowrap' }}>
          {s.artist.toUpperCase()}
        </div>
      </div>
    </div>
  );
};

const DROPS = Array.from({ length: 130 }, (_, i) => ({
  x: random(`rx${i}`) * 1500 - 210,
  y0: random(`ry${i}`) * 2400,
  len: 70 + random(`rl${i}`) * 180,
  v: 1800 + random(`rv${i}`) * 1400,
  w: 1.5 + random(`rw${i}`) * 2.8,
  o: 0.16 + random(`ro${i}`) * 0.45,
  blur: random(`rb${i}`) * 2.4,
}));

/** 2D rain streaks and a cool wash for "Sedia Aku Sebelum Hujan". */
export const Rain: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const fade = interpolate(frame, [0, 8, durationInFrames - 8, durationInFrames], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity: fade }}>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(40,90,190,0.35), rgba(20,40,90,0.25))', mixBlendMode: 'soft-light' }} />
      <AbsoluteFill style={{ transform: 'rotate(12deg) scale(1.25)' }}>
        {DROPS.map((d, i) => {
          const y = ((d.y0 + d.v * t) % 2400) - 240;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: d.x,
                top: y,
                width: d.w,
                height: d.len,
                borderRadius: d.w,
                background: 'linear-gradient(180deg, rgba(200,230,255,0), rgba(225,242,255,0.95))',
                opacity: d.o,
                filter: d.blur > 0.4 ? `blur(${d.blur}px)` : undefined,
                mixBlendMode: 'screen',
              }}
            />
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Anime impact: white hit, magenta shockwave ring and radial speed lines from the eyes. */
export const Impact: React.FC<{ x: number; y: number; scale?: number }> = ({ x, y, scale = 1 }) => {
  const d = useCurrentFrame();
  const p = Math.min(1, d / 16);
  const r = lerp(40, 1150, easeOut(p)) * scale;
  const ring = (rr: number, w: number, o: number, rgb: string) => (
    <div
      style={{
        position: 'absolute',
        left: x - rr,
        top: y - rr,
        width: rr * 2,
        height: rr * 2,
        borderRadius: '50%',
        border: `${w}px solid rgba(${rgb},${o})`,
        boxShadow: `0 0 40px rgba(${rgb},${o}), inset 0 0 40px rgba(${rgb},${o * 0.6})`,
      }}
    />
  );
  const lines = Math.max(0, 1 - d / 11);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen' }}>
      {d < 18 && ring(r, lerp(28, 2, p), 1 - p, SINGER.I.rgb)}
      {d < 18 && ring(r * 0.62, lerp(14, 1, p), (1 - p) * 0.8, '255,255,255')}
      {lines > 0 && (
        <AbsoluteFill
          style={{
            background: `repeating-conic-gradient(from 0deg at ${x}px ${y}px, rgba(255,255,255,0) 0deg 3.2deg, rgba(255,255,255,0.9) 3.2deg 4deg)`,
            WebkitMaskImage: `radial-gradient(circle at ${x}px ${y}px, rgba(0,0,0,0) ${260 * scale}px, rgba(0,0,0,1) ${560 * scale}px)`,
            opacity: 0.55 * lines,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

/** Closing call to action: who's your pick? Two colour-coded team pills pop on the beats. */
export const CallToAction: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = fr(CTA.to) - fr(CTA.from);
  const exit = interpolate(frame, [dur - 5, dur], [0, 1], clamp);
  const subK = easeOut(Math.min(1, frame / 10));
  const mainS = spring({ frame: frame - 4, fps, config: { damping: 9, stiffness: 170, mass: 0.7 } });
  const mainK = easeOut(Math.min(1, Math.max(0, frame - 4) / 7));
  const pill = (label: string, rgb: string, at: number) => {
    const s = spring({ frame: frame - at, fps, config: { damping: 10, stiffness: 190 } });
    if (frame < at) return <div style={{ width: 10 }} />;
    return (
      <div
        style={{
          padding: '16px 34px',
          borderRadius: 999,
          border: `4px solid rgb(${rgb})`,
          background: `rgba(${rgb},0.22)`,
          boxShadow: `0 0 26px rgba(${rgb},0.8), inset 0 0 22px rgba(${rgb},0.5)`,
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 50,
          letterSpacing: '0.04em',
          color: '#fff',
          textShadow: glow(0.8, rgb),
          transform: `scale(${s})`,
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </div>
    );
  };
  const reply = easeOut(Math.min(1, Math.max(0, frame - 30) / 10));
  const [ask1, ask2] = ['KAMU', CTA.ask.replace('KAMU ', '')];
  return (
    <>
    <Scrim opacity={Math.min(1, frame / 6) * (1 - exit)} />
    <div style={{ position: 'absolute', left: -40, right: -40, bottom: 1920 - 1580, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, opacity: 1 - exit }}>
      <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 54, letterSpacing: `${1.1 - 0.76 * subK}em`, marginRight: '-0.34em', color: '#fff', textShadow: glow(0.8), opacity: subK, filter: `blur(${(1 - subK) * 12}px)` }}>
        {ask1}
      </div>
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: mainSize(ask2),
          lineHeight: 0.98,
          letterSpacing: `${0.4 - 0.38 * mainK}em`,
          color: '#fff',
          textShadow: glow(1 + 1.4 * Math.exp(-Math.max(0, frame - 4) / 4)),
          transform: `scale(${frame < 4 ? 0 : 1.7 - 0.7 * mainS})`,
          filter: `blur(${18 * (1 - mainK)}px)`,
          whiteSpace: 'nowrap',
        }}
      >
        {ask2}
      </div>
      <div style={{ display: 'flex', gap: 26, marginTop: 18 }}>
        {pill(`TIM ${SINGER.R.name}`, SINGER.R.rgb, 14)}
        {pill(`TIM ${SINGER.I.name}`, SINGER.I.rgb, 22)}
      </div>
      <div style={{ marginTop: 10, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: `${0.7 - 0.4 * reply}em`, marginRight: '-0.3em', color: '#fff', textShadow: glow(0.5), opacity: reply }}>
        {CTA.reply}
      </div>
    </div>
    </>
  );
};
