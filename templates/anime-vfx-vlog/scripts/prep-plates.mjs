// Cut the plates listed in plates.json from the source footage.
//   node templates/anime-vfx-vlog/scripts/prep-plates.mjs [id ...]
// Writes out/anime-vfx-vlog/media/<id>.mov (1920x1080 all-intra H.264 + PCM) and, for plates
// marked "matte", <id>_720.mp4 for matte.py. Existing files are kept.

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const media = resolve(project, '../../out/anime-vfx-vlog/media');
mkdirSync(media, { recursive: true });
const { source, plates } = JSON.parse(readFileSync(join(project, 'plates.json'), 'utf8'));
const only = process.argv.slice(2);

function ffmpeg(args) {
  return new Promise((done, fail) => {
    const child = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
    child.once('exit', (code) => (code === 0 ? done() : fail(new Error(`ffmpeg exited ${code}`))));
  });
}

async function cut(plate) {
  const full = join(media, `${plate.id}.mov`);
  if (!existsSync(full)) {
    await ffmpeg(['-ss', `${plate.in}`, '-t', `${plate.dur}`, '-i', source,
      '-vf', 'fps=30,scale=1920:1080:flags=lanczos,unsharp=5:5:0.6:5:5:0.0,setsar=1',
      '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', '-g', '1', '-pix_fmt', 'yuv420p',
      '-c:a', 'pcm_s16le', '-ar', '48000', full]);
  }
  const small = join(media, `${plate.id}_720.mp4`);
  if (plate.matte && !existsSync(small)) {
    await ffmpeg(['-ss', `${plate.in}`, '-t', `${plate.dur}`, '-i', source, '-vf', 'fps=30',
      '-c:v', 'libx264', '-crf', '14', '-preset', 'fast', '-g', '1', '-an', small]);
  }
  console.log(plate.id);
}

const queue = plates.filter((p) => !only.length || only.includes(p.id));
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) await cut(queue.shift());
}));
