import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {edits, fps, height, width} from '../timeline.mjs';
import {LastLight} from './last-light';
import {CutTheSignal} from './cut-the-signal';
import {UnsentLetter} from './unsent-letter';

const Root = () => (
  <>
    <Composition id="LastLight" component={LastLight} width={width} height={height} fps={fps}
      durationInFrames={edits.LastLight.end - edits.LastLight.start} />
    <Composition id="CutTheSignal" component={CutTheSignal} width={width} height={height} fps={fps}
      durationInFrames={edits.CutTheSignal.end - edits.CutTheSignal.start} />
    <Composition id="UnsentLetter" component={UnsentLetter} width={width} height={height} fps={fps}
      durationInFrames={edits.UnsentLetter.end - edits.UnsentLetter.start} />
  </>
);

registerRoot(Root);
