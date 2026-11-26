import { createHash, randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import path from 'node:path';
import { run } from '../engine.mjs';

const kinds = ['filmcraft','effectcraft','figcraft'];
const mediaExt = /^\.(mp4|mov|m4v|webm|mkv|wav|mp3|m4a|aac|flac|ogg|aiff?|png|webp|jpe?g|gif|svg|tiff?)$/i;
const invalid = (message,status=400) => Object.assign(new Error(message),{status});
const hash = input => createHash('sha256').update(input).digest('hex');
const mediaName=filename=>path.parse(filename).name.replace(/^[a-f\d]{8}-/i,'');
async function optional(file) {
  try { return await readFile(file); }
  catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}

export async function createScenes(root, work, engine) {
  const directory = path.join(work, 'craft-scenes');
  const blobs = path.join(directory, 'media');
  await mkdir(blobs, {recursive:true});
  const sources = new Map(), building = new Map(), manifests = new Map();
  const localMedia=actual=>[root,path.join(work,'media')].some(dir=>{
    const relative=path.relative(dir,actual);
    return relative!=='..' && !relative.startsWith('..'+path.sep) && !path.isAbsolute(relative);
  });
  async function register(actual,app,{allowMissing=false}={}) {
    const info=await stat(actual).catch(error=>{
      if(allowMissing && error.code==='ENOENT') return null;
      throw error;
    });
    const {mtimeMs,size}=info || {},extension=path.extname(actual).toLowerCase();
    const proxy=app==='filmcraft' && /\.(wav|mp3|flac|ogg|aiff?)$/.test(extension) ? 'audio' :
      extension==='.mov' && size>32*1024*1024 ? 'video' : null;
    const key=hash(actual+'|'+mtimeMs+'|'+size);
    const ext=proxy==='audio'?'.m4a':proxy==='video'?'.mp4':extension;
    sources.set(key+ext,{actual,proxy,wasMissing:!info});
    return {name:key.slice(0,8)+'-'+path.parse(actual).name+ext,url:'/scene-media/'+key+ext};
  }
  const assets = engine.operations.list_assets();
  const originals = assets.filter(asset => asset.group === 'edit' && asset.crafts.includes('filmcraft'))
    .map(asset => ({id:asset.id,name:asset.name,crafts:asset.crafts}));
  if (!originals.length) originals.push({id:'untitled',name:'Untitled',crafts:[]});
  const scenes=()=>originals.concat([...engine.jobs.values()].filter(j=>j.state==='done' && j.scene).map(j=>j.scene));
  const check = (id, app) => {
    if (!scenes().some(scene => scene.id === id) || !kinds.includes(app)) throw invalid('Scene atau editor tidak ditemukan.',404);
    return path.join(directory,id+'-'+app+'.json');
  };
  async function original(id, app) {
    if (id === 'untitled') return {doc:null,files:[]};
    const draft=id.startsWith('draft-') && engine.jobs.get(id.slice(6));
    let source=draft ? (app==='filmcraft'?draft.file:null) : engine.asset(id).native[app];
    if (!source && app === 'figcraft' && assets.some(a => a.id === 'VFX-'+id)) source = engine.asset('VFX-'+id).native.figcraft;
    if (!source) return {doc:null,files:[]};
    const bytes = await readFile(source);
    if (app === 'figcraft') return {doc:bytes.toString('base64'),files:[]};
    const doc = JSON.parse(bytes);
    const items = app === 'filmcraft' ? doc.project.items : doc.items;
    const files = new Map();
    for (const item of Object.values(items)) {
      const ref = app === 'filmcraft' ? item.kind?.Media?.media?.File : item.kind;
      if (typeof ref?.path !== 'string' || !ref.path) continue;
      const requested=path.resolve(path.dirname(source),ref.path);
      const actual=await realpath(requested).catch(error=>{if(error.code==='ENOENT') return requested;throw error;});
      if (!localMedia(actual) || !mediaExt.test(path.extname(actual))) {
        throw invalid('Media proyek berada di luar library: '+path.basename(actual));
      }
      const {name,url}=await register(actual,app,{allowMissing:true});
      ref.path = (app === 'filmcraft'?'/files/':'/')+name;
      files.set(ref.path,{path:ref.path,url});
    }
    return {doc:Buffer.from(JSON.stringify(doc)).toString('base64'),files:[...files.values()]};
  }
  const load = async (id,app) => {
    const file = check(id,app);
    const key = id+'-'+app;
    // Register the source media after every restart, including when a saved revision exists.
    if (!manifests.has(key)) manifests.set(key,original(id,app).catch(error=>{manifests.delete(key);throw error;}));
    const base = await manifests.get(key);
    const saved = await optional(file);
    if(!saved) return {...base,version:0};
    const state=JSON.parse(saved);
    for(const file of state.files) {
      const token=file.url.startsWith('/scene-media/') && file.url.split('/').at(-1);
      if(!token || sources.has(token)) continue;
      const originals=base.files.filter(entry=>mediaName(entry.path)===mediaName(file.path));
      if(originals.length!==1) continue;
      const source=sources.get(originals[0].url.split('/').at(-1));
      if(!source?.wasMissing) continue;
      const extension=path.extname(token);
      const proxy=extension===path.extname(source.actual).toLowerCase()?null:extension==='.m4a'?'audio':'video';
      sources.set(token,{...source,proxy});
    }
    return state;
  };
  let saving = Promise.resolve();
  function save(id,app,state) {
    const file = check(id,app);
    const op = saving.then(async () => {
      if (typeof state.doc!=='string' || !Array.isArray(state.files) || !Number.isInteger(state.version) ||
        state.files.some(f=>typeof f.path!=='string' || !/^\/(?:scene-(?:media|blob)\/[a-f\d]{64}\.[a-z\d]+|media\/[\w%-]+)$/.test(f.url))) {
        throw invalid('Dokumen atau referensi media tidak valid.');
      }
      const bytes = await optional(file);
      const current = bytes ? JSON.parse(bytes) : {version:0};
      if (current.version!==state.version) throw invalid('Scene berubah di sesi lain. Muat ulang sebelum menyimpan.',409);
      const version = current.version+1;
      const temp = file+'.'+randomUUID()+'.tmp';
      await writeFile(temp,JSON.stringify({version,doc:state.doc,files:state.files}));
      await rename(temp,file);
      return {version};
    });
    saving = op.catch(()=>{});
    return op;
  }
  async function media(token,uploaded) {
    if (!/^[a-f\d]{64}\.[a-z\d]+$/.test(token)) throw invalid('Media tidak ditemukan.',404);
    if (uploaded) return path.join(blobs,token);
    const source = sources.get(token);
    if (!source) throw invalid('Media tidak ditemukan.',404);
    if(source.wasMissing) {
      const actual=await realpath(source.actual);
      if(!localMedia(actual)) throw invalid('Media proyek berada di luar library.');
    }
    if (!source.proxy) return source.actual;
    const target = path.join(directory,token);
    if (await stat(target).catch(()=>null)) return target;
    if (!building.has(token)) {
      const tmp = path.join(directory,randomUUID()+path.extname(token));
      const codecs=source.proxy==='audio'?['-vn','-c:a','aac','-b:a','320k']:['-map','0:v:0','-map','0:a?',
        '-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-c:a','aac'];
      building.set(token,run('ffmpeg',['-nostdin','-v','error','-i',source.actual,...codecs,'-movflags','+faststart',tmp])
        .then(()=>rename(tmp,target)).finally(async()=>{building.delete(token);await rm(tmp,{force:true});}));
    }
    await building.get(token);
    return target;
  }
  async function upload(req,name) {
    const ext = path.extname(name).toLowerCase();
    if (!mediaExt.test(ext)) throw invalid('Format media tidak didukung.');
    const tmp = path.join(blobs,randomUUID()+'.tmp'), digest = createHash('sha256');
    let size = 0;
    try {
      await pipeline(req,new Transform({transform(chunk,enc,next){
        size+=chunk.length;
        if (size>1024**3) return next(invalid('Media melebihi 1 GiB.',413));
        digest.update(chunk);next(null,chunk);
      }}),createWriteStream(tmp,{flags:'wx'}));
      const token = digest.digest('hex')+ext;
      await rename(tmp,path.join(blobs,token));
      return {url:'/scene-blob/'+token};
    } finally { await rm(tmp,{force:true}); }
  }
  return {scenes,load,save,media,upload,registerAsset:async id=>register(await engine.file(id),'filmcraft')};
}
