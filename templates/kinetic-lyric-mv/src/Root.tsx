import React from 'react';
import { Composition } from 'remotion';
import { ToXMV } from './ToXMV';
import { DURATION_FRAMES, FPS } from './data/beats';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="ToXMV"
      component={ToXMV}
      durationInFrames={DURATION_FRAMES}
      fps={FPS}
      width={1080}
      height={1920}
    />
  );
};
