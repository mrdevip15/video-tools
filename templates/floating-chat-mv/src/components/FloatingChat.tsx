import React from 'react';
import { Easing, interpolate, random, spring, useCurrentFrame } from 'remotion';
import {
  FLOAT_CHAT,
  type FloatMsg,
  FPS,
  GIANT_X,
  INPUT_BAR,
  PHONE,
  PHONE_STATUS,
  PHONE_TYPING,
  T,
  TYPED_MESSAGE,
} from '../data/timeline';
import { beatPulse, clamp, lerp } from '../lib/motion';
import { SendIcon, Ticks } from './Icons';

const FONT = '"Montserrat", sans-serif';
const easeInOut = Easing.bezier(0.45, 0, 0.2, 1);

const Avatar: React.FC<{ size: number }> = ({ size }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size / 2,
      flexShrink: 0,
      background: 'linear-gradient(135deg, #5B6B95, #1E2640)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#fff',
      fontFamily: FONT,
      fontWeight: 900,
      fontSize: size * 0.52,
      boxShadow: '0 0 0 2px rgba(255,255,255,0.55)',
    }}
  >
    X
  </div>
);

/** Where a floating bubble is at time t (shared by the bubble and its burst particles). */
const bubbleState = (m: FloatMsg, t: number) => {
  const age = t - m.at;
  const p = spring({ frame: Math.max(0, age * FPS), fps: FPS, config: { damping: 15, stiffness: 95, mass: 0.9 } });
  const x = lerp(PHONE.x, m.x, p) + m.dx * Math.max(0, age) + 10 * Math.sin(t * 1.4 + m.at);
  const y = lerp(PHONE.y - 80, m.y, p) + m.dy * Math.max(0, age) + 9 * Math.sin(t * 1.1 + m.at * 2);
  return { age, p, x, y };
};

