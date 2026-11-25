import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { LYRIC_CUES, LyricCue, POST_CHORUS_HITS, PostChorusHit } from '../data/lyrics';
import { CameraState } from './CameraRig';

const SANS_KR = '"Noto Sans KR", sans-serif';
const DISPLAY_KR = '"Black Han Sans", "Noto Sans KR", sans-serif';
const SERIF_KR = '"Song Myung", "Noto Sans KR", serif';
const MONTSERRAT = '"Montserrat", sans-serif';

const DEEP_GLOW =
  '0 0 18px rgba(255, 255, 255, 0.52), 0 0 44px rgba(170, 205, 255, 0.28), 0 4px 18px rgba(0, 0, 0, 0.65)';
const CRIMSON_GLOW =
  '0 0 22px rgba(255, 86, 102, 0.65), 0 0 54px rgba(255, 55, 78, 0.35), 0 4px 18px rgba(0, 0, 0, 0.7)';

export const KineticLyrics: React.FC<{ cam: CameraState }> = ({ cam }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;

  // Climax full-screen typographic smash (37.36 - 39.98)
  if (time >= 37.36 && time <= 39.98) {
    return <ClimaxCutaway time={time} frame={frame} fps={fps} pulse={cam.pulse} />;
  }

  // Post-chorus hits (39.98 - 46.85)
  const postHit = POST_CHORUS_HITS.find((h) => time >= h.start && time <= h.end);
  if (postHit) {
    return <PostChorusKinetic hit={postHit} time={time} frame={frame} fps={fps} pulse={cam.pulse} />;
  }

  // Clean glowing finale on black (46.85 - 48.43)
  if (time > 46.85) {
    return <CleanFinale time={time} frame={frame} fps={fps} />;
  }

  const cue = LYRIC_CUES.find((c) => time >= c.start && time <= c.end);
  if (!cue || cue.cutaway) return null;

  return <ForegroundCue cue={cue} time={time} frame={frame} fps={fps} cam={cam} />;
};

