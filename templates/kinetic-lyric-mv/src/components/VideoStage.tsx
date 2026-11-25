import React from 'react';
import {
  interpolate,
  OffthreadVideo,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { BehindSubjectType } from './BehindSubjectType';
import { computeCameraState } from './CameraRig';

export const VideoStage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = computeCameraState(frame, fps);

  const transformStyle: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.scale}) rotate(${cam.rotateDeg}deg)`,
    transformOrigin: '50% 42%',
    filter: `brightness(${cam.brightness}) contrast(${cam.contrast})${
      cam.blurPx > 0.25 ? ` blur(${cam.blurPx}px)` : ''
    }`,
  };

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: '#050609',
        overflow: 'hidden',
      }}
    >
      <div style={transformStyle}>
        {/* Layer 1: Background video + master audio */}
        <OffthreadVideo
          src={staticFile('clip-graded.mp4')}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '50% 40%',
          }}
        />

        {/* Subtle RGB split ghost on heavy beats */}
        {cam.rgbSplitPx > 0.8 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: 0.28,
              mixBlendMode: 'screen',
              transform: `translateX(${cam.rgbSplitPx}px)`,
            }}
          >
            <OffthreadVideo
              src={staticFile('clip-graded.mp4')}
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 40%',
                filter: 'hue-rotate(155deg) saturate(1.8)',
              }}
            />
          </div>
        )}

        {/* Layer 2: Giant 3D architectural typography BEHIND Sua */}
        <BehindSubjectType cam={cam} />

        {/* Layer 3: Roto-masked foreground Sua occluding Layer 2 */}
        <OffthreadVideo
          src={staticFile('clip-fg.webm')}
          transparent
          muted
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '50% 40%',
          }}
        />
      </div>
    </div>
  );
};
