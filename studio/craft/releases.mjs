import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from '../engine.mjs';

export const craftRoot = path.dirname(fileURLToPath(import.meta.url));
const cache = path.resolve(craftRoot, '../../out/craft-web');
const releases = {
  filmcraft: ['0.20.1', '1cf3072e3f3b6535fcd024d6f6ab2a16cf7776345d868037dc630de0ad0dbbb8'],
  effectcraft: ['0.25.1', '0c11cb4f720d71a0d71e172aac21c6ccbf172d304fd64b1b400b425ee82e4f02'],
  figcraft: ['0.18.1', '2fbeb93f5022b0a7cc9d8528f1ed7e2b54c94d213ef79e65128aa898c399f02b'],
};

export function distribution(app) {
  if (!Object.hasOwn(releases, app)) throw new Error('Editor tidak dikenal.');
  return path.join(cache, app, app + '-web-' + releases[app][0]);
}

export async function installEditors() {
  await mkdir(cache, {recursive:true});
  await Promise.all(Object.entries(releases).map(async ([app, [version, digest]]) => {
    const target = distribution(app);
    if (await stat(path.join(target, 'index.html')).catch(() => null)) return;
    const stage = path.join(cache, 'setup-' + randomUUID());
    await mkdir(stage);
    try {
      const archive = path.join(stage, 'download.zip');
      const name = app + '-web-' + version;
      await run('curl', ['-fLsS','--retry','2','-o',archive,
        'https://github.com/storytold/' + app + '/releases/download/v' + version + '/' + name + '.zip']);
      if (createHash('sha256').update(await readFile(archive)).digest('hex') !== digest) {
        throw new Error('Checksum paket ' + app + ' berbeda.');
      }
      await run('tar', ['-xf', archive, '-C', stage]);
      await mkdir(path.dirname(target), {recursive:true});
      try { await rename(path.join(stage,name), target); }
      catch (error) { if (!await stat(path.join(target,'index.html')).catch(() => null)) throw error; }
    } finally { await rm(stage,{recursive:true,force:true}); }
  }));
}
