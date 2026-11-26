import {mount,names,request} from './editors.mjs';
import {presence} from './presence.mjs';
import {library} from './library.mjs';
import {filmMenu} from './film-menu.mjs';

const $=id=>document.getElementById(id);
const panes=new Map(), runtimes=new Map(), queues=new Map();
let scene,scenes,editor='filmcraft',multi=false,switching=false,announce=()=>{};
let refreshGallery,filmTitle;
function status(message,error=false){$('status').textContent=message;$('status').title=message;$('status').classList.toggle('error',error);}
function report(err){status(err.message || String(err),true);}
async function load(app) {
  if(runtimes.has(app)) return runtimes.get(app);
  const pane=panes.get(app), mask=pane.querySelector('.loading');
  mask.hidden=false;mask.textContent='Membuka '+names[app]+' · '+scene.name+'…';
  const promise=mount(pane.querySelector('.surface'),scene,app,saveOne).then(r=>{
    mask.hidden=true;return r;
  }).catch(error=>{
    runtimes.delete(app);
    mask.replaceChildren(document.createTextNode(error.message));
    const retry=document.createElement('button');retry.textContent='Coba lagi';
    retry.onclick=()=>load(app).catch(report);mask.append(retry);throw error;
  });
  runtimes.set(app,promise);return promise;
}
function run(app,fn) {
  if(switching) return Promise.reject(new Error('Scene sedang berganti.'));
  const task=(queues.get(app)||Promise.resolve()).then(async()=>fn(await load(app)));
  queues.set(app,task.catch(()=>{}));return task;
}
function focus(app) {
  editor=app;
  for(const [id,pane] of panes) {
    pane.classList.toggle('current',id===app);
    pane.inert=!multi && id!==app;
  }
  document.querySelectorAll('[data-tab]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.tab===app)));
  $('transfer').hidden=app==='filmcraft';
  $('compact-film').hidden=app!=='filmcraft' && !multi;
  $('transfer').textContent=app==='figcraft'?'Kirim artwork ke EffectCraft':'Kirim komposisi ke FilmCraft';
  announce();return load(app).catch(report);
}
function saveOne(app) {return run(app,r=>r.checkpoint()).then(()=>status(scene.name+' · Tersimpan')).catch(report);}
async function saveAll() {
  await Promise.all([...runtimes].map(([app])=>run(app,r=>r.checkpoint())));
  status(scene.name+' · Tersimpan');
}
async function setScene(next,nextEditor=editor) {
  if(switching) return;
  if(scene?.id===next.id) {if(nextEditor!==editor) await focus(nextEditor);return;}
  $('scene').disabled=true;switching=true;
  try {
    await Promise.all(queues.values());
    for(const promise of runtimes.values()) await (await promise).checkpoint();
    for(const pane of panes.values()) pane.querySelector('iframe')?.remove();
    runtimes.clear();queues.clear();scene=next;
    localStorage.setItem('craft.studio.scene',scene.id);filmTitle(scene);
    await focus(nextEditor);
    if(multi) await Promise.all(Object.keys(names).map(load));
    if(runtimes.has(editor)) status(scene.name);
  } finally {switching=false;$('scene').value=scene?.id || '';$('scene').disabled=false;announce();}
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
  const pane=document.createElement('section');pane.className='editor-pane';pane.dataset.editor=app;
  pane.innerHTML='<button class="pane-label"></button><div class="editor-scroll" tabindex="0"><div class="surface"><div class="cursors"></div></div></div><div class="loading" hidden></div>';
  pane.firstChild.textContent=name;pane.firstChild.onclick=()=>focus(app);
  pane.querySelector('.editor-scroll').setAttribute('aria-label','Area editor '+name);
  $('canvases').append(pane);panes.set(app,pane);
}
filmTitle=filmMenu(panes.get('filmcraft'),{run,report});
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
  multi=!multi;$('multi').setAttribute('aria-pressed',String(multi));$('canvases').classList.toggle('mosaic',multi);
  $('compact-film').hidden=editor!=='filmcraft' && !multi;
  if(multi) Promise.all(Object.keys(names).map(load)).catch(report);
  for(const [id,pane] of panes) pane.inert=!multi && id!==editor;
};
$('library').onclick=()=>drawer('assets');$('agents').onclick=()=>drawer('crew');$('close').onclick=()=>drawer(null);
$('endpoint').textContent=location.origin+'/mcp';
$('copy').onclick=()=>navigator.clipboard.writeText($('endpoint').textContent).then(()=>status('URL MCP disalin.')).catch(report);
$('save').onclick=()=>saveAll().catch(report);$('transfer').onclick=()=>transfer().catch(report);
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
  const ready=setScene(initial);
  refreshGallery=await library({run,focus,status,report,refreshScenes,
    openScene:async next=>{await setScene(next,'filmcraft');drawer(null);}});
  if(new URLSearchParams(location.search).get('panel')==='assets' && $('drawer').hidden) drawer('assets');
  await ready;
  $('scene').onchange=()=>setScene(scenes.find(s=>s.id===$('scene').value)).catch(report);
  $('scene').onfocus=()=>refreshScenes().catch(report);
  announce=presence({scene:()=>scene,active:()=>editor,pane:id=>panes.get(id),focus,run});
} catch(error) {report(error);}
