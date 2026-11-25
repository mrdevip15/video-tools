import React from 'react';
import { Composition } from 'remotion';
import { Teaser } from './Teaser';
import { DURATION_FRAMES, FPS } from './data/timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="FloatingChatMV" component={Teaser} durationInFrames={DURATION_FRAMES} fps={FPS} width={1080} height={1920} />
);
