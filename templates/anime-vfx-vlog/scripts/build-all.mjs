// Rebuild the whole Day 2 anime VFX vlog from the repository: plates, mattes, sound design,
// title layers, every EffectCraft shot, recap panels, score, FilmCraft assembly and export,
// and the thumbnail. Steps whose output already exists are skipped unless --force is given.
//
//   node templates/anime-vfx-vlog/scripts/build-all.mjs [--force] [--from <step>]
//
// Steps: plates, mattes, sfx, title, shots, panels, ending, timeline, music, assemble, thumbnail.
// Needs the source footage at the path in plates.json, plus FFmpeg, Python 3.11 (rembg,
// faster-whisper, scipy, playwright) and the ArtCraft apps in C:\Program Files\ArtCraft.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, '..');
const repo = resolve(project, '../..');
const out = join(repo, 'out', 'anime-vfx-vlog');
const args = process.argv.slice(2);
const force = args.includes('--force');
const from = args.includes('--from') ? args[args.indexOf('--from') + 1] : null;

function sh(cmd, cmdArgs) {
  console.log(`> ${cmd} ${cmdArgs.join(' ')}`);
  const r = spawnSync(cmd, cmdArgs, { cwd: repo, stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
const py = (...a) => sh('py', ['-3.11', ...a]);
const node = (...a) => sh('node', a);
const need = (file) => force || !existsSync(join(out, file));

const mattes = [['s01_powerup', 0.82], ['glasses', 0.85], ['sad', 0.85]];
const sfxShots = ['s00_coldopen', 's01_powerup', 's02_title', 's03_glasses', 's04_finger', 's05_friend', 's07_barrier',
  's08_panels', 's09_headphones', 's10_food', 's11a_boss', 's11c_try', 's11d_again', 's11e_fail', 's11f_final',
  's12_sad', 's13_tired', 's14_ending', 's15_endcard'];
const shots = readdirSync(join(project, 'shots')).filter((f) => f.endsWith('.jsx') && f !== 'lib.jsx').map((f) => f.slice(0, -4));

const steps = {
  plates: () => node('templates/anime-vfx-vlog/scripts/prep-plates.mjs'),
  mattes: () => {
    for (const [id, fill] of mattes) {
      if (need(`mattes/${id}_matte.mp4`)) {
        py('templates/anime-vfx-vlog/scripts/matte.py', '-i', `out/anime-vfx-vlog/media/${id}_720.mp4`, '-o', `out/anime-vfx-vlog/mattes/${id}_matte.mp4`,
          '--smooth', '0.12', '--fill-bottom', String(fill));
      }
      if (need(`mattes/${id}_track.json`)) {
        py('templates/anime-vfx-vlog/scripts/track.py', `out/anime-vfx-vlog/mattes/${id}_matte.mp4`, '-o', `out/anime-vfx-vlog/mattes/${id}_track.json`);
      }
    }
  },
  sfx: () => { for (const s of sfxShots) if (need(`sfx/${s}_sfx.wav`)) py('templates/anime-vfx-vlog/scripts/sfx.py', s, '-o', 'out/anime-vfx-vlog/sfx'); },
  title: () => { if (need('title/title_hero.png')) py('templates/anime-vfx-vlog/title/export_layers.py', 'templates/anime-vfx-vlog/title/poster.html', '-o', 'out/anime-vfx-vlog/title'); },
  shots: () => {
    for (const s of shots) {
      if (s === 's14_ending' || !need(`renders/${s}.mov`)) continue;
      const alpha = s === 's06_cards' ? ['--prores', '4444', '--alpha'] : [];
      node('templates/anime-vfx-vlog/scripts/build-shot.mjs', s, '--render', ...alpha);
    }
  },
  panels: () => { if (need('panels/p_fail.png')) node('templates/anime-vfx-vlog/scripts/panels.mjs'); },
  ending: () => { if (need('renders/s14_ending.mov')) node('templates/anime-vfx-vlog/scripts/build-shot.mjs', 's14_ending', '--render'); },
  timeline: () => node('templates/anime-vfx-vlog/scripts/timeline.mjs'),
  music: () => { if (need('score/music.wav')) py('templates/anime-vfx-vlog/scripts/music.py', 'out/anime-vfx-vlog/timeline.json', '-o', 'out/anime-vfx-vlog/score'); },
  assemble: () => node('templates/anime-vfx-vlog/scripts/assemble.mjs', '--export'),
  thumbnail: () => {
    node('templates/anime-vfx-vlog/scripts/thumbnail-frames.mjs');
    py('.agents/skills/design-poster/scripts/render_html.py', 'templates/anime-vfx-vlog/thumbnail/thumbnail.html', '--out', 'out/anime-vfx-vlog/thumbnail/thumb');
    py('.agents/skills/design-poster/scripts/poster_lint.py', 'out/anime-vfx-vlog/thumbnail/thumb-tree.json');
  },
};

let started = !from;
for (const [name, step] of Object.entries(steps)) {
  if (name === from) started = true;
  if (!started) continue;
  console.log(`\n== ${name}`);
  step();
}
console.log(`\nDone: ${join(out, 'day-2-anime-vfx-vlog.mp4')}`);