const Bubble: React.FC<{ m: FloatMsg; t: number }> = ({ m, t }) => {
  const { age, p, x, y } = bubbleState(m, t);
  if (age < 0) return null;
  const depth = (m.z + 1) / 2; // 0 far .. 1 near
  let scale = (0.25 + 0.75 * p) * (0.78 + 0.26 * depth) * (1 + 0.03 * beatPulse(t));
  let blur = m.z < 0 ? 1.2 + 3 * -m.z : 0;
  let opacity = Math.min(1, age * 6) * (m.z < 0 ? 0.85 : 1);
  if (t >= T.typing) opacity *= interpolate(t, [T.typing, T.typing + 0.5], [1, 0.5], clamp);
  if (t >= T.burst) {
    const b = Math.min(1, (t - T.burst) / 0.22);
    scale *= 1 + 0.4 * b;
    blur += 16 * b;
    opacity *= 1 - b;
  }
  if (opacity <= 0.01) return null;
  const isMe = m.from === 'me';
  const tilt = (m.x < 540 ? 1 : -1) * (10 - 8 * depth);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) perspective(900px) rotateY(${tilt}deg) rotateZ(${Math.sin(t * 0.9 + m.at) * 2.5}deg) scale(${scale})`,
        opacity,
        filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
      }}
    >
      <div
        style={{
          width: 'max-content',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: isMe ? '18px 24px' : '14px 22px 14px 14px',
          borderRadius: 36,
          [isMe ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 8,
          background: isMe ? 'linear-gradient(135deg, #2F86FF, #5AA8FF)' : 'rgba(20,22,32,0.6)',
          backdropFilter: isMe ? undefined : 'blur(14px) saturate(1.4)',
          border: isMe ? '1.5px solid rgba(255,255,255,0.35)' : '1.5px solid rgba(255,255,255,0.22)',
          boxShadow: isMe
            ? '0 0 38px rgba(60,140,255,0.75), 0 14px 34px rgba(0,0,0,0.3)'
            : '0 0 30px rgba(150,200,255,0.28), 0 14px 34px rgba(0,0,0,0.4)',
          color: '#fff',
          fontFamily: FONT,
          whiteSpace: 'nowrap',
        }}
      >
        {!isMe && <Avatar size={48} />}
        <span style={{ fontSize: 36, fontWeight: 600, lineHeight: 1.18, maxWidth: 300, whiteSpace: 'normal' }}>{m.text}</span>
        <span style={{ fontSize: 21, opacity: 0.72, display: 'flex', alignItems: 'center', gap: 3, alignSelf: 'flex-end' }}>
          {m.time}
          {isMe && <Ticks color="#C8F4FF" size={18} />}
        </span>
      </div>
    </div>
  );
};

/** Glowing streak from the phone to a freshly spawned bubble (Memoris-style). */
const SpawnStreak: React.FC<{ m: FloatMsg; t: number }> = ({ m, t }) => {
  const age = t - m.at;
  if (age < 0 || age > 0.5) return null;
  const sx = PHONE.x;
  const sy = PHONE.y - 80;
  const dist = Math.hypot(m.x - sx, m.y - sy);
  const ang = (Math.atan2(m.y - sy, m.x - sx) * 180) / Math.PI;
  const grow = Math.min(1, age / 0.16);
  const o = 1 - Math.max(0, (age - 0.16) / 0.34);
  return (
    <div
      style={{
        position: 'absolute',
        left: sx,
        top: sy,
        width: dist * grow,
        height: 12,
        transformOrigin: '0 50%',
        transform: `rotate(${ang}deg) translateY(-50%)`,
        borderRadius: 8,
        background: 'linear-gradient(90deg, rgba(120,200,255,0) 0%, rgba(120,200,255,0.9) 55%, #ffffff 100%)',
        boxShadow: '0 0 30px 8px rgba(80,160,255,0.6)',
        filter: 'blur(2px)',
        opacity: o,
        mixBlendMode: 'screen',
      }}
    />
  );
};

const BurstParticles: React.FC<{ t: number }> = ({ t }) => {
  const age = t - T.burst;
  if (age < 0 || age > 0.9) return null;
  return (
    <>
      {FLOAT_CHAT.flatMap((m, i) => {
        const { x, y } = bubbleState(m, T.burst);
        return Array.from({ length: 9 }, (_, k) => {
          const a = random(`a${i}-${k}`) * Math.PI * 2;
          const v = 260 + random(`v${i}-${k}`) * 380;
          const s = 10 + random(`s${i}-${k}`) * 26;
          const px = x + Math.cos(a) * v * age;
          const py = y + Math.sin(a) * v * age - 60 * age;
          const o = (1 - age / 0.9) * 0.9;
          const blue = m.from === 'me' || k % 3 === 0;
          return (
            <div
              key={`${i}-${k}`}
              style={{
                position: 'absolute',
                left: px - s / 2,
                top: py - s / 2,
                width: s,
                height: s,
                borderRadius: '50%',
                background: blue ? 'radial-gradient(circle, #ffffff, rgba(90,170,255,0.8) 45%, rgba(90,170,255,0) 70%)' : 'radial-gradient(circle, #ffffff, rgba(255,255,255,0.5) 45%, rgba(255,255,255,0) 70%)',
                opacity: o,
                filter: `blur(${1 + age * 5}px)`,
                mixBlendMode: 'screen',
              }}
            />
          );
        });
      })}
    </>
  );
};

/** Glass phone floating beside her face: header "X · online", mini chat log, typing dots. */
const Phone: React.FC<{ t: number }> = ({ t }) => {
  const age = t - T.phoneIn;
  if (age < 0) return null;
  const p = spring({ frame: age * FPS, fps: FPS, config: { damping: 13, stiffness: 105, mass: 0.9 } });
  const dim = interpolate(t, [21.9, 22.7], [1, 0.35], clamp);
  const sentAt = T.send + 0.5;
  const after = t >= sentAt;
  const log = FLOAT_CHAT.filter((m) => t >= m.at + 0.05).slice(-3);
  const typing = t >= PHONE_TYPING[0] && t < PHONE_TYPING[1];
  const glow = 0.35 + 0.4 * beatPulse(t);
  return (
    <div
      style={{
        position: 'absolute',
        left: PHONE.x,
        top: PHONE.y + 10 * Math.sin(t * 1.3),
        width: PHONE.w,
        height: PHONE.h,
        transform: `translate(-50%, -50%) perspective(1100px) rotateY(${-24 - (1 - p) * 55}deg) rotateZ(${5 + Math.sin(t * 0.8) * 1.5}deg) scale(${0.35 + 0.65 * p})`,
        opacity: Math.min(1, p * 1.6) * dim,
        filter: p < 0.98 ? `blur(${(1 - p) * 14}px)` : undefined,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 50,
          background: 'linear-gradient(160deg, rgba(110,130,190,0.5) 0%, rgba(40,46,80,0.55) 45%, rgba(16,18,32,0.7) 100%)',
          backdropFilter: 'blur(18px) saturate(1.5) brightness(1.15)',
          border: '2.5px solid rgba(190,225,255,0.7)',
          boxShadow: `0 30px 80px rgba(0,0,0,0.45), 0 0 70px rgba(90,170,255,${glow + 0.15}), inset 0 0 40px rgba(170,210,255,0.22), inset 2px 2px 0 rgba(255,255,255,0.35)`,
          overflow: 'hidden',
          fontFamily: FONT,
          color: '#fff',
        }}
      >
        <div style={{ position: 'absolute', top: 14, left: '50%', width: 92, height: 24, marginLeft: -46, borderRadius: 12, background: 'rgba(0,0,0,0.7)' }} />
        <div style={{ position: 'absolute', top: 54, left: 20, right: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatar size={54} />
          <div>
            <div style={{ fontSize: 28, fontWeight: 800 }}>X</div>
            <div style={{ fontSize: 16, fontWeight: 500, opacity: 0.8, display: 'flex', alignItems: 'center', gap: 6 }}>
              {!after && <span style={{ width: 9, height: 9, borderRadius: 5, background: '#3DFF8A', boxShadow: '0 0 8px #3DFF8A' }} />}
              {after ? PHONE_STATUS.after : typing ? 'mengetik…' : PHONE_STATUS.online}
            </div>
          </div>
        </div>
        <div style={{ position: 'absolute', top: 128, left: 0, right: 0, height: 1, background: 'rgba(255,255,255,0.15)' }} />
        <div style={{ position: 'absolute', left: 16, right: 16, bottom: 84, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {log.map((m) => (
            <div
              key={m.at}
              style={{
                alignSelf: m.from === 'me' ? 'flex-end' : 'flex-start',
                maxWidth: 230,
                padding: '9px 13px',
                borderRadius: 16,
                fontSize: 17,
                fontWeight: 600,
                background: m.from === 'me' ? 'linear-gradient(135deg, #2F86FF, #5AA8FF)' : 'rgba(255,255,255,0.14)',
              }}
            >
              {m.text}
            </div>
          ))}
          {after && (
            <div style={{ alignSelf: 'flex-end', maxWidth: 240, padding: '9px 13px', borderRadius: 16, fontSize: 17, fontWeight: 600, background: 'linear-gradient(135deg, #2F86FF, #4E9EFF)' }}>
              {TYPED_MESSAGE}
            </div>
          )}
          {typing && (
            <div style={{ alignSelf: 'flex-start', display: 'flex', gap: 6, padding: '12px 14px', borderRadius: 16, background: 'rgba(255,255,255,0.14)' }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ width: 9, height: 9, borderRadius: 5, background: '#fff', transform: `translateY(${Math.sin(t * 9 - i) * 4}px)` }} />
              ))}
            </div>
          )}
        </div>
        <div style={{ position: 'absolute', left: 16, right: 16, bottom: 22, height: 46, borderRadius: 23, background: 'rgba(255,255,255,0.12)', fontSize: 15, opacity: 0.6, display: 'flex', alignItems: 'center', paddingLeft: 16 }}>
          Ketik pesan
        </div>
      </div>
    </div>
  );
};

/** Glass message bar floating in front of her chest; types the goodbye and sends it into the phone. */
const InputBar: React.FC<{ t: number }> = ({ t }) => {
  const age = t - T.typing;
  if (age < 0 || t > T.send + 0.45) return null;
  const p = spring({ frame: age * FPS, fps: FPS, config: { damping: 13, stiffness: 140 } });
  const out = interpolate(t, [T.send + 0.12, T.send + 0.45], [0, 1], clamp);
  const typed = t >= T.send ? '' : TYPED_MESSAGE.slice(0, Math.max(0, Math.floor((t - 18.2) * 14.5)));
  const caretOn = Math.floor(t * 4) % 2 === 0;
  const press = t >= T.send ? 1 - 0.2 * Math.sin(Math.min(1, (t - T.send) / 0.2) * Math.PI) : 1;
  return (
    <div
      style={{
        position: 'absolute',
        left: INPUT_BAR.x,
        top: INPUT_BAR.y + (1 - p) * 90 + out * 70 + 8 * Math.sin(t * 1.5),
        width: 900,
        height: 118,
        transform: `translate(-50%, -50%) perspective(1000px) rotateX(14deg) scale(${0.82 + 0.18 * p})`,
        opacity: Math.min(1, p * 1.5) * (1 - out),
        borderRadius: 59,
        background: 'rgba(255,255,255,0.86)',
        backdropFilter: 'blur(14px)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.35), 0 0 50px rgba(150,200,255,0.45)',
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        padding: '0 14px 0 40px',
        fontFamily: FONT,
      }}
    >
      <div style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', fontSize: 38, fontWeight: 600, color: '#23252F' }}>
        {typed.length === 0 && t < 18.2 ? <span style={{ color: '#A3A7B5' }}>Ketik pesan…</span> : typed}
        {t < T.send && <span style={{ display: 'inline-block', width: 4, height: 46, marginLeft: 4, verticalAlign: 'middle', background: caretOn ? '#3F8DFF' : 'transparent' }} />}
      </div>
      <div
        style={{
          width: 92,
          height: 92,
          borderRadius: 46,
          background: 'linear-gradient(135deg, #5AA8FF, #1F6BFF)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${press})`,
          boxShadow: '0 0 30px rgba(70,150,255,0.8)',
        }}
      >
        <SendIcon size={46} />
      </div>
    </div>
  );
};

