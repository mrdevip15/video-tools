// Resolve edl.json into absolute timeline positions shared by the score (music.py) and the
// FilmCraft assembly (assemble.mjs).
//   node templates/anime-vfx-vlog/scripts/timeline.mjs   -> out/anime-vfx-vlog/timeline.json

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(project, '../../out/anime-vfx-vlog');
const edl = JSON.parse(readFileSync(join(project, 'edl.json'), 'utf8'));
const fps = edl.fps;
const snap = (s) => Math.round(s * fps) / fps;

let t = 0;
const clips = [];
const captions = [];
const cues = [];
const cuts = [];
const transitions = [];
const cards = [];
for (const c of edl.clips) {
  const start = snap(t);
  const dur = snap(c.dur);
  clips.push({ ...c, start, end: snap(start + dur), dur });
  for (const [a, b, text] of c.captions ?? []) captions.push({ start: snap(start + a), end: snap(start + Math.min(b, dur)), text, clip: c.id });
  if (c.music) cues.push({ name: c.music, start: snap(start + (c.musicAt ?? 0)) });
  if (c.cut) cuts.push([snap(start + c.cut[0]), snap(start + Math.min(c.cut[1], dur))]);
  if (c.trans) transitions.push({ at: start, effect: c.trans[0], frames: c.trans[1], clip: c.id });
  if (c.card) cards.push({ at: snap(start + c.card[0]), cardIn: c.card[1], clip: c.id });
  t = start + dur;
}
const total = snap(t);
for (let i = 0; i < cues.length; i++) cues[i].end = i + 1 < cues.length ? cues[i + 1].start : total;

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'timeline.json'), JSON.stringify({ fps, total, clips, captions, cues, cuts, transitions, cards }, null, 1));
console.log(`total ${total.toFixed(2)} s, ${clips.length} clips, ${captions.length} captions, ${cues.length} cues`);
for (const q of cues) console.log(`  ${q.name.padEnd(9)} ${q.start.toFixed(2)} → ${q.end.toFixed(2)}`);
