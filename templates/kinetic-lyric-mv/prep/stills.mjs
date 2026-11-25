// Bundle once and render half-scale verification stills.
// Usage (from anywhere): node templates/kinetic-lyric-mv/prep/stills.mjs <outDir> <frame> [frame...]
// Set PUBLIC_DIR to use media outside templates/kinetic-lyric-mv/public.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = process.env.PUBLIC_DIR ? path.resolve(process.env.PUBLIC_DIR) : path.join(root, 'public');
const [, , outDir, ...frames] = process.argv;
if (!outDir || frames.length === 0) {
  console.error('Usage: node stills.mjs <outDir> <frame> [frame...]');
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(root, 'src/index.ts'), publicDir });
const composition = await selectComposition({ serveUrl, id: 'ToXMV' });
for (const f of frames.map(Number)) {
  const output = path.join(outDir, `s_${String(f).padStart(4, '0')}.png`);
  await renderStill({ composition, serveUrl, frame: f, output, scale: 0.5 });
  console.log('ok', f);
}
