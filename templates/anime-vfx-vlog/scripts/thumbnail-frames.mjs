// Render the clean thumbnail source frames (no baked lettering, as the design-poster skill
// requires) from the saved EffectCraft projects:
//   hero_powerup.png  s01 frame 56 with lettering, shockwaves, burst core, impact frames and
//                     the subject exposure flash switched off
//   rival_claw.png    s11c frame 45 with lettering switched off
//   node templates/anime-vfx-vlog/scripts/thumbnail-frames.mjs
// Needs out/anime-vfx-vlog/projects/s01_powerup.ecproj and s11c_try.ecproj (build-shot.mjs).

import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../out/anime-vfx-vlog').replaceAll('\\', '/');
const assets = resolve(here, '../thumbnail/assets').replaceAll('\\', '/');
const cli = 'C:/Program Files/ArtCraft/EffectCraft/effectcraft-cli.exe';
mkdirSync(`${root}/build`, { recursive: true });
mkdirSync(assets, { recursive: true });

const clean = (comp, extraLayers, disableExposure) => `
var off = ${JSON.stringify(extraLayers)};
var n = 0;
for (var i = 1; i <= app.project.numItems; i++) {
  var it = app.project.item(i);
  if (!(it instanceof CompItem)) continue;
  for (var j = 1; j <= it.numLayers; j++) {
    var l = it.layer(j);
    if (l instanceof TextLayer) { l.enabled = false; n++; }
    if (it.name !== ${JSON.stringify(comp)}) continue;
    for (var k = 0; k < off.length; k++) if (l.name === off[k]) { l.enabled = false; n++; }
    ${disableExposure ? 'if (l.name === "Subject") { l.Effects.property("Exposure").enabled = false; n++; }' : ''}
  }
}
app.project.save(new File(app.project.file.fsName.replace(".ecproj", "_thumb.ecproj")));
"disabled " + n;`;

const jobs = [
  { shot: 's01_powerup', comp: 'S01 power-up', frame: 56, out: 'hero_powerup.png',
    off: ['Shockwave 1', 'Shockwave 2', 'Burst core', 'Impact lines', 'Impact flash', 'Impact ink', 'Light on subject'], exposure: true },
  { shot: 's11c_try', comp: 'S11c first try', frame: 45, out: 'rival_claw.png', off: [], exposure: false },
];
function run(args) {
  const r = spawnSync(cli, args, { encoding: 'utf8' });
  if (r.status !== 0) { console.error(r.stdout, r.stderr); process.exit(r.status ?? 1); }
  return `${r.stdout}`.trim();
}
for (const j of jobs) {
  const script = `${root}/build/thumb_${j.shot}.jsx`;
  writeFileSync(script, clean(j.comp, j.off, j.exposure));
  console.log(j.shot, run(['script', script, `${root}/projects/${j.shot}.ecproj`]));
  console.log(run(['render-frame', '--project', `${root}/projects/${j.shot}_thumb.ecproj`, '--comp', j.comp,
    '--frame', String(j.frame), '--out', `${assets}/${j.out}`]));
}