/** The goodbye bubble arcing from the bar into the phone. */
const SentFlight: React.FC<{ t: number }> = ({ t }) => {
  const u = (t - T.send - 0.05) / 0.6;
  if (u < 0 || u > 1) return null;
  const e = easeInOut(u);
  const p0 = { x: 560, y: 1350 };
  const c = { x: 1000, y: 1250 };
  const p1 = { x: PHONE.x, y: PHONE.y + 120 };
  const x = (1 - e) * (1 - e) * p0.x + 2 * (1 - e) * e * c.x + e * e * p1.x;
  const y = (1 - e) * (1 - e) * p0.y + 2 * (1 - e) * e * c.y + e * e * p1.y;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${lerp(1, 0.32, e)}) rotate(${-8 * e}deg)`,
        opacity: u < 0.85 ? 1 : (1 - u) / 0.15,
        padding: '20px 28px',
        borderRadius: 36,
        borderBottomRightRadius: 8,
        background: 'linear-gradient(135deg, #2F86FF, #4E9EFF)',
        boxShadow: '0 0 50px rgba(80,160,255,0.9)',
        color: '#fff',
        fontFamily: FONT,
        fontSize: 40,
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      {TYPED_MESSAGE}
    </div>
  );
};

/** Huge outline "X" turning slowly behind her (behind layer). */
const GiantX: React.FC<{ t: number }> = ({ t }) => {
  if (t < GIANT_X.from || t >= GIANT_X.to) return null;
  const inK = interpolate(t, [GIANT_X.from, GIANT_X.from + 0.8], [0, 1], clamp);
  const outK = interpolate(t, [GIANT_X.to - 0.3, GIANT_X.to], [1, 0], clamp);
  const pulse = beatPulse(t);
  return (
    <div
      style={{
        position: 'absolute',
        left: -400,
        right: -400,
        top: GIANT_X.y,
        textAlign: 'center',
        transform: `translateY(-50%) rotate(${-8 + (t - GIANT_X.from) * 1.6}deg) scale(${1.15 - 0.15 * inK + 0.02 * pulse})`,
        fontFamily: FONT,
        fontWeight: 900,
        fontSize: GIANT_X.size,
        lineHeight: 1,
        color: 'transparent',
        WebkitTextStroke: '6px rgba(255,255,255,0.75)',
        textShadow: '0 0 40px rgba(140,190,255,0.5)',
        opacity: (0.22 + 0.12 * pulse) * inK * outK,
      }}
    >
      X
    </div>
  );
};

export const FloatingBehind: React.FC<{ offset: number }> = ({ offset }) => {
  const t = (useCurrentFrame() + offset) / FPS;
  return (
    <>
      <GiantX t={t} />
      {FLOAT_CHAT.filter((m) => m.z < 0).map((m) => (
        <Bubble key={m.at} m={m} t={t} />
      ))}
    </>
  );
};

export const FloatingFront: React.FC<{ offset: number }> = ({ offset }) => {
  const t = (useCurrentFrame() + offset) / FPS;
  return (
    <>
      <Phone t={t} />
      {FLOAT_CHAT.map((m) => (
        <SpawnStreak key={`s${m.at}`} m={m} t={t} />
      ))}
      {FLOAT_CHAT.filter((m) => m.z >= 0).map((m) => (
        <Bubble key={m.at} m={m} t={t} />
      ))}
      <InputBar t={t} />
      <SentFlight t={t} />
      <BurstParticles t={t} />
    </>
  );
};