const ForegroundCue: React.FC<{
  cue: LyricCue;
  time: number;
  frame: number;
  fps: number;
  cam: CameraState;
}> = ({ cue, time, frame, fps, cam }) => {
  const startF = Math.round(cue.start * fps);
  const localF = Math.max(0, frame - startF);

  const enter = spring({
    frame: localF,
    fps,
    config: { damping: 14, stiffness: 185, mass: 0.65 },
  });

  const exitProgress = interpolate(time, [cue.end - 0.18, cue.end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const blurIn = interpolate(enter, [0, 0.65, 1], [10, 1.5, 0]);
  const blurOut = exitProgress * 10;
  const opacity = Math.min(enter, 1 - exitProgress);

  // Dynamic spatial anchor (keeps eyes/mouth clear & stays inside phone safe zones)
  let containerStyle: React.CSSProperties = {
    position: 'absolute',
    left: 72,
    right: 72,
    display: 'flex',
    flexDirection: 'column',
  };

  let align: 'left' | 'center' | 'right' = 'left';
  if (cue.fgLayout === 'upper-left') {
    containerStyle = { ...containerStyle, top: 220, alignItems: 'flex-start', textAlign: 'left' };
    align = 'left';
  } else if (cue.fgLayout === 'upper-center') {
    containerStyle = { ...containerStyle, top: 215, alignItems: 'center', textAlign: 'center' };
    align = 'center';
  } else if ((cue.fgLayout as string) === 'upper-right') {
    containerStyle = { ...containerStyle, top: 230, alignItems: 'flex-end', textAlign: 'right' };
    align = 'right';
  } else if (cue.fgLayout === 'lower-left') {
    containerStyle = { ...containerStyle, top: 1210, alignItems: 'flex-start', textAlign: 'left' };
    align = 'left';
  } else if (cue.fgLayout === 'lower-right') {
    containerStyle = { ...containerStyle, top: 1220, alignItems: 'flex-end', textAlign: 'right' };
    align = 'right';
  } else if (cue.fgLayout === 'diagonal-cascade') {
    containerStyle = {
      ...containerStyle,
      top: 1185,
      alignItems: 'flex-start',
      textAlign: 'left',
      transform: 'rotate(-2deg)',
    };
    align = 'left';
  } else {
    // center-split
    containerStyle = { ...containerStyle, top: 1190, alignItems: 'center', textAlign: 'center' };
    align = 'center';
  }

  const isEnglishLine = /^[A-Za-z0-9\s.,!?']+$/.test(cue.hangul);
  const trackingEntry = interpolate(enter, [0, 1], [0.28, 0.02]);

  return (
    <div
      style={{
        ...containerStyle,
        opacity,
        filter: `blur(${blurIn + blurOut}px)`,
        transform: `${containerStyle.transform ?? ''} translateY(${interpolate(
          enter,
          [0, 1],
          [26, 0],
        ) - exitProgress * 18}px) scale(${interpolate(enter, [0, 1], [1.08, 1])})`,
      }}
    >
      {/* Kinetic word-by-word line */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent:
            align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center',
          gap: '8px 18px',
          maxWidth: 860,
        }}
      >
        {cue.words.map((w, idx) => {
          const wStartF = Math.round(w.start * fps);
          const wLocal = Math.max(0, frame - wStartF);
          const reached = time >= w.start;
          const active = time >= w.start && time <= w.end;

          const wPop = spring({
            frame: wLocal,
            fps,
            config: { damping: 11, stiffness: 240, mass: 0.55 },
          });

          const isCrimson = w.emphasis === 'crimson';
          const isIce = w.emphasis === 'ice';
          const isVanish = w.emphasis === 'vanish' && reached;
          const isStretch = w.emphasis === 'stretch' && reached;
          const isTremor = w.emphasis === 'tremor' && active;

          const vanishFade = isVanish
            ? interpolate(time, [w.start, w.start + 0.65, w.end], [1, 0.45, 0.25], {
                extrapolateClamp: true,
              } as never)
            : 1;
          const vanishBlur = isVanish
            ? interpolate(time, [w.start, w.start + 0.65], [0, 4], { extrapolateRight: 'clamp' })
            : 0;

          const stretchTrack = isStretch
            ? interpolate(time, [w.start, w.end], [0.02, 0.34], { extrapolateRight: 'clamp' })
            : trackingEntry;

          const tremorX = isTremor ? Math.sin(frame * 2.5) * 4.5 : 0;
          const tremorY = isTremor ? Math.cos(frame * 3.1) * 2.5 : 0;

          const fontSize = isEnglishLine
            ? w.emphasis === 'crimson'
              ? 82
              : 66
            : w.emphasis === 'pop' || isCrimson
              ? 76
              : 62;

          const fontFamily = isEnglishLine
            ? MONTSERRAT
            : w.emphasis === 'pop'
              ? DISPLAY_KR
              : cue.id >= 6 && cue.id <= 7
                ? SERIF_KR
                : SANS_KR;

          const color = !reached
            ? 'rgba(255, 255, 255, 0.34)'
            : isCrimson
              ? '#FF5768'
              : isIce
                ? '#C6E2FF'
                : '#FFFFFF';

          const overshootScale = reached
            ? interpolate(wPop, [0, 0.55, 1], [0.78, 1.14, 1.0]) + (active ? cam.pulse * 0.035 : 0)
            : 0.94;

          return (
            <span
              key={idx}
              style={{
                display: 'inline-block',
                fontFamily,
                fontWeight: isEnglishLine ? 800 : w.emphasis === 'pop' ? 400 : 700,
                fontStyle: isEnglishLine && isCrimson ? 'italic' : 'normal',
                fontSize,
                lineHeight: 1.12,
                letterSpacing: `${stretchTrack}em`,
                color,
                opacity: reached ? vanishFade : 0.42,
                filter: vanishBlur > 0 ? `blur(${vanishBlur}px)` : undefined,
                textShadow: reached ? (isCrimson ? CRIMSON_GLOW : DEEP_GLOW) : 'none',
                transform: `translate(${tremorX}px, ${
                  (reached ? interpolate(wPop, [0, 1], [16, 0]) : 8) + tremorY
                }px) scale(${overshootScale})`,
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>

      {/* Integrated airy Romanization + Indonesian translation */}
      <div
        style={{
          marginTop: 14,
          display: 'flex',
          flexDirection: 'column',
          alignItems:
            align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center',
          gap: 5,
          maxWidth: 820,
        }}
      >
        <div
          style={{
            fontFamily: MONTSERRAT,
            fontWeight: 300,
            fontSize: 22,
            letterSpacing: '0.12em',
            color: 'rgba(218, 232, 255, 0.72)',
            textShadow: '0 2px 12px rgba(0,0,0,0.85)',
          }}
        >
          {cue.romanization}
        </div>
        <div
          style={{
            fontFamily: MONTSERRAT,
            fontWeight: 600,
            fontSize: 32,
            lineHeight: 1.25,
            color: 'rgba(255, 255, 255, 0.94)',
            textShadow: '0 0 18px rgba(255,255,255,0.28), 0 3px 16px rgba(0,0,0,0.9)',
          }}
        >
          {cue.indo}
        </div>
      </div>
    </div>
  );
};

const ClimaxCutaway: React.FC<{
  time: number;
  frame: number;
  fps: number;
  pulse: number;
}> = ({ time, frame, fps, pulse }) => {
  // Phase A (37.36 - 38.70): Full-screen 3D perspective slam: GONNA / BLOCK / YOU
  if (time < 38.7) {
    const isFlash = time < 37.46; // 3-frame off-white impact invert flash
    const bg = isFlash ? '#F3F2EE' : '#050609';
    const fg = isFlash ? '#050609' : '#FFFFFF';

    const gSpring = spring({
      frame: Math.max(0, frame - Math.round(37.36 * fps)),
      fps,
      config: { damping: 11, stiffness: 250, mass: 0.5 },
    });
    const bSpring = spring({
      frame: Math.max(0, frame - Math.round(37.68 * fps)),
      fps,
      config: { damping: 10, stiffness: 270, mass: 0.5 },
    });
    const ySpring = spring({
      frame: Math.max(0, frame - Math.round(38.18 * fps)),
      fps,
      config: { damping: 11, stiffness: 250, mass: 0.5 },
    });

    const showBlock = time >= 37.68;
    const showYou = time >= 38.18;
    const slashW = interpolate(time, [37.82, 38.28], [0, 108], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: bg,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          perspective: 900,
        }}
      >
        <div
          style={{
            fontFamily: MONTSERRAT,
            fontWeight: 800,
            fontSize: 96,
            letterSpacing: '0.18em',
            color: fg,
            textShadow: isFlash ? 'none' : DEEP_GLOW,
            transform: `translateZ(0) rotateX(${interpolate(gSpring, [0, 1], [35, 0])}deg) scale(${interpolate(
              gSpring,
              [0, 1],
              [1.8, 1],
            )})`,
          }}
        >
          GONNA
        </div>

        {showBlock && (
          <div
            style={{
              position: 'relative',
              marginTop: 12,
              fontFamily: MONTSERRAT,
              fontWeight: 900,
              fontStyle: 'italic',
              fontSize: 215,
              lineHeight: 0.9,
              letterSpacing: '-0.03em',
              color: fg,
              textShadow: isFlash ? 'none' : DEEP_GLOW,
              transform: `rotateX(${interpolate(bSpring, [0, 1], [-40, 0])}deg) scale(${
                interpolate(bSpring, [0, 1], [2.1, 1]) + pulse * 0.04
              })`,
            }}
          >
            BLOCK
            <div
              style={{
                position: 'absolute',
                left: '-4%',
                top: '52%',
                width: `${slashW}%`,
                height: 14,
                backgroundColor: '#FF465A',
                boxShadow: '0 0 24px rgba(255, 70, 90, 0.9)',
                transform: 'rotate(-3deg)',
              }}
            />
          </div>
        )}

        {showYou && (
          <div
            style={{
              marginTop: 14,
              fontFamily: MONTSERRAT,
              fontWeight: 300,
              fontSize: 112,
              letterSpacing: '0.32em',
              color: isFlash ? '#050609' : '#C6E2FF',
              textShadow: isFlash ? 'none' : DEEP_GLOW,
              transform: `scale(${interpolate(ySpring, [0, 1], [1.6, 1])})`,
            }}
          >
            YOU
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            bottom: 360,
            fontFamily: MONTSERRAT,
            fontWeight: 500,
            fontSize: 30,
            letterSpacing: '0.06em',
            color: isFlash ? '#050609' : 'rgba(255,255,255,0.75)',
          }}
        >
          Kan kublokir kamu
        </div>
      </div>
    );
  }

  // Phase B (38.70 - 39.46): Literal Lights-Out Blackout — 불을 꺼
  if (time < 39.46) {
    const lSpring = spring({
      frame: Math.max(0, frame - Math.round(38.7 * fps)),
      fps,
      config: { damping: 16, stiffness: 160, mass: 0.8 },
    });
    const track = interpolate(time, [38.7, 39.46], [0.22, 0.04]);
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: '#020204',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontFamily: SERIF_KR,
            fontWeight: 400,
            fontSize: 158,
            letterSpacing: `${track}em`,
            color: '#FFFFFF',
            textShadow:
              '0 0 32px rgba(255,255,255,0.78), 0 0 85px rgba(175,210,255,0.42)',
            transform: `scale(${interpolate(lSpring, [0, 1], [1.22, 1])})`,
            filter: `blur(${interpolate(lSpring, [0, 1], [12, 0])}px)`,
          }}
        >
          불을 꺼
        </div>
        <div
          style={{
            marginTop: 26,
            fontFamily: MONTSERRAT,
            fontWeight: 300,
            fontSize: 28,
            letterSpacing: '0.18em',
            color: 'rgba(210, 228, 255, 0.72)',
          }}
        >
          bureul kkeo · matikan lampu
        </div>
      </div>
    );
  }

  // Phase C (39.46 - 39.98): To. X punch out of darkness
  const xSpring = spring({
    frame: Math.max(0, frame - Math.round(39.46 * fps)),
    fps,
    config: { damping: 11, stiffness: 230, mass: 0.6 },
  });
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: '#020204',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          fontFamily: MONTSERRAT,
          fontWeight: 900,
          fontStyle: 'italic',
          fontSize: 215,
          letterSpacing: '-0.02em',
          color: '#FFFFFF',
          textShadow: DEEP_GLOW,
          transform: `scale(${interpolate(xSpring, [0, 1], [0.65, 1.06])})`,
        }}
      >
        To.{' '}
        <span style={{ color: '#FF465A', textShadow: CRIMSON_GLOW }}>
          X
        </span>
      </div>
    </div>
  );
};

