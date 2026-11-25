// Converts `video-tools audio` output into the kinetic-lyric-mv beat grid (output seconds = source - offset).
import fs from 'node:fs';

const [, , input, output, offsetArg, durArg] = process.argv;
if (!input || !output || offsetArg === undefined || durArg === undefined) {
  console.error('Usage: node gen-beats.mjs <beats-master.json> <output.ts> <offsetSec> <durationSec>');
  process.exit(1);
}

const OFF = Number(offsetArg);
const DUR = Number(durArg);
const FPS = 30;
const b = JSON.parse(fs.readFileSync(input, 'utf8'));

const beats = b.beats
  .filter((x) => x.timeSeconds >= OFF && x.timeSeconds <= OFF + DUR)
  .map((x) => {
    const t = +(x.timeSeconds - OFF).toFixed(3);
    return { time: t, frame: Math.round(t * FPS), strength: +x.strength.toFixed(3) };
  });

const out = [
  'export interface BeatMarker {',
  '  time: number;',
  '  frame: number;',
  '  strength: number;',
  '}',
  '',
  `export const BPM = ${b.bpm};`,
  `export const CLIP_START = ${OFF};`,
  `export const DURATION_FRAMES = ${Math.round(DUR * FPS)};`,
  `export const FPS = ${FPS};`,
  '',
  `export const BEATS: BeatMarker[] = ${JSON.stringify(beats, null, 2)};`,
  '',
].join('\n');

fs.writeFileSync(output, out, 'utf8');
console.log(`${beats.length} beats written to ${output}`);
