import path from 'node:path';
import { readFile, readdir, stat } from 'node:fs/promises';
import {componentSources} from './components.mjs';

const labels = { VO: 'vo', Music: 'music', SFX: 'sfx', VFX: 'vfx' };
const descriptions = {
  D0: 'Draft lengkap empat menit dengan panel manga dan recap.',
  T1: 'Segel dan aura emas dengan battle cue versi awal.',
  T2: 'Siluet aura dengan shakuhachi, koto, dan taiko.',
  T3: 'VO Jepang, shuriken stereo, dan semburan api.',
  T4: 'Close-up widescreen, impact tinta, dan semburan api 2D.',
  T5: 'Versi dengan klik tangan, retak roti, dan foley api.',
  T6: 'Versi dengan funk-rock, brass, dan efek potongan kertas.',
  A: 'Cetakan manga merah dan transisi kertas sobek.',
  B: 'Pijar roti, refraksi panas, dan riak tekanan.',
  C: 'Maskot api melompat, panik, lalu pecah jadi bintang.',
};

async function exists(file) {
  try { return (await stat(file)).isFile(); } catch { return false; }
}

export async function loadCatalog(directory, root) {
  const inventory = JSON.parse(await readFile(path.join(directory, 'asset-inventory.json'), 'utf8'));
  const from = path.dirname(directory);
  const assets = [];
  const add = async (asset, file, sources = []) => {
    if (!file) return;
    const absolute = path.resolve(from, file);
    if (!await exists(absolute)) return;
    const native = {};
    for (const candidate of sources.filter(Boolean)) {
      const source = path.resolve(from, candidate);
      const extension = path.extname(source).toLowerCase();
      if (['.fcproj', '.ecproj', '.figcraft'].includes(extension) && await exists(source)) {
        native[{ '.fcproj':'filmcraft', '.ecproj':'effectcraft', '.figcraft':'figcraft' }[extension]] = source;
      }
    }
    assets.push({ ...asset, file: absolute, native });
  };
  const versions = [...inventory.newApproaches, ...inventory.previousExports];
  for (const entry of versions) {
    await add({ id:entry.id, name:entry.name, type:'video', group:'edit', detail:descriptions[entry.id],
      duration:entry.id === 'D0' ? 240 : 6.6, embeddedAudio:true,
      featured: entry.id.length === 1 }, entry.video, [entry.filmcraft || entry.project, entry.effectcraft]);
  }
  for (const [group, key] of Object.entries(labels)) {
    for (const entry of [...inventory.newAssets[group], ...inventory.previous[group]]) {
      const version = versions.find(version => version.assets.includes(entry.id));
      const files = key === 'vfx' ? [version?.video] : entry.files.filter(file => /\.(wav|mp3|flac)$/i.test(file));
      for (const [index, file] of files.entries()) {
        const suffix = index ? '-' + (index+1) : '';
        const duration = entry.id.endsWith('-01') && key !== 'vo' ? 240 : 6.6;
        await add({ id:entry.id+suffix, name:index ? entry.name+' · '+path.parse(file).name : entry.name,
          type:key==='vfx'?'video':'audio', group:key, detail:entry.detail, duration,
          embeddedAudio:false, featured:/-[ABC]$/.test(entry.id) }, file, [version?.filmcraft, ...entry.files]);
      }
    }
  }
  await add({ id:'DAY4-ENDING', name:'Bersambung ke Hari 5', type:'video', group:'vfx', duration:4, featured:true,
    detail:'Kartu penutup つづく dengan latar biru berbintang dan panah merah.', embeddedAudio:true },
  inventory.episodeEnding?.preview, [inventory.episodeEnding?.effectcraft, inventory.episodeEnding?.filmcraft]);
  await add({ id:'DAY4-FOOD', name:'Day 4 · Food Pass', type:'video', group:'edit', duration:269.6, featured:true,
    detail:'Ramen dan nattō dengan pengambilan gambar yang lebih panjang.', embeddedAudio:true },
  '../food-pass/Day 4 Jepang - Food Pass.mp4', ['../food-pass/Day 4 Jepang - Food Pass.fcproj']);
  await add({ id:'DAY4-SOURCE', name:'Day 4 · Footage asli', type:'video', group:'edit', duration:2256.863,
    detail:'Footage sumber dari Halldykun.', embeddedAudio:true }, inventory.source.path);
  await add({ id:'DAY2-REFERENCE', name:'Day 2 · Referensi episode', type:'video', group:'edit', duration:186.1,
    detail:'Referensi gaya anime-vfx-vlog.', embeddedAudio:true },
  path.join(root,'samples/anime-vfx-vlog/day-2-anime-vfx-vlog-compressed.mp4'));
  for (const version of inventory.newApproaches) {
    await add({ id:'ROOM-'+version.id, name:version.name+' · audio lokasi', type:'audio', group:'sfx',
      duration:6.6, detail:'Ambience dan dialog asli dari footage.', embeddedAudio:false }, version.sourceDialogue);
  }
  assets.push(...await componentSources(from,inventory,path.join(root,'out','craft-components')));
  return assets;
}

export async function scanCatalog(root) {
  const out = path.join(root,'out');
  const assets = new Map();
  for (const item of await readdir(out,{withFileTypes:true}).catch(() => [])) {
    if (!item.isDirectory()) continue;
    const directory = path.join(out,item.name,'day4','natto-scene','approaches');
    if (!await exists(path.join(directory,'asset-inventory.json'))) continue;
    for (const asset of await loadCatalog(directory,root)) assets.set(asset.id,asset);
  }
  return assets;
}

export function publicAsset(asset) {
  const {file,native,prepare,...rest}=asset;
  return { ...rest, filename:path.basename(file), media:'/media/'+encodeURIComponent(asset.id),
    thumbnail:(asset.type==='image'?'/media/':'/thumb/')+encodeURIComponent(asset.id), crafts:Object.keys(native) };
}

// Old rough cuts use scene renders by ID. The gallery exposes the independently usable media only.
export function asComponent(asset) {
  if(asset.type==='audio') return {...publicAsset(asset),group:asset.id.startsWith('ROOM-')?'ambience':asset.group};
  if(asset.group==='vfx' && (asset.componentOnly || asset.id.startsWith('IMPORT-'))) return publicAsset(asset);
  return null;
}
