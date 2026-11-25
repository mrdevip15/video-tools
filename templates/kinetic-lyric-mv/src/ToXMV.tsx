import React, { useEffect, useState } from 'react';
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { VideoStage } from './components/VideoStage';
import { AtmosphereLayer } from './components/AtmosphereLayer';
import { KineticLyrics } from './components/KineticLyrics';
import { computeCameraState } from './components/CameraRig';

export const ToXMV: React.FC = () => {
  const [fontHandle] = useState(() => delayRender('Loading MV typography fonts'));
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = computeCameraState(frame, fps);

  useEffect(() => {
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        continueRender(fontHandle);
      }
    };

    const timer = setTimeout(done, 6000);
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(done).catch(done);
    } else {
      done();
    }

    return () => clearTimeout(timer);
  }, [fontHandle]);

  return (
    <div
      style={{
        position: 'relative',
        width: 1080,
        height: 1920,
        backgroundColor: '#050609',
        overflow: 'hidden',
      }}
    >
      <VideoStage />
      <AtmosphereLayer cam={cam} />
      <KineticLyrics cam={cam} />
    </div>
  );
};
