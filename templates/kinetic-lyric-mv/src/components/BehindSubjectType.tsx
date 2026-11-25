import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { LYRIC_CUES, POST_CHORUS_HITS } from '../data/lyrics';
import { CameraState } from './CameraRig';

const DISPLAY_KR = '"Black Han Sans", "Noto Sans KR", sans-serif';
const DISPLAY_EN = '"Montserrat", sans-serif';

export const BehindSubjectType: React.FC<{ cam: CameraState }> = ({ cam }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;

  // Post-chorus depth mode (39.98 - 46.85 when mode === 'depth')
  const postHit = POST_CHORUS_HITS.find((h) => time >= h.start && time <= h.end);
  if (postHit && postHit.mode === 'depth') {
    const localF = Math.max(0, frame - Math.round(postHit.start * fps));
    const pop = spring({ frame: localF, fps, config: { damping: 12, stiffness: 230, mass: 0.55 } });
    const glow = `0 0 36px rgba(255,255,255,0.45), 0 0 90px rgba(155,195,255,0.28)`;
    const slide = interpolate(pop, [0, 1], [65, 0]);
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            fontFamily: DISPLAY_EN,
            fontWeight: 900,
            fontSize: 205,
            lineHeight: 0.9,
            letterSpacing: '0.26em',
            color: 'rgba(255,255,255,0.9)',
            textShadow: glow,
            transform: `translate(${-slide}px, -210px) scale(${1 + cam.pulse * 0.08}) rotate(-3deg)`,
            whiteSpace: 'nowrap',
          }}
        >
          PA  PA
        </div>
        <div
          style={{
            fontFamily: DISPLAY_EN,
            fontWeight: 900,
            fontStyle: 'italic',
            fontSize: 215,
            lineHeight: 0.9,
            letterSpacing: '0.22em',
            color: 'rgba(215, 232, 255, 0.78)',
            textShadow: glow,
            transform: `translate(${slide}px, -130px) scale(${1 + cam.pulse * 0.08}) rotate(-3deg)`,
            whiteSpace: 'nowrap',
          }}
        >
          PA  PAM
        </div>
      </div>
    );
  }

  const cue = LYRIC_CUES.find((c) => time >= c.start && time <= c.end);
  if (!cue || cue.cutaway) return null;

  const localF = Math.max(0, frame - Math.round(cue.start * fps));
  const enter = spring({ frame: localF, fps, config: { damping: 16, stiffness: 155, mass: 0.7 } });
  const exit = interpolate(time, [cue.end - 0.16, cue.end], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(enter, exit);
  const progress = interpolate(time, [cue.start, cue.end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Signature 3-row kinetic marquee stack behind Sua on "너만 너만 보이는 걸까"
  if (cue.bgMotion === 'marquee-stack') {
    const shift = interpolate(progress, [0, 1], [-90, 90]);
    const rows = [
      { y: 310, dir: 1, alpha: 0.92, size: 225 },
      { y: 535, dir: -1, alpha: 0.58, size: 245 },
      { y: 785, dir: 1, alpha: 0.84, size: 225 },
    ];
    return (
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity, overflow: 'hidden' }}>
        {rows.map((r, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              top: r.y,
              left: -180,
              right: -180,
              textAlign: 'center',
              fontFamily: DISPLAY_KR,
              fontSize: r.size,
              lineHeight: 0.9,
              letterSpacing: '0.06em',
              color: `rgba(255, 255, 255, ${r.alpha})`,
              textShadow: '0 0 38px rgba(180, 210, 255, 0.35)',
              transform: `translateX(${shift * r.dir}px) scale(${1 + cam.pulse * 0.05})`,
              whiteSpace: 'nowrap',
            }}
          >
            {cue.bgWord} &nbsp; {cue.bgWord} &nbsp; {cue.bgWord}
          </div>
        ))}
      </div>
    );
  }

  // Standard architectural behind-subject word: wide spread so both sides peek around Sua's silhouette
  const isEnglish = /^[A-Za-z0-9.\s]+$/.test(cue.bgWord);
  const fontFamily = isEnglish ? DISPLAY_EN : DISPLAY_KR;
  const baseFontSize = isEnglish ? (cue.bgWord.length > 6 ? 195 : 250) : cue.bgWord.length > 3 ? 205 : 275;

  let translateX = 0;
  let translateY = 0;
  let scale = 1;
  let rotate = 0;
  let letterSpacing = isEnglish ? '0.22em' : '0.28em';
  let blur = 0;

  switch (cue.bgMotion) {
    case 'slam':
      scale = interpolate(enter, [0, 1], [1.45, 1.0]) + cam.pulse * 0.05;
      blur = interpolate(enter, [0, 0.5, 1], [14, 2, 0]);
      rotate = -4;
      break;
    case 'drift-apart':
      letterSpacing = `${interpolate(progress, [0, 1], [0.18, 0.52])}em`;
      scale = interpolate(progress, [0, 1], [0.96, 1.1]);
      blur = interpolate(progress, [0, 0.7, 1], [0, 1.5, 5]);
      break;
    case 'diagonal-sweep':
      translateX = interpolate(progress, [0, 1], [-80, 80]);
      translateY = interpolate(progress, [0, 1], [35, -35]);
      rotate = -7;
      scale = 1.04 + cam.pulse * 0.03;
      break;
    case 'pulse-giant':
      scale = 1.04 + cam.pulse * 0.11;
      rotate = 3;
      break;
    case 'zoom-slow':
    default:
      scale = interpolate(progress, [0, 1], [0.95, 1.1]);
      letterSpacing = `${interpolate(progress, [0, 1], [0.22, 0.34])}em`;
      break;
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          marginTop: -610,
          fontFamily,
          fontWeight: 900,
          fontSize: baseFontSize,
          lineHeight: 0.9,
          letterSpacing,
          color: 'rgba(255, 255, 255, 0.88)',
          textShadow:
            '0 0 32px rgba(255, 255, 255, 0.38), 0 0 84px rgba(165, 200, 255, 0.26)',
          filter: blur > 0.2 ? `blur(${blur}px)` : undefined,
          transform: `translate(${translateX}px, ${translateY}px) scale(${scale}) rotate(${rotate}deg)`,
          whiteSpace: 'nowrap',
        }}
      >
        {cue.bgWord}
      </div>
    </div>
  );
};
