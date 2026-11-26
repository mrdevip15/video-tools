import React from 'react';
import {
  AbsoluteFill, Audio, cancelRender, continueRender, delayRender, interpolate, Loop,
  OffthreadVideo, Sequence, staticFile, useCurrentFrame,
} from 'remotion';
import { GraphicLayer } from './graphics';
import { byId, captions, durationInFrames, effects, frames, graphics, shots } from './timeline';

const fontHandle = delayRender('Loading the vlog display font');
new FontFace('Alegreya Vlog', `url("${staticFile('AlegreyaSans-Black.ttf')}")`)
  .load()
  .then((font) => { document.fonts.add(font); continueRender(fontHandle); })
  .catch(cancelRender);

const levels: Record<string, number> = { talk: 0.19, walk: 0.5, meal: 0.34, arcade: 0.31, night: 0.49, silence: 0 };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const effectDurations: Record<string, number> = {
  bonk: 0.36, coin: 0.48, page: 0.55, pencil: 0.45, plop: 0.27,
  pop: 0.21, squeak: 0.37, tap: 0.16, ting: 0.54,
};

function Music({ file, start, end, bpm, scale }: {
  file: string; start: number; end: number; bpm: number; scale: number;
}) {
  const local = useCurrentFrame();
  const frame = start + local;
  const i = shots.findLastIndex((shot) => shot.from <= frame);
  const shot = shots[i];
  const previous = shots[i - 1] ?? shot;
  const duck = interpolate(frame - shot.from, [0, 12], [levels[previous.mood], levels[shot.mood]], clamp);
  const fade = interpolate(local, [0, 21, end - start - 22, end - start - 1], [0, 1, 1, 0], clamp);
  const loop = Math.floor(64 * 60 * 30 / bpm);
  return (
    <Loop durationInFrames={loop}>
      <Audio src={staticFile(`audio/${file}.wav`)} volume={duck * fade * scale} />
    </Loop>
  );
}

function Caption({ text }: { text: string }) {
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 47 }}>
      <span style={{
        maxWidth: 1080, textAlign: 'center', textWrap: 'balance', color: '#fff8ec', background: '#201a29ed',
        font: '700 32px/1.18 "Segoe UI", Arial, sans-serif', padding: '7px 16px 10px', borderRadius: 10,
      }}>{text}</span>
    </AbsoluteFill>
  );
}

export function Vlog() {
  const music = [
    { file: 'day', start: frames(4.9), end: byId['arcade-comment'].from - frames(0.28), bpm: 103, scale: 0.88 },
    { file: 'evening', start: byId.platform.from + frames(0.55), end: durationInFrames - frames(0.64), bpm: 88, scale: 0.87 },
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: '#272138', overflow: 'hidden' }}>
      {shots.map((shot) => (
        <Sequence key={shot.id} name={shot.id} from={shot.from} durationInFrames={shot.duration} premountFor={12}>
          <OffthreadVideo src={staticFile(`shots/${shot.id}.mp4`)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </Sequence>
      ))}
      {music.map((bed) => (
        <Sequence key={bed.file} name={`Musik · ${bed.file}`} from={bed.start} durationInFrames={bed.end - bed.start}>
          <Music {...bed} />
        </Sequence>
      ))}
      {effects.map(([id, offset, file, volume]) => (
        <Sequence key={id + file} name={`SFX · ${file}`} from={byId[id].from + frames(offset)}
          durationInFrames={Math.ceil(effectDurations[file] * 30)}>
          <Audio src={staticFile(`audio/${file}.wav`)} volume={volume} />
        </Sequence>
      ))}
      {graphics.map(([id, offset, seconds, kind, text = '']) => (
        <Sequence key={id + kind} name={text || kind} from={byId[id].from + frames(offset)} durationInFrames={frames(seconds)}>
          <GraphicLayer kind={kind} text={text} duration={frames(seconds)} />
        </Sequence>
      ))}
      {captions.map(([id, start, end, text]) => {
        const shot = byId[id];
        return (
          <Sequence key={id + start} name={text} from={shot.from + frames(start) - shot.sourceIn}
            durationInFrames={frames(end) - frames(start)}>
            <Caption text={text} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}
