import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Vlog } from './vlog';
import { durationInFrames, fps } from './timeline';

const Root = () => (
  <Composition id="Day2Vlog" component={Vlog} fps={fps}
    width={1280} height={720} durationInFrames={durationInFrames} />
);

registerRoot(Root);
