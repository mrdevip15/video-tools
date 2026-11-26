import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

const cream = '#fff5df';
const ink = '#272138';
const yellow = '#ffe388';
const pink = '#ffaaca';
const lilac = '#ded1ff';
const display = '"Alegreya Vlog", "Arial Black", sans-serif';
const marker = '"Segoe Print", "Comic Sans MS", cursive';
const position = (left: number, top: number): React.CSSProperties => ({ position: 'absolute', left, top });
const shadow = '0 4px 12px #17102450';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export function Doodle({ name, x, y, width, rotate = 0, reveal = 1, flip = false }: {
  name: string; x: number; y: number; width: number; rotate?: number; reveal?: number; flip?: boolean;
}) {
  return (
    <Img src={staticFile('doodles/' + name + '.png')} style={{
      ...position(x, y), width, height: 'auto', transform: `rotate(${rotate}deg) scaleX(${flip ? -1 : 1})`,
      clipPath: `inset(0 ${100 - reveal * 100}% 0 0)`, filter: 'drop-shadow(0 3px 1px #20182c38)',
    }} />
  );
}

function Label({ text, x, y, fill = cream, rotate = -3, size = 38 }: {
  text: string; x: number; y: number; fill?: string; rotate?: number; size?: number;
}) {
  return (
    <div style={{
      ...position(x, y), font: `bold ${size}px/1.23 ${marker}`, color: ink, background: fill,
      border: `3px solid ${ink}`, borderRadius: '9px 12px 7px 10px', padding: '8px 19px 11px',
      whiteSpace: 'nowrap', transform: `rotate(${rotate}deg)`, boxShadow: shadow,
    }}>{text}</div>
  );
}

function Headline({ text, opening }: { text: string; opening: boolean }) {
  if (opening) {
    return (
      <div style={{
        ...position(70, 118), background: yellow, color: ink, padding: '10px 25px 14px',
        font: `96px/.92 ${display}`, letterSpacing: '-.035em', border: `5px solid ${ink}`,
        borderRadius: '8px 12px 6px 16px', transform: 'rotate(-7deg)', boxShadow: '5px 7px 0 #272138',
      }}>{text}</div>
    );
  }
  return (
    <div style={{ ...position(77, 250), width: 480, transform: 'rotate(-5deg)' }}>
      <div style={{
        display: 'inline-block', background: pink, color: ink, padding: '5px 16px 8px',
        font: `bold 33px/1.06 ${marker}`, border: `3px solid ${ink}`, borderRadius: 7,
        boxShadow: shadow, marginLeft: 9, marginBottom: 7,
      }}>Day 2</div>
      <div style={{
        background: cream, width: 'fit-content', color: ink, padding: '20px 24px 25px',
        font: `72px/.89 ${display}`, whiteSpace: 'pre-line', letterSpacing: '-.025em',
        border: `4px solid ${ink}`, borderRadius: '9px 16px 13px 8px', boxShadow: '5px 7px 0 #272138',
      }}>{text}</div>
    </div>
  );
}

export function GraphicLayer({ kind, text, duration }: { kind: string; text: string; duration: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const intro = spring({ frame, fps, config: { damping: 14, stiffness: 170, mass: 0.6 } });
  const reveal = interpolate(frame, [0, 12], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const opacity = interpolate(frame, [0, 3, duration - 8, duration - 1], [0, 1, 1, 0], clamp);
  const motion = Math.sin(frame / 6) * 3.5;
  const scenes: Record<string, React.ReactNode> = {
    teaser: <>
      <Headline text={text} opening />
      <Doodle name="focus" x={558} y={272} width={421} reveal={reveal} rotate={-7} />
    </>,
    title: <Headline text={text} opening={false} />,
    glasses: <Doodle name="glasses" x={512} y={115} width={193} rotate={-11} />,
    location: <Label text={text} x={77} y={92} fill={lilac} size={35} />,
    tracks: <>
      <Doodle name="feet" x={640} y={text ? 534 : 460} width={292} reveal={reveal} rotate={-10} />
      {text && <Label text={text} x={72} y={102} fill={lilac} size={35} />}
    </>,
    spark: <Doodle name="spark" x={795} y={105 + motion} width={226} rotate={11} />,
    notes: <>
      <Doodle name="notes" x={774} y={96 + motion} width={212} rotate={-6} />
      <Label text={text} x={744} y={283} fill={lilac} rotate={4} size={31} />
    </>,
    food: <Label text={text} x={743} y={340} fill={cream} rotate={4} />,
    steam: <Doodle name="steam" x={359} y={104 + motion} width={268} reveal={reveal} rotate={-8} />,
    arcade: <Label text={text} x={75} y={104} fill={pink} size={37} />,
    tension: <Doodle name="tension" x={556} y={355 + motion} width={370} rotate={-4} reveal={reveal} />,
    bonk: <>
      <Doodle name="impact" x={846} y={136} width={245} rotate={9} />
      <div style={{ ...position(887, 208), color: ink, font: `52px/1 ${display}`, transform: 'rotate(1deg)' }}>bonk!</div>
    </>,
    speech: <>
      <Doodle name="bubble" x={116} y={158} width={442} rotate={-2} flip />
      <div style={{ ...position(143, 192), width: 385, textAlign: 'center', transform: 'rotate(-2deg)',
        font: `bold 30px/1.2 ${marker}`, color: ink }}>{text}</div>
    </>,
    tear: <Doodle name="tear" x={800} y={247 + frame * 1.25} width={63} rotate={12} />,
    night: <>
      <Doodle name="night" x={918} y={94 + motion} width={195} />
      <Label text={text} x={817} y={211} fill={lilac} rotate={4} size={31} />
    </>,
    question: <Doodle name="question" x={1040} y={98 + motion} width={88} rotate={13} />,
    end: <>
      <Doodle name="book" x={822} y={417 + motion} width={198} rotate={9} />
      <Label text={text} x={654} y={527} fill={cream} rotate={-4} size={36} />
    </>,
  };
  return (
    <AbsoluteFill style={{ opacity, transform: `translateY(${(1 - intro) * 24}px) scale(${0.975 + intro * 0.025})` }}>
      {scenes[kind]}
    </AbsoluteFill>
  );
}
