import React from 'react';
import { Composition } from 'remotion';
import { Battle } from './Battle';
import { DURATION_FRAMES, FPS } from './data/timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="SingOffBattle" component={Battle} durationInFrames={DURATION_FRAMES} fps={FPS} width={1080} height={1920} />
);
