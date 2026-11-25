import {copyFileSync, mkdirSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {edits, fps} from './timeline.mjs';

const [videoPath, audioPath] = process.argv.slice(2);
if (!videoPath) {
  console.error('Usage: node templates/amv-shorts/prepare.mjs <wide performance.mp4> [matching audio file]');
  process.exit(1);
}

const template = dirname(fileURLToPath(import.meta.url));
const media = join(template, 'public');
mkdirSync(media, {recursive: true});
for (const font of ['AlegreyaSans-Black.ttf', 'AmaticSC-Bold.ttf']) {
  copyFileSync(join(template, 'fonts', font), join(media, font));
}

for (const {name, start, end} of Object.values(edits)) {
  const offset = (start / fps).toFixed(6);
  const length = ((end - start) / fps).toFixed(6);
  const audio = audioPath ? ['-ss', offset, '-i', resolve(audioPath)] : [];
  const result = spawnSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-ss', offset, '-i', resolve(videoPath),
    ...audio, '-t', length, '-map', '0:v:0', '-map', audioPath ? '1:a:0' : '0:a:0',
    '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,crop=1920:960:0:0,fps=30',
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-g', '15', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart',
    join(media, name + '.mp4'),
  ], {stdio: 'inherit'});
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
  console.log(name + ': ' + length + 's of picture and audio');
}
