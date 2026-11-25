import React from 'react';
import {AbsoluteFill} from 'remotion';
import {edits} from '../timeline.mjs';
import {Credit, narrow, ramp, Shot, Song, Texture, useCut} from './scene';

const edit = edits.CutTheSignal;
const ink = '#0d1112';
const mint = '#c4f2df';
const red = '#ed5046';
const grades = [
  'contrast(1.2) saturate(.64)',
  'grayscale(1) contrast(1.26) brightness(.98)',
  'sepia(.35) saturate(1.3) contrast(1.26)',
];
const shots: [number, number, number][] = [
  [1003, 395, 1.23], [985, 325, 1.67], [960, 410, 1.9], [1040, 375, 1.48],
  [905, 530, 1.96], [1010, 460, 1.08], [940, 410, 1.57],
];

function Opening({frame}: {frame: number}) {
  const open = ramp(frame, 0, 19);
  const exit = ramp(frame, 60, 74);
  return (
    <>
      <Shot edit={edit} focus={[1010, 455]} zoom={1.07 + open * .1} filter={grades[0]}/>
      <AbsoluteFill style={{background: '#244d51', mixBlendMode: 'screen', opacity: .25}}/>
      <div style={{position: 'absolute', top: 895, left: -50, width: 1200, height: 640,
        transform: `translateX(${-1170 * exit}px) rotate(-9deg)`, background: red,
        clipPath: 'polygon(0 0,100% 4%,93% 96%,0 100%)'}}/>
      <div style={{position: 'absolute', top: 972, left: 108, color: ink, transform: `translateX(${-1150 * exit}px) rotate(-9deg)`,
        fontFamily: '"Alegreya Cut", "Arial Black", sans-serif', lineHeight: .81,
        letterSpacing: -10, fontSize: 190, whiteSpace: 'pre-line'}}>
        {'PUTUS\nPOLA.'}
      </div>
      <div style={{position: 'absolute', top: 1516, left: 124, width: 320 * open, height: 8,
        transform: `translateX(${-900 * exit}px) rotate(-9deg)`, background: mint}}/>
    </>
  );
}

function Slice({index, into}: {index: number; into: number}) {
  const [x, y, zoom] = shots[(index - 1) % shots.length];
  const snap = 1 - ramp(into, 0, 10);
  const split = index % 3 === 1;
  const color = index % 2 ? mint : red;
  return (
    <>
      <Shot edit={edit} focus={[x, y]} zoom={zoom + .13 * snap} filter={grades[index % 3]}/>
      {split && (
        <Shot edit={edit} focus={[x - 105, y + 125]} zoom={zoom + .44}
          filter={grades[(index + 1) % 3]} style={{clipPath: 'polygon(0 53%,100% 34%,100% 69%,0 87%)'}}/>
      )}
      <AbsoluteFill style={{background: color, opacity: split ? .14 : .08, mixBlendMode: 'color'}}/>
      <div style={{position: 'absolute', top: split ? 950 : 1200, left: -80, width: 1240,
        background: color, height: split ? 11 : 32 * snap, opacity: split ? .85 : .7,
        transform: `rotate(${split ? -17 : 8}deg) translateX(${(index % 2 ? 120 : -110) * snap}px)`}}/>
      {index % 5 === 0 && (
        <svg viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, width: 1080, height: 1920,
          opacity: .4 + .4 * snap}}>
          <path d="m840 1202 114 116m0-116-114 116" stroke={color} strokeWidth="24"/>
        </svg>
      )}
    </>
  );
}

export function CutTheSignal() {
  const {frame, index, into} = useCut(edit);
  const last = index === edit.cuts.length - 1;
  return (
    <AbsoluteFill style={{background: ink, overflow: 'hidden'}}>
      <Song edit={edit} tail={11}/>
      {index === 0 ? <Opening frame={frame}/> : !last ? <Slice index={index} into={into}/> : (
        <>
          <Shot edit={edit} focus={[991, 445]} zoom={1.17 - .08 * ramp(into, 0, 70)} filter={grades[0]}/>
          <AbsoluteFill style={{background: 'linear-gradient(transparent 45%, #0d1112 99%)'}}/>
          <div style={{position: 'absolute', left: 110, bottom: 420, color: mint, font: `800 62px ${narrow}`}}>
            Hening.
          </div>
          <Credit ink={mint}/>
        </>
      )}
      <Texture opacity={.25}/>
    </AbsoluteFill>
  );
}
