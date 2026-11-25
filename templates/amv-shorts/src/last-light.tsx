import React from 'react';
import {AbsoluteFill} from 'remotion';
import {edits} from '../timeline.mjs';
import {Credit, ramp, serif, Shot, Song, Texture, useCut} from './scene';

const edit = edits.LastLight;
const night = 'brightness(.83) contrast(1.15) saturate(.8)';

function LampRoom({burn, drift}: {burn: number; drift: number}) {
  return (
    <svg viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
      <defs>
        <radialGradient id="wall"><stop stopColor="#28394a"/><stop offset="1" stopColor="#101621"/></radialGradient>
        <linearGradient id="cone" x1="0" x2="0.15" y2="1">
          <stop stopColor="#ffd58b" stopOpacity=".88"/><stop offset="1" stopColor="#a9513d" stopOpacity=".16"/>
        </linearGradient>
        <radialGradient id="halo"><stop stopColor="#ffd8a0" stopOpacity=".62"/><stop offset="1" stopColor="#db795e" stopOpacity="0"/></radialGradient>
        <pattern id="windowgrain" patternUnits="userSpaceOnUse" width="13" height="13">
          <path d="M0 12 12 0M8 13l5-5" stroke="#9bb5bb" opacity=".12"/>
        </pattern>
      </defs>
      <rect width="1080" height="1920" fill="url(#wall)"/>
      <path d="M0 1130 1080 970v950H0z" fill="#18232d"/>
      <path d="M134 235h378v620H134z" fill="#10171e" stroke="#435661" strokeWidth="8"/>
      <path d="M147 247h352v590H147z" fill="#273b4c"/>
      <path d="M147 247h352v590H147z" fill="url(#windowgrain)"/>
      <path d="M148 657 499 454v130L148 790z" fill="#77909a" opacity=".16"/>
      <path d="M318 244v600m-176-314h367" stroke="#101b23" strokeWidth="14"/>
      <path d="M0 1480 1080 1300v620H0z" fill="#17191f"/>
      <path d="M0 1475 1080 1299" stroke="#58616a" strokeWidth="9"/>
      <g transform={`translate(${drift},0)`}>
        <ellipse cx="683" cy="1160" rx="560" ry="690" fill="url(#halo)" opacity={burn}/>
        <path d="M550 917h179l303 511-818 125z" fill="url(#cone)" opacity={burn}/>
        <path d="M357 1389h195m-99-13V740l195-108 16 135" fill="none"
          stroke="#10151d" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M359 1382h186m-99-12V734l191-109" fill="none"
          stroke="#856956" strokeWidth="7" strokeLinecap="round" opacity=".8"/>
        <ellipse cx="640" cy="916" rx="112" ry="26" fill="#201b23" stroke="#664f49" strokeWidth="8"/>
        <path d="M527 909 589 754q52-21 104 1l62 153q-99 38-228 1z" fill="#9d5b49" stroke="#392a30" strokeWidth="8"/>
        <path d="M572 899l29-141m105 139-29-140" stroke="#eeb38b" strokeWidth="4" opacity={.38 + .25 * burn}/>
        <ellipse cx="642" cy="911" rx="94" ry="11" fill="#ffe1a7" opacity={burn}/>
      </g>
      <path d="M154 1460l237-37 86 32-250 42z" fill="#733f40"/>
      <path d="M227 1497l250-42v22l-250 40-73-34v-23z" fill="#493643"/>
      <path d="m578 1491 166-24 83 37-168 31z" fill="#a99e82" opacity={.45 + .3 * burn}/>
      <path d="m645 1509 95-15m-79 23 62-10" stroke="#423b3b" strokeWidth="4"/>
    </svg>
  );
}

export function LastLight() {
  const {frame, index, into, duration} = useCut(edit);
  const dim = ramp(frame, 608, 616);
  const blackout = ramp(frame, 619, 634);
  const credit = ramp(frame, 619, 628);
  const pulse = .93 + .035 * Math.sin(frame * .25);
  const close = index === 2 || index === 5 || index === 7;
  const showArt = index === 3 || index === 6 || index === 8;
  const opening = index === 0;
  return (
    <AbsoluteFill style={{background: '#0e1723', overflow: 'hidden'}}>
      <Song edit={edit} tail={7}/>
      {showArt ? <LampRoom burn={pulse * (1 - dim)} drift={-30 + into * .4}/> :
        <Shot edit={edit} focus={close ? [990, 365] : [990, 510]}
          zoom={(close ? 1.33 : 1.01) + .07 * ramp(into, 0, 90)} filter={night}/>}
      {!showArt && <AbsoluteFill style={{background:
        'radial-gradient(ellipse at 0% 65%, #a3503170, transparent 60%), linear-gradient(180deg, #18394d38, transparent 35%, #111722b0)',
        mixBlendMode: 'multiply'}}/>}
      {opening && (
        <>
          <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen',
            opacity: .7 - .23 * ramp(frame, 0, 46),
            background: 'radial-gradient(ellipse 97% 30% at -11% 47%, #a8613299, transparent 77%)'}}/>
          <div style={{position: 'absolute', bottom: 0, left: 0, width: 1080, height: 805,
            background: 'linear-gradient(transparent, #101420f7 70%)'}}/>
          <svg viewBox="0 0 1080 430" style={{position: 'absolute', top: 1125, left: 0, width: 1080, height: 430}}>
            <path d="M112 81C307 7 518 30 710 122s277 175 274 229"
              fill="none" stroke="#f1c187" strokeWidth="2.5" opacity=".62"
              pathLength="1" strokeDasharray="1" strokeDashoffset={.4 * (1 - ramp(frame, 0, 43))}/>
          </svg>
          <div style={{position: 'absolute', left: 112, top: 1260, fontFamily: serif, color: '#fff0d9',
            fontSize: 112, letterSpacing: -6, fontStyle: 'italic', lineHeight: .93, whiteSpace: 'pre-line',
            transform: `translateY(${12 * (1 - ramp(frame, 0, 24))}px)`}}>
            {'Lampu\nterakhir.'}
          </div>
        </>
      )}
      {index === 1 && <Shot edit={edit} box={[650, 270, 360, 370]} focus={[470, 260]} zoom={2.2}
        filter="brightness(1.16) saturate(1.12)" style={{border: '2px solid #eac69280'}}/>}
      {!showArt && index > 2 && <AbsoluteFill style={{opacity: .35,
        background: 'linear-gradient(112deg, #1b587d91, transparent 60%, #e0814740)', mixBlendMode: 'screen'}}/>}
      <Texture opacity={showArt ? .34 : .24}/>
      {blackout > 0 && <AbsoluteFill style={{background: '#10131b', opacity: blackout}}/>}
      {credit > 0 && <AbsoluteFill style={{opacity: credit * (1 - .2 * ramp(frame, duration - 6, duration - 1))}}>
        <div style={{position: 'absolute', left: 110, bottom: 407, height: 2, width: 130, background: '#bc816a'}}/>
        <Credit/>
      </AbsoluteFill>}
    </AbsoluteFill>
  );
}
