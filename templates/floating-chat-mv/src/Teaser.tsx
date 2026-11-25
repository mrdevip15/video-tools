import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, interpolate, Sequence, staticFile } from 'remotion';
import { Atmosphere } from './components/Atmosphere';
import { Collage } from './components/Collage';
import { EndCard } from './components/EndCard';
import { FloatingBehind, FloatingFront } from './components/FloatingChat';
import { BehindType, Cutaway, GlowCredit } from './components/Kinetic';
import { KineticCaption } from './components/Captions';
import { TransitionFX } from './components/TransitionFX';
import { World } from './components/World';
import { CAPTIONS, DURATION_FRAMES, fr, T } from './data/timeline';
import { camA, camB, camC, clamp } from './lib/motion';

/** Hold the render until the Montserrat faces from style.css are actually loaded. */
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
          document.fonts.load('900 100px "Montserrat"', 'To.X MASIH?'),
          document.fonts.load('800 28px "Montserrat"', 'X'),
          document.fonts.load('600 40px "Montserrat"', 'udah makan'),
          document.fonts.load('500 24px "Montserrat"', '23.41'),
        ]);
      } catch {
        // retry below
      }
      if (done) return;
      if ((loaded('900') && loaded('600')) || Date.now() - start > 20000) {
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

export const Teaser: React.FC = () => {
  useFontsReady();
  return (
    <AbsoluteFill style={{ backgroundColor: '#0d0c12' }}>
      <Audio src={staticFile('song.wav')} volume={(f) => interpolate(f, [fr(T.audioFadeStart), DURATION_FRAMES - 1], [1, 0], clamp)} />

      {/* Picture */}
      <Sequence {...span(0, T.cutaway)} name="World A · hooks, reveal, floating chat">
        <World
          id="a"
          offset={0}
          cam={camA}
          matteFrom={T.reveal - 0.1}
          behind={
            <>
              <BehindType offset={0} />
              <FloatingBehind offset={0} />
            </>
          }
          front={
            <>
              <FloatingFront offset={0} />
              <GlowCredit offset={0} />
            </>
          }
        />
      </Sequence>
      <Sequence {...span(T.cutaway, T.back)} name="Cutaway · UDAH, CUKUP.">
        <Cutaway />
      </Sequence>
      <Sequence {...span(T.back, T.collage)} name="World B · CUKUP behind sua">
        <World id="b" offset={fr(T.back)} cam={camB} matteFrom={T.back} behind={<BehindType offset={fr(T.back)} />} />
      </Sequence>
      <Sequence {...span(T.collage, T.cta)} name="Collage 2x2">
        <Collage />
      </Sequence>
      <Sequence {...span(T.cta, T.end)} name="World C · CTA">
        <World id="c" offset={fr(T.cta)} cam={camC} />
      </Sequence>
      <Sequence from={fr(T.end)} durationInFrames={DURATION_FRAMES - fr(T.end)} name="End card">
        <EndCard />
      </Sequence>

      {/* Atmosphere over the picture, under the captions */}
      <Sequence {...span(0, T.end)} name="Atmosphere">
        <Atmosphere />
      </Sequence>

      {CAPTIONS.map((c) => (
        <Sequence key={c.id} {...span(c.from, c.to)} name={`Caption · ${c.id}`}>
          <KineticCaption cue={c} durationInFrames={fr(c.to) - fr(c.from)} fromSeconds={fr(c.from) / 30} />
        </Sequence>
      ))}

      <TransitionFX />
    </AbsoluteFill>
  );
};
