import { spawn } from 'node:child_process';
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = dirname(fileURLToPath(import.meta.url));
const publicDir = join(project, 'public');
const sourceArgument = process.argv[2];
if (!sourceArgument) {
  throw new Error('Usage: node templates/vlog-coret-coret/prepare.mjs path/to/source.mp4');
}
const source = resolve(sourceArgument);
const { shots } = JSON.parse(await readFile(join(project, 'edit.json'), 'utf8'));
const seconds = (frames) => (frames / 30).toFixed(6);

function run(command, args) {
  return new Promise((done, fail) => {
    const child = spawn(command, args, { stdio: 'inherit' });
    child.once('error', fail);
    child.once('exit', (code) => code === 0 ? done() : fail(new Error(`${command} exited with ${code}`)));
  });
}

await Promise.all([
  mkdir(join(publicDir, 'shots'), { recursive: true }),
  mkdir(join(publicDir, 'doodles'), { recursive: true }),
  mkdir(join(publicDir, 'audio'), { recursive: true }),
]);

async function renderShot([id, inTime, outTime, scene, options = {}]) {
  const frames = Math.round(outTime * 30) - Math.round(inTime * 30);
  const freezeFrames = Math.round((options.freeze ?? 0) * 30);
  const zoom = options.zoom ?? 1;
  const width = Math.floor(1280 / zoom / 2) * 2;
  const height = Math.floor(720 / zoom / 2) * 2;
  const gain = options.gain ?? 1;
  const saturation = scene === 'night' ? 1.1 : 1.05;
  const video = [
    'fps=30',
    `trim=end_frame=${frames}`,
    `crop=${width}:${height}`,
    'scale=1280:720:flags=lanczos',
    'setsar=1',
    `eq=contrast=1.025:saturation=${saturation}:gamma=1.035`,
    `tpad=stop_mode=clone:stop=${freezeFrames}`,
  ].join(',');
  const audio = [
    `atrim=duration=${seconds(frames)}`,
    'highpass=f=67',
    'acompressor=threshold=0.13:ratio=2:attack=8:release=100:makeup=1.4',
    `volume=${gain}`,
    'alimiter=limit=0.87:level=false',
    'afade=d=0.045',
    `afade=t=out:st=${seconds(frames - 3)}:d=0.1`,
    `apad=whole_dur=${seconds(frames + freezeFrames)}`,
  ].join(',');
  await run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-threads', '2', '-ss', seconds(Math.round(inTime * 30)),
    '-t', seconds(frames), '-i', source, '-filter_threads', '2',
    '-map', '0:v:0', '-map', '0:a:0', '-vf', video, '-af', audio,
    '-c:v', 'libx264', '-crf', '17', '-preset', 'veryfast', '-threads', '2', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2',
    '-movflags', '+faststart', '-t', seconds(frames + freezeFrames),
    join(publicDir, 'shots', id + '.mp4'),
  ]);
  console.log(id);
}

const assets = ['focus', 'glasses', 'feet', 'spark', 'notes', 'steam', 'tension', 'impact', 'bubble', 'tear', 'night', 'question', 'book'];
async function syncDoodles() {
  for (const name of assets) {
    await copyFile(join(project, 'doodles', name + '.png'), join(publicDir, 'doodles', name + '.png'));
  }
  await copyFile(
    join(project, '../amv-shorts/fonts/AlegreyaSans-Black.ttf'),
    join(publicDir, 'AlegreyaSans-Black.ttf'),
  );
}

const pending = shots.slice();
async function renderShots() {
  while (pending.length) {
    await renderShot(pending.shift());
  }
}

const audioGenerator = process.platform === 'win32' ? ['py', '-3.11'] : ['python3'];
await Promise.all([
  ...Array.from({ length: 4 }, () => renderShots()),
  run(audioGenerator[0], [...audioGenerator.slice(1), join(project, 'sound.py')]),
  run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-ss', '953.35', '-i', source,
    '-frames:v', '1', join(publicDir, 'thumbnail-source.jpg'),
  ]),
]);
await syncDoodles();