const PostChorusKinetic: React.FC<{
  hit: PostChorusHit;
  time: number;
  frame: number;
  fps: number;
  pulse: number;
}> = ({ hit, time, frame, fps, pulse }) => {
  const localF = Math.max(0, frame - Math.round(hit.start * fps));
  const pop = spring({
    frame: localF,
    fps,
    config: { damping: 12, stiffness: 260, mass: 0.5 },
  });

  // Flash cutaways on hits 2, 4, 6 (first ~10 frames full-screen kinetic, then smooth fade back to Sua)
  if (hit.mode === 'flash-dark' || hit.mode === 'flash-light') {
    const isLight = hit.mode === 'flash-light';
    const flashOpacity = interpolate(localF, [0, 8, 14], [1, 1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    return (
      <>
        {flashOpacity > 0.02 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: isLight ? '#F2F1ED' : '#050609',
              opacity: flashOpacity,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                fontFamily: MONTSERRAT,
                fontWeight: 900,
                fontStyle: 'italic',
                fontSize: 165,
                letterSpacing: '-0.03em',
                color: isLight ? '#050609' : '#FFFFFF',
                textShadow: isLight ? 'none' : DEEP_GLOW,
                transform: `scale(${interpolate(pop, [0, 1], [1.45, 1.0])})`,
              }}
            >
              PA·PA·<span style={{ color: '#FF465A' }}>PAM</span>
            </div>
          </div>
        )}
        <div
          style={{
            position: 'absolute',
            bottom: 340,
            left: 60,
            right: 60,
            textAlign: 'center',
            fontFamily: DISPLAY_KR,
            fontSize: 74,
            color: '#FFFFFF',
            textShadow: DEEP_GLOW,
            opacity: 1 - flashOpacity,
            transform: `scale(${1 + pulse * 0.08})`,
          }}
        >
          파 파 파 팜
        </div>
      </>
    );
  }

  // Depth mode foreground accent (giant PA-PA-PA-PAM is behind Sua)
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 335,
        left: 72,
        right: 72,
        display: 'flex',
        justifyContent: hit.id === 1 ? 'flex-start' : hit.id === 3 ? 'center' : 'flex-end',
        opacity: interpolate(time, [hit.end - 0.14, hit.end], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
      }}
    >
      <div
        style={{
          fontFamily: MONTSERRAT,
          fontWeight: 800,
          fontStyle: 'italic',
          fontSize: 58,
          letterSpacing: '0.16em',
          color: '#FFFFFF',
          textShadow: DEEP_GLOW,
          transform: `scale(${interpolate(pop, [0, 1], [0.85, 1]) + pulse * 0.06})`,
        }}
      >
        PA·PA·PA·<span style={{ color: '#FF465A' }}>PAM</span>
      </div>
    </div>
  );
};

const CleanFinale: React.FC<{ time: number; frame: number; fps: number }> = ({
  time,
  frame,
  fps,
}) => {
  const localF = Math.max(0, frame - Math.round(46.85 * fps));
  const reveal = spring({ frame: localF, fps, config: { damping: 18, stiffness: 120 } });
  const endFade = interpolate(time, [47.95, 48.43], [1, 0.72], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: reveal * endFade,
      }}
    >
      <div
        style={{
          fontFamily: MONTSERRAT,
          fontWeight: 900,
          fontStyle: 'italic',
          fontSize: 158,
          color: '#FFFFFF',
          textShadow: DEEP_GLOW,
          transform: `scale(${interpolate(reveal, [0, 1], [0.92, 1])})`,
        }}
      >
        To. <span style={{ color: '#FF465A', textShadow: CRIMSON_GLOW }}>X</span>
      </div>
    </div>
  );
};
