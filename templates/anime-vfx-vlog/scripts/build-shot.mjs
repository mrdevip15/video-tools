// Build one EffectCraft VFX shot from its JSX script, save the project, and optionally
// render review frames or the full shot.
//
//   node templates/anime-vfx-vlog/scripts/build-shot.mjs s01_powerup --frames 30,48,52,90
//   node templates/anime-vfx-vlog/scripts/build-shot.mjs s01_powerup --render
//   node templates/anime-vfx-vlog/scripts/build-shot.mjs s06_cards --render --prores 4444 --alpha
//
// Working media lives in out/anime-vfx-vlog (media/, mattes/, sfx/); projects are written to
// out/anime-vfx-vlog/projects and renders to out/anime-vfx-vlog/renders.

import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, '..');
const repo = resolve(project, '../..');
const root = join(repo, 'out', 'anime-vfx-vlog').replaceAll('\\', '/');
const cli = 'C:/Program Files/ArtCraft/EffectCraft/effectcraft-cli.exe';
const fps = 30;

const [shot, ...rest] = process.argv.slice(2);
if (!shot) throw new Error('Usage: build-shot.mjs <shot> [--frames 1,2,3] [--render] [--scale 0.5]');
const option = (name) => {
  const i = rest.indexOf(name);
  return i >= 0 ? rest[i + 1] : undefined;
};

const source = readFileSync(join(project, 'shots', `${shot}.jsx`), 'utf8');
const trackPath = source.match(/^\/\/ @track (.+)$/m)?.[1]?.trim();
const comp = source.match(/^\/\/ @comp (.+)$/m)?.[1]?.trim();
if (!comp) throw new Error(`${shot}.jsx needs a "// @comp <name>" line`);
const track = trackPath ? readFileSync(join(root, trackPath), 'utf8') : '{"frames":0}';
const projectFile = `${root}/projects/${shot}.ecproj`;

for (const dir of ['build', 'projects', 'renders', 'frames']) mkdirSync(join(root, dir), { recursive: true });
const script = [
  `var ROOT = ${JSON.stringify(root)};`,
  `var FPS = ${fps};`,
  `var TRACK = ${track};`,
  readFileSync(join(project, 'shots', 'lib.jsx'), 'utf8'),
  source,
  `save(${JSON.stringify(projectFile)});`,
  `"built " + app.project.numItems + " items";`,
].join('\n');
const built = join(root, 'build', `${shot}.jsx`);
writeFileSync(built, script);

function run(args) {
  const started = Date.now();
  const result = spawnSync(cli, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
  if (result.status !== 0) {
    console.error(output);
    process.exit(result.status ?? 1);
  }
  console.log(`${output.slice(0, 400)} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
}

run(['script', built]);

const frames = option('--frames');
if (frames) {
  const scale = option('--scale') ?? '0.5';
  for (const frame of frames.split(',')) {
    const out = `${root}/frames/${shot}_${frame.padStart(3, '0')}.png`;
    run(['render-frame', '--project', projectFile, '--comp', comp, '--frame', frame, '--scale', scale, '--out', out]);
  }
}

if (rest.includes('--render')) {
  const out = `${root}/renders/${shot}.mov`;
  run(['render', '--project', projectFile, '--comp', comp, '--out', out, '--format', 'prores',
    '--prores', option('--prores') ?? 'hq', '--audio', 'on', '--quality', 'best', '--progress',
    ...(rest.includes('--alpha') ? ['--channels', 'rgba'] : [])]);
}
