import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, Sequence, staticFile } from 'remotion';
import { Atmosphere } from './components/Atmosphere';
import { KineticCaption } from './components/Captions';
import { EndCard } from './components/EndCard';
import { Cutaway } from './components/Kinetic';
import { CallToAction, Impact, Rain, SideTags, SongChips } from './components/Overlays';
import { TransitionFX } from './components/TransitionFX';
import { World } from './components/World';
import { CAPTIONS, CTA, DURATION_FRAMES, fr, T } from './data/timeline';

/** Hold the render until the Montserrat faces from style.css are loaded. */
const useFontsReady = () => {
  const [handle] = useState(() => delayRender('Loading Montserrat'));
  useEffect(() => {
    let done = false;
    const start = Date.now();
    const loaded = (weight: string) =>
      [...document.fonts].some((f) => f.family.replace(/["']/g, '') === 'Montserrat' && f.weight === weight && f.status === 'loaded');
    const attempt = async () => {
      try {
        await Promise.all([
          document.fonts.load('900 100px "Montserrat"', 'SIAPA VS'),
          document.fonts.load('italic 900 100px "Montserrat"', 'VS'),
          document.fonts.load('800 40px "Montserrat"', 'hoRRReg'),
          document.fonts.load('700 40px "Montserrat"', 'GILIRAN'),
          document.fonts.load('600 24px "Montserrat"', 'Sumber'),
        ]);
      } catch {
        // retry below
      }
      if (done) return;
      if ((loaded('900') && loaded('700')) || Date.now() - start > 20000) {
        done = true;
        continueRender(handle);
      } else {
        setTimeout(attempt, 150);
      }
    };
    attempt();
    return () => {
      done = true;
    };
  }, [handle]);
};

const span = (a: number, b: number) => ({ from: fr(a), durationInFrames: fr(b) - fr(a) });

export const Battle: React.FC = () => {
  useFontsReady();
  return (
    <AbsoluteFill style={{ backgroundColor: '#0d0c12' }}>
      <Audio src={staticFile('song-mix.wav')} />

      <Sequence {...span(0, T.end)} name="World · reframed footage, behind type, matte, VS split">
        <World />
      </Sequence>
      <Sequence {...span(T.hujan, T.hujanEnd)} name="Rain">
        <Rain durationInFrames={fr(T.hujanEnd) - fr(T.hujan)} />
      </Sequence>
      <Sequence {...span(0, T.end)} name="Atmosphere">
        <Atmosphere />
      </Sequence>
      <Sequence {...span(0, 0.7)} name="Impact · teaser">
        <Impact x={600} y={360} scale={0.8} />
      </Sequence>
      <Sequence {...span(T.redEyes, T.redEyes + 0.7)} name="Impact · red eyes">
        <Impact x={560} y={380} />
      </Sequence>
      <Sequence {...span(T.cutaway, T.back)} name="Cutaway · GAK ADA / YANG NGALAH">
        <Cutaway />
      </Sequence>

      <Sequence {...span(0, T.end)} name="Side tags">
        <SideTags />
      </Sequence>
      <Sequence {...span(0, T.end)} name="Song chips">
        <SongChips />
      </Sequence>
      {CAPTIONS.map((c) => (
        <Sequence key={c.id} {...span(c.from, c.to)} name={`Caption · ${c.id}`}>
          <KineticCaption cue={c} durationInFrames={fr(c.to) - fr(c.from)} fromSeconds={fr(c.from) / 30} />
        </Sequence>
      ))}
      <Sequence {...span(CTA.from, CTA.to)} name="CTA">
        <CallToAction />
      </Sequence>

      <Sequence from={fr(T.end)} durationInFrames={DURATION_FRAMES - fr(T.end)} name="End card">
        <EndCard />
      </Sequence>
      <TransitionFX />
    </AbsoluteFill>
  );
};
