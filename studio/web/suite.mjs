import {editorTheme,mount,names,request} from './editors.mjs';
import {presence} from './presence.mjs';
import {library} from './library.mjs';
import {filmMenu} from './film-menu.mjs';

const $=id=>document.getElementById(id);
const panes=new Map(), runtimes=new Map(), mounting=new Map(), queues=new Map(), offline=new Map();
let scene,scenes,editor='filmcraft',multi=false,switching=false,announce=()=>{};
let refreshGallery,filmTitle;
function status(message,error=false){$('status').textContent=message;$('status').title=message;$('status').classList.toggle('error',error);}
function report(err){status(err.message || String(err),true);}
function applyShellTheme() {
  document.body.dataset.craft=editor;
  document.body.dataset.theme=panes.get(editor).dataset.theme;
  const color=getComputedStyle(document.body).getPropertyValue('--craft-bar').trim();
  document.querySelector('meta[name=theme-color]').content=color;
}
function showMediaRecovery() {
  const files=offline.get(editor) || [];
  $('recover-media').hidden=!files.length;
  $('recover-media').title=files.join('\n');
}
async function load(app,{allowOffline=false}={}) {
  if(runtimes.has(app)) return runtimes.get(app);
  if(switching) throw new DOMException('Scene sedang berganti.','AbortError');
  const pane=panes.get(app), mask=pane.querySelector('.loading');
  const target=scene,controller=new AbortController();
  const progress=label=>{mask.textContent=names[app]+' · '+target.name+' · '+label+'…';};
  mounting.set(app,controller);
  mask.hidden=false;progress('Memulai editor');
  const promise=mount(pane.querySelector('.surface'),target,app,saveOne,controller.signal,progress,{allowOffline}).then(r=>{
    let pending=false,timer;
    r.syncTheme=async()=>{
      if(pending || !r.frame.isConnected) return;
      pending=true;
      try {
        const theme=await editorTheme(r.api,app);
        if(!r.frame.isConnected) return;
        pane.dataset.theme=theme;
        if(editor===app) applyShellTheme();
      } catch {} finally {pending=false;}
    };
    function themeAfterInput() {
      clearTimeout(timer);
      timer=setTimeout(r.syncTheme,140);
    }
    r.frame.contentWindow.addEventListener('pointerup',themeAfterInput,true);
    r.frame.contentWindow.addEventListener('keyup',themeAfterInput,true);
    void r.syncTheme();
    mask.hidden=true;
    offline.set(app,r.missing);
    if(editor===app) {
      showMediaRecovery();
      status(target.name+(r.missing.length?' · '+r.missing.length+' media offline':''));
    }
    return r;
  }).catch(error=>{
    runtimes.delete(app);
    if(controller.signal.aborted) {mask.hidden=true;throw error;}
    const message=error.name==='TimeoutError'?'Pemuatan media habis waktu.':'';
    mask.replaceChildren(document.createTextNode(message || error.message));
    const retry=document.createElement('button');retry.textContent='Coba lagi';
    retry.onclick=()=>focus(app);mask.append(retry);
    if(error.mediaFailure) {
      const skip=document.createElement('button');skip.textContent='Buka dengan media offline';
      skip.onclick=()=>load(app,{allowOffline:true}).catch(report);mask.append(skip);
    }
    throw error;
  }).finally(()=>mounting.delete(app));
  runtimes.set(app,promise);return promise;
}
function run(app,fn) {
  if(switching) return Promise.reject(new Error('Scene sedang berganti.'));
  const task=(queues.get(app)||Promise.resolve()).then(async()=>{
    const runtime=await load(app);
    if(switching) throw new DOMException('Scene sedang berganti.','AbortError');
    return fn(runtime);
  });
  queues.set(app,task.catch(()=>{}));return task;
}
function focus(app) {
  if(switching || !scene) return;
  editor=app;
  applyShellTheme();
  for(const [id,pane] of panes) {
    pane.classList.toggle('current',id===app);
    pane.inert=!multi && id!==app;
  }
  document.querySelectorAll('[data-tab]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.tab===app)));
  $('transfer').hidden=app==='filmcraft';
  $('compact-film').hidden=app!=='filmcraft' && !multi;
  $('transfer').textContent=app==='figcraft'?'Kirim artwork ke EffectCraft':'Kirim komposisi ke FilmCraft';
  showMediaRecovery();
  announce();
  return load(app).then(runtime=>{void runtime.syncTheme();return runtime;})
    .catch(error=>{if(error.name!=='AbortError') report(error);});
}
function saveOne(app) {return run(app,r=>r.checkpoint()).then(()=>status(scene.name+' · Tersimpan')).catch(report);}
async function saveAll() {
  const ready=[...runtimes.keys()].filter(app=>!mounting.has(app));
  if(!ready.length) throw new Error('Belum ada editor yang siap disimpan.');
  await Promise.all(ready.map(app=>run(app,r=>r.checkpoint())));
  status(scene.name+' · Tersimpan');
}
async function setScene(next,nextEditor=editor,{reload=false}={}) {
  if(switching || !next) return;
  if(scene?.id===next.id && !reload) {if(nextEditor!==editor) await focus(nextEditor);return;}
  $('scene').disabled=true;switching=true;
  try {
    const ready=[...runtimes].filter(([app])=>!mounting.has(app));
    const pending=[...mounting].map(([app,controller])=>{
      controller.abort();return runtimes.get(app);
    });
    await Promise.allSettled(pending);
    await Promise.all(queues.values());
    for(const [,promise] of ready) await (await promise).checkpoint();
    for(const pane of panes.values()) pane.querySelector('iframe')?.remove();
    runtimes.clear();queues.clear();offline.clear();scene=next;
    localStorage.setItem('craft.studio.scene',scene.id);filmTitle(scene);
    status('Membuka '+scene.name+'…');
  } finally {switching=false;$('scene').value=scene?.id || '';$('scene').disabled=false;announce();}
  void focus(nextEditor);
  if(multi) Promise.all(Object.keys(names).map(load)).catch(error=>{if(error.name!=='AbortError') report(error);});
}
async function transfer() {
  const source=editor;
  $('transfer').disabled=true;
  try {
    if(source==='figcraft') {
      const art=await run(source,async r=>{const image=await r.adapter.artwork();await r.checkpoint();return image;});
      await run('effectcraft',async r=>{
        const file=new File([art],'Artwork-'+crypto.randomUUID().slice(0,8)+'.png',{type:'image/png'});
        const imported=await r.importFile(file);
        await r.api.execute('layer.addItem',{item:imported.item,index:1,time:0});
        await r.checkpoint();
      });
      await focus('effectcraft');status('Artwork masuk sebagai layer komposisi.');
    } else if(source==='effectcraft') {
      status('Merender komposisi aktif…');
      const output=await run(source,async r=>{await r.checkpoint();return r.adapter.movie(progress=>status('EffectCraft · '+progress));});
      await run('filmcraft',async r=>{
        const movie=await (await request(output)).blob();
        const file=new File([movie],'Composition-'+crypto.randomUUID().slice(0,8)+'.mp4',{type:'video/mp4'});
        const imported=await r.importFile(file,output);
        const seq=await r.api.execute('sequence.inspect',{});
        const clips=seq.video?.[0]?.items?.filter(i=>i.clip) || [];
        const selected=clips.filter(c=>seq.selection?.includes(c.clip));
        if(selected.length || clips.length===1) {
          await r.api.execute('clip.replaceFromBin',{item:imported.item,clips:(selected.length?selected:clips).map(c=>c.clip),keepSourceIn:true});
        } else {
          await r.api.execute('timeline.place',{item:imported.item,track:'new',time:seq.playhead || 0,video:true,audio:false});
        }
        await r.checkpoint();
      });
      await focus('filmcraft');status('Komposisi sudah masuk ke timeline FilmCraft.');
    }
  } finally {$('transfer').disabled=false;}
}
for(const [app,name] of Object.entries(names)) {
  const pane=document.createElement('section');pane.className='editor-pane';pane.dataset.editor=app;pane.dataset.craft=app;
  pane.dataset.theme=app==='figcraft' && !matchMedia('(prefers-color-scheme: dark)').matches?'light':'dark';
  pane.innerHTML='<button class="pane-label"></button><div class="editor-scroll" tabindex="0"><div class="surface"><div class="cursors"></div></div></div><div class="loading" hidden></div>';
  pane.firstChild.textContent=name;pane.firstChild.onclick=()=>focus(app);
  pane.querySelector('.editor-scroll').setAttribute('aria-label','Area editor '+name);
  $('canvases').append(pane);panes.set(app,pane);
}
filmTitle=filmMenu(panes.get('filmcraft'),{run,report,onAppearance:()=>runtimes.get('filmcraft')?.then(r=>r.syncTheme()).catch(()=>{})});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{
  for(const promise of runtimes.values()) promise.then(r=>r.syncTheme()).catch(()=>{});
});
function drawer(which) {
  const open=which && ($('drawer').hidden || $(which).hidden);
  $('drawer').hidden=!open;$('crew').hidden=which!=='crew';$('assets').hidden=which!=='assets';
  const galleryOpen=open && which==='assets';
  $('drawer').classList.toggle('gallery',Boolean(galleryOpen));
  $('library').setAttribute('aria-expanded',String(Boolean(galleryOpen)));
  if(galleryOpen) refreshGallery?.().catch(report);
  else $('preview').querySelector('audio,video')?.pause();
  $('panel-title').textContent=which==='crew'?'Aktivitas agen':'Galeri aset';
}
document.querySelectorAll('[data-tab]').forEach(btn=>btn.onclick=()=>focus(btn.dataset.tab));
$('multi').onclick=()=>{
  if(switching || !scene) return;
  multi=!multi;$('multi').setAttribute('aria-pressed',String(multi));$('canvases').classList.toggle('mosaic',multi);
  $('compact-film').hidden=editor!=='filmcraft' && !multi;
  if(multi) Promise.all(Object.keys(names).map(load)).catch(error=>{if(error.name!=='AbortError') report(error);});
  for(const [id,pane] of panes) pane.inert=!multi && id!==editor;
};
$('library').onclick=()=>drawer('assets');$('agents').onclick=()=>drawer('crew');$('close').onclick=()=>drawer(null);
$('endpoint').textContent=location.origin+'/mcp';
$('copy').onclick=()=>navigator.clipboard.writeText($('endpoint').textContent).then(()=>status('URL MCP disalin.')).catch(report);
$('save').onclick=()=>saveAll().catch(report);$('transfer').onclick=()=>transfer().catch(report);
$('recover-media').onclick=()=>setScene(scene,editor,{reload:true}).catch(report);
addEventListener('message',event=>{
  if(event.origin!==location.origin || event.source!==panes.get('filmcraft').querySelector('iframe')?.contentWindow) return;
  const msg=event.data;
  if(msg?.type!=='filmcraft:save' || msg.name==='Studio checkpoint.fcproj') return;
  if(/\.fcproj$/i.test(msg.name)) {saveOne('filmcraft');return;}
  if(!msg.bytes) return;
  const link=document.createElement('a');link.download=msg.name;link.href=URL.createObjectURL(new Blob([msg.bytes]));
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
});
async function refreshScenes() {
  const list=await (await request('/api/scenes')).json();
  if(scenes && list.length===scenes.length && list.every((s,i)=>s.id===scenes[i].id)) return;
  scenes=list;$('scene').replaceChildren(...scenes.map(s=>new Option(s.name,s.id)));
  if(scene) $('scene').value=scene.id;
}
try {
  await refreshScenes();
  const wanted=new URLSearchParams(location.search).get('scene')||localStorage.getItem('craft.studio.scene')||'C';
  const initial=scenes.find(s=>s.id===wanted)||scenes[0];
  $('scene').onchange=()=>setScene(scenes.find(s=>s.id===$('scene').value)).catch(report);
  $('scene').onfocus=()=>refreshScenes().catch(report);
  announce=presence({scene:()=>scene,active:()=>editor,pane:id=>panes.get(id),focus,run});
  await setScene(initial);
  refreshGallery=await library({run,focus,status,report,refreshScenes,
    openScene:async next=>{await setScene(next,'filmcraft');drawer(null);}});
  if(new URLSearchParams(location.search).get('panel')==='assets' && $('drawer').hidden) drawer('assets');
} catch(error) {report(error);}
