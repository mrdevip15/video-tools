// Assemble the edit in FilmCraft from timeline.json: picture and dialogue on V1/A1, location
// cards on V2, a master grade adjustment layer on V4, score on A3, transition whooshes on A4,
// subtitles on C1. Then export the MP4 with burned-in subtitles at -14 LUFS.
//
//   node templates/anime-vfx-vlog/scripts/assemble.mjs            build the project
//   node templates/anime-vfx-vlog/scripts/assemble.mjs --export   build and export
//   node templates/anime-vfx-vlog/scripts/assemble.mjs --frames 8.5,45,99   build and render stills

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, '..');
const root = resolve(project, '../../out/anime-vfx-vlog').replaceAll('\\', '/');
const cli = 'C:/Program Files/ArtCraft/FilmCraft/filmcraft-cli.exe';
const plates = JSON.parse(readFileSync(join(project, 'plates.json'), 'utf8'));
const tl = JSON.parse(readFileSync(join(root, 'timeline.json'), 'utf8'));
const film = `${root}/film`;
const fcproj = `${film}/anime-vfx-vlog.fcproj`;
const args = process.argv.slice(2);
mkdirSync(film, { recursive: true });

function fc(argv, label) {
  const r = spawnSync(cli, ['--compact', ...argv], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  const outText = `${r.stdout ?? ''}`.trim();
  if (r.status !== 0) {
    console.error(`${label ?? argv[0]} failed:\n${outText}\n${r.stderr ?? ''}`);
    process.exit(1);
  }
  return outText;
}
function runLines(name, lines) {
  const file = `${film}/${name}.jsonl`;
  writeFileSync(file, lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
  const outText = fc(['--project', fcproj, '--save', 'run', file], name);
  const results = outText.split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const bad = results.filter((r) => !r.ok);
  if (bad.length) {
    console.error(`${name}: ${bad.length} failed`, JSON.stringify(bad.slice(0, 5), null, 1));
    process.exit(1);
  }
  return results;
}

// 1. fresh project and sequence
if (existsSync(fcproj)) rmSync(fcproj);
fc(['--save-as', fcproj, 'exec', 'file.newSequence',
  JSON.stringify({ name: 'Day 2 · Anime VFX Vlog', width: 1920, height: 1080, fps: 30, sampleRate: 48000, video: 4, audio: 4 })]);

// 2. import media
const vfxFiles = [...new Set(tl.clips.filter((c) => c.kind === 'vfx').map((c) => c.file))];
const media = [plates.source, ...vfxFiles.map((f) => `${root}/renders/${f}.mov`), `${root}/renders/s06_cards.mov`,
  `${root}/score/music.wav`, `${root}/score/transitions.wav`];
for (const m of media) if (!existsSync(m)) { console.error(`missing ${m}`); process.exit(1); }
const { items } = JSON.parse(fc(['--project', fcproj, '--save', 'import', ...media], 'import'));
const itemOf = new Map(media.map((m, i) => [m, items[i]]));
const sourceItem = itemOf.get(plates.source);
const cardItem = itemOf.get(`${root}/renders/s06_cards.mov`);

// 3. place picture, cards and stems
const place = [];
for (const c of tl.clips) {
  const item = c.kind === 'vfx' ? itemOf.get(`${root}/renders/${c.file}.mov`) : sourceItem;
  place.push({ id: 'timeline.place', params: { item, track: 'V1', audioTrack: 'A1', seconds: c.start, sourceIn: { seconds: c.in }, duration: { seconds: c.dur } } });
}
for (const k of tl.cards) {
  place.push({ id: 'timeline.place', params: { item: cardItem, track: 'V2', seconds: k.at, sourceIn: { seconds: k.cardIn }, duration: { seconds: 3.0 }, audio: false } });
}
place.push({ id: 'timeline.place', params: { item: itemOf.get(`${root}/score/music.wav`), track: 'A3', seconds: 0 } });
place.push({ id: 'timeline.place', params: { item: itemOf.get(`${root}/score/transitions.wav`), track: 'A4', seconds: 0 } });
const placed = runLines('01-place', place);
const clipIds = placed.slice(0, tl.clips.length).map((r) => r.result.clips);

// 4. per-clip motion, gain and transitions
const edits = [];
tl.clips.forEach((c, i) => {
  const [video, audio] = clipIds[i];
  if (c.kind === 'src') {
    edits.push({ id: 'effects.setParam', params: { clip: video, effect: 'motion', param: 'scale', value: 150 * (c.punch ?? 100) / 100 } });
  }
  if (c.gain && audio) edits.push({ id: 'clip.audioGain', params: { clips: [audio], mode: 'set', db: c.gain } });
  if (c.trans) {
    edits.push({ id: 'sequence.applyVideoTransition', params: { clip: video, effect: c.trans[0], frames: c.trans[1], edge: 'in', align: 'center' } });
    if (audio) edits.push({ id: 'sequence.applyAudioTransition', params: { clip: audio, effect: 'constant_power', frames: c.trans[1], edge: 'in', align: 'center' } });
  }
});
runLines('02-edits', edits);

// 5. master grade on an adjustment layer over everything
const adj = runLines('03-adjustment', [{ id: 'file.newAdjustmentLayer', params: { seconds: tl.total } }]);
const adjItem = adj[0].result.item ?? adj[0].result.items?.[0] ?? adj[0].result;
const adjPlaced = runLines('04-adjustment-place', [{ id: 'timeline.place', params: { item: adjItem, track: 'V4', seconds: 0, duration: { seconds: tl.total } } }]);
const adjClip = adjPlaced[0].result.clips[0];
runLines('05-grade', [
  { id: 'effects.apply', params: { clips: [adjClip], effect: 'lumetri' } },
  { id: 'effects.apply', params: { clips: [adjClip], effect: 'noise' } },
]);
const gradeIndex = (name) => {
  const seq = JSON.parse(fc(['--project', fcproj, 'inspect', 'sequence']));
  for (const track of seq.video) for (const it of track.items) if (it.clip === adjClip) return it.effects.findIndex((e) => e.effect === name);
  return -1;
};
const lum = gradeIndex('lumetri');
const noise = gradeIndex('noise');
const grade = { contrast: 12, highlights: -10, shadows: 8, blacks: -6, saturation: 106, vibrance: 14,
  vignette_on: true, vignette_amount: -0.8, vignette_feather: 65 };
runLines('06-grade-params', [
  ...Object.entries(grade).map(([param, value]) => ({ id: 'effects.setParam', params: { clip: adjClip, effect: lum, param, value } })),
  { id: 'effects.setParam', params: { clip: adjClip, effect: noise, param: 'amount', value: 3 } },
]);

// 6. subtitles in the anime fansub style: white, dark outline, bottom centre
const caps = [
  { id: 'captions.newTrack', params: { format: 'Subtitle', name: 'Subtitle Indonesia', language: 'id' } },
  { id: 'captions.setStyle', params: { track: 'C1', font: 'Segoe UI', fontStyle: 'Bold', size: 52, color: '#FFFFFF', background: false, outline: 5, outlineColor: '#0A0A14', align: 'center', anchor: 'bottom', margin: 0.07 } },
  ...tl.captions.map((c) => ({ id: 'captions.add', params: { track: 'C1', text: c.text, seconds: c.start, durationSeconds: c.end - c.start } })),
];
runLines('07-captions', caps);
console.log(`project ${fcproj}: ${tl.clips.length} clips, ${tl.cards.length} cards, ${tl.captions.length} subtitles, ${tl.total.toFixed(2)} s`);

const frames = args.includes('--frames') ? args[args.indexOf('--frames') + 1] : null;
if (frames) {
  mkdirSync(`${root}/frames`, { recursive: true });
  for (const s of frames.split(',')) {
    const out = `${root}/frames/edit_${String(s).replace('.', '_')}.png`;
    fc(['--project', fcproj, 'render', '--seconds', s, '--out', out, '--scale', '0.5']);
    console.log(out);
  }
}
if (args.includes('--export')) {
  const out = `${root}/day-2-anime-vfx-vlog.mp4`;
  const settings = { burnCaptions: true, effects: { loudness: { enabled: true, target_lufs: -14, true_peak_dbtp: -1 } } };
  const r = spawnSync(cli, ['--project', fcproj, 'export', out, '--preset', 'YouTube 1080p Full HD', '--settings', JSON.stringify(settings)], { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
  console.log(out);
}
