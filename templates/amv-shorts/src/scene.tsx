import React from 'react';
import {AbsoluteFill, Audio, cancelRender, continueRender, delayRender, Easing, interpolate, OffthreadVideo, staticFile, useCurrentFrame} from 'remotion';

function loadDisplayFont(family: string, filename: string) {
  if (typeof document === 'undefined') return;
  const handle = delayRender('Loading ' + family);
  const font = new FontFace(family, `url("${staticFile(filename)}")`);
  font.load().then((loaded) => {
    document.fonts.add(loaded);
    continueRender(handle);
  }).catch(cancelRender);
}

loadDisplayFont('Alegreya Cut', 'AlegreyaSans-Black.ttf');
loadDisplayFont('Amatic Letter', 'AmaticSC-Bold.ttf');

export type Edit = {name: string; start: number; end: number; cuts: number[]};
export type Box = [x: number, y: number, width: number, height: number];
export const full: Box = [0, 0, 1080, 1920];
export const narrow = '"Arial Narrow", Arial, sans-serif';
export const serif = 'Georgia, "Times New Roman", serif';
export const ramp = (frame: number, start: number, end: number) => interpolate(
  frame, [start, end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.2, 0.7, 0.2, 1),
  },
);

export function useCut(edit: Edit) {
  const frame = useCurrentFrame();
  const source = frame + edit.start;
  const index = edit.cuts.findLastIndex((cut) => cut <= source);
  return {frame, index, into: source - edit.cuts[index], duration: edit.end - edit.start};
}

export function Song({edit, tail = 13}: {edit: Edit; tail?: number}) {
  const duration = edit.end - edit.start;
  return <Audio src={staticFile(edit.name + '.mp4')} volume={(frame) =>
    Math.min(ramp(frame, 0, 3), 1 - ramp(frame, duration - tail, duration - 1)) * 0.84}
  />;
}

export function Shot({
  edit, box = full, focus = [1000, 470], zoom = 1, filter, style,
}: {
  edit: Edit;
  box?: Box;
  focus?: [number, number];
  zoom?: number;
  filter?: string;
  style?: React.CSSProperties;
}) {
  const [x, y, width, height] = box;
  const scale = Math.max(width / 1920, height / 960) * zoom;
  const videoWidth = 1920 * scale;
  const videoHeight = 960 * scale;
  const left = Math.max(width - videoWidth, Math.min(0, width / 2 - focus[0] * scale));
  const top = Math.max(height - videoHeight, Math.min(0, height / 2 - focus[1] * scale));
  return (
    <div style={{position: 'absolute', left: x, top: y, width, height, overflow: 'hidden', ...style}}>
      <OffthreadVideo muted src={staticFile(edit.name + '.mp4')} style={{
        position: 'absolute', width: videoWidth, height: videoHeight, left, top, filter,
      }} />
    </div>
  );
}

const grain = 'url("data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">' +
  '<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" seed="19"/>' +
  '<feColorMatrix type="saturate" values="0"/></filter>' +
  '<rect width="320" height="320" filter="url(#grain)"/></svg>',
) + '")';

export function Texture({opacity = 0.18}: {opacity?: number}) {
  return <AbsoluteFill style={{opacity, pointerEvents: 'none', backgroundImage: grain,
    backgroundSize: '480px 480px', mixBlendMode: 'soft-light',
  }} />;
}

export function Credit({ink = '#f7ead6', center = false}: {ink?: string; center?: boolean}) {
  return <div style={{position: 'absolute', bottom: 255, left: center ? 140 : 110, width: 800, color: ink,
    fontFamily: narrow, textAlign: center ? 'center' : 'left', lineHeight: 1.15}}>
    <div style={{fontSize: 58, fontWeight: 800, letterSpacing: 3}}>TO. X</div>
    <div style={{fontSize: 31, marginTop: 8}}>Cover by sua · Original by Taeyeon</div>
  </div>;
}
