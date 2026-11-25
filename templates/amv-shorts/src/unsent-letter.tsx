import React from 'react';
import {AbsoluteFill} from 'remotion';
import {edits} from '../timeline.mjs';
import {Box, Credit, narrow, ramp, serif, Shot, Song, Texture, useCut} from './scene';

const edit = edits.UnsentLetter;
const paper = '#e8d8ba';
const wine = '#661e27';
const ink = '#372820';
const letter = '"Amatic Letter", "Segoe Print", cursive';
const photoPaper = '#f6ead2';
const print = 'contrast(1.12) saturate(.74) sepia(.18)';

function Photo({
  box, turn, focus, zoom, stamp = false,
}: {box: Box; turn: number; focus: [number, number]; zoom: number; stamp?: boolean}) {
  const [left, top, width, height] = box;
  return (
    <div style={{position: 'absolute', left, top, width, height, background: photoPaper,
      transform: `rotate(${turn}deg)`, boxShadow: '5px 12px 27px #23171151'}}>
      <Shot edit={edit} box={[21, 21, width - 42, height - 77]}
        focus={focus} zoom={zoom} filter={print}/>
      {stamp && <div style={{position: 'absolute', right: 29, bottom: 16, color: wine,
        font: `italic 29px ${serif}`}}>To. X</div>}
    </div>
  );
}

function Envelope({top, close = 0, opening = false}: {top: number; close?: number; opening?: boolean}) {
  return (
    <svg viewBox="0 0 1080 620" style={{position: 'absolute', left: 0, top, width: 1080, height: 620,
      filter: 'drop-shadow(0 12px 16px #2e16083d)'}}>
      <path d="M64 562V155l476-147 476 147v407z" fill={opening ? '#7f3434' : '#b87b65'} opacity={1 - close}/>
      <path d="M64 562V155l476 260 476-260v407z" fill="#dbc09a"/>
      <path d="M64 562l476-235 476 235z" fill="#eed6ac"/>
      <path d="M64 562l476-235 476 235M64 155l476 260 476-260" fill="none" stroke="#ab7e61" strokeWidth="3" opacity=".58"/>
      {close > 0 && <path d={`M64 154h952L540 ${154 + 257 * close}z`} fill="#ead0a3"
        stroke="#b18b66" strokeWidth="3"/>}
      {close > .55 && <g opacity={(close - .55) / .45}>
        <path d="M543 380c18-9 41 3 46 20 10 20-2 42-14 55-15 14-41 14-61 1-19-10-25-40-12-58 9-13 22-13 41-18z" fill={wine}/>
        <path d="m525 408 34 29m-1-30-33 31" stroke="#f0977c" strokeWidth="4" strokeLinecap="round"/>
      </g>}
    </svg>
  );
}

function FoldMarks() {
  return (
    <svg viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, width: 1080, height: 1920, opacity: .48}}>
      <path d="M-80 586Q300 632 1120 497M-40 1470q475-120 1200-38" fill="none" stroke="#b69a76" strokeWidth="3"/>
      <path d="M-80 591Q300 637 1120 502M-40 1475q475-120 1200-38" fill="none" stroke="#fff1d1" strokeWidth="2"/>
    </svg>
  );
}

function FirstPage({frame}: {frame: number}) {
  const slide = ramp(frame, 0, 45);
  return (
    <>
      <Envelope opening top={795}/>
      <Photo box={[160 + 18 * slide, 402 - 80 * slide, 735, 816]}
        turn={-5 + 2 * slide} zoom={1.33} focus={[1000, 430]} stamp/>
      <svg viewBox="0 0 1080 390" style={{position: 'absolute', left: 0, top: 1097, width: 1080, height: 390}}>
        <path d="m45 110 113-78 113 25 149-29 112 27 94-23 129 37 103-36 182 45-12 260-165-9-107 29-133-30-117 17-93-32-151 29-107-22-98 19z"
          fill="#f4e4c0" stroke="#d1b998" strokeWidth="2"/>
        <path d="M128 293q293 36 725-43" stroke="#a4453b" strokeWidth="7" fill="none" strokeLinecap="round"/>
      </svg>
      <div style={{position: 'absolute', left: 122, top: 1157, fontFamily: letter, color: wine,
        fontSize: 135, lineHeight: .82, whiteSpace: 'pre-line', transform: 'rotate(-4deg)'}}>
        {'Surat tak\nterkirim.'}
      </div>
    </>
  );
}

function Inside({index, into}: {index: number; into: number}) {
  const arrive = ramp(into, 0, 14);
  const tall = index % 3 !== 0;
  const second = index === 2 || index === 4 || index === 7;
  const redPaper = index === 3 || index === 6;
  const wideBox: Box = [85, 595, 911, 639];
  const tallBox: Box = [177 + 24 * (1 - arrive), 373, 724, 1045];
  return (
    <>
      {redPaper && <AbsoluteFill style={{background: wine}}/>}
      <div style={{position: 'absolute', left: tall ? 87 : 152, top: tall ? 298 : 474,
        width: tall ? 889 : 812, height: tall ? 1219 : 901, background: paper,
        transform: `rotate(${index % 2 ? 5 : -7}deg)`,
        clipPath: 'polygon(2% 4%,12% 1%,26% 2%,37% 0,49% 1%,60% 3%,72% 0,83% 2%,96% 1%,99% 16%,98% 29%,100% 44%,98% 57%,99% 67%,98% 79%,100% 95%,91% 99%,74% 97%,61% 100%,51% 99%,40% 96%,28% 99%,16% 97%,3% 100%,2% 89%,0 73%,1% 57%,0 43%,2% 29%,1% 16%)'}}/>
      {second && <Photo box={[92, 334, 495, 400]} turn={-12}
        focus={[420, 300]} zoom={1.95}/>}
      <Photo box={tall ? tallBox : wideBox} turn={(index % 2 ? -4 : 3) + 4 * (1 - arrive)}
        focus={tall ? [985 + (index % 2) * 48, 419] : [970, 491]}
        zoom={tall ? 1.12 + .24 * (index % 3) : 1.14} stamp={index % 2 === 1}/>
      {second && <div style={{position: 'absolute', left: 630, top: 1376, width: 242, height: 69,
        background: '#b1774668', transform: `rotate(${-17 + into * .02}deg)`,
        clipPath: 'polygon(4% 0,100% 2%,96% 52%,100% 95%,2% 100%,0 53%)'}}/>}
      <Texture opacity={.35}/>
    </>
  );
}

export function UnsentLetter() {
  const {frame, index, into} = useCut(edit);
  const close = ramp(frame, 597, 662);
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 55% 54%, #fbebce, #dfc8a4 80%)',
      color: ink, overflow: 'hidden'}}>
      <Song edit={edit} tail={15}/>
      <Texture opacity={.48}/>
      <FoldMarks/>
      {index === 0 ? <FirstPage frame={frame}/> : index < 8 ? <Inside index={index} into={into}/> : (
        <>
          <Photo box={[210 + 180 * close, 461 + 505 * close, 650 - 270 * close, 790 - 490 * close]}
            turn={-6 + 10 * close} zoom={1.3} focus={[1000, 410]}/>
          <Envelope top={758} close={close}/>
          <AbsoluteFill style={{opacity: ramp(frame, 632, 666)}}>
            <Credit ink={wine} center/>
          </AbsoluteFill>
        </>
      )}
    </AbsoluteFill>
  );
}
