// Extract the recap-page panel stills for s14_ending from the rendered effect shots.
//   node templates/anime-vfx-vlog/scripts/panels.mjs
// Writes out/anime-vfx-vlog/panels/p_*.png. Needs s01, s04, s07 and s11e rendered first.

import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../out/anime-vfx-vlog');
const panels = [
  ['p_powerup', 's01_powerup', 62],
  ['p_finger', 's04_finger', 62],
  ['p_barrier', 's07_barrier', 108],
  ['p_fail', 's11e_fail', 205],
];
mkdirSync(`${root}/panels`, { recursive: true });
for (const [name, shot, frame] of panels) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', `${root}/renders/${shot}.mov`,
    '-vf', `select=eq(n\\,${frame})`, '-frames:v', '1', '-fps_mode', 'passthrough', `${root}/panels/${name}.png`], { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
  console.log(`${name} <- ${shot} frame ${frame}`);
}
