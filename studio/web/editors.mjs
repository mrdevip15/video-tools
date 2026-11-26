export const names = {filmcraft:'FilmCraft',effectcraft:'EffectCraft',figcraft:'FigCraft'};
const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function bounded(task,signal,timeout,message) {
  signal.throwIfAborted();
  const deadline=AbortSignal.any([signal,AbortSignal.timeout(timeout)]);
  let abort;
  const stopped=new Promise((_,reject)=>{
    abort=()=>reject(signal.aborted?signal.reason:new Error(message));
    deadline.addEventListener('abort',abort,{once:true});
  });
  try {
    return await Promise.race([Promise.resolve().then(task),stopped]);
  } finally {
    deadline.removeEventListener('abort',abort);
  }
}
export async function request(url,options) {
  const response=await fetch(url,options);
  if(!response.ok) {
    const error=await response.text();
    let message=error;try { message=JSON.parse(error).error || error; } catch {}
    throw Object.assign(new Error(message || response.statusText),{status:response.status});
  }
  return response;
}
export async function tool(name,input={}) {
  const response=await request('/api/tool',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,input})});
  return (await response.json()).result;
}
export async function editorTheme(api,app) {
  if(app==='figcraft') {
    const {dark}=await api.request('ui.inspect',{});
    return dark?'dark':'light';
  }
  const pref=await api.execute('prefs.get',{key:'appearance'});
  const mode=pref.appearanceMode;
  const dark=mode==='auto'?matchMedia('(prefers-color-scheme: dark)').matches:mode==='dark';
  const theme=(mode && (dark?pref.darkTheme:pref.lightTheme)) || pref.colorTheme || pref.theme;
  if(theme==='light') return 'light';
  if(app==='filmcraft' && theme==='dark') return 'medium';
  if(app==='effectcraft' && theme==='darker') return 'darker';
  return 'dark';
}
function base64(bytes) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.split(',')[1]);
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(new Blob([bytes]));
  });
}
function references(doc,app) {
  const items=app==='filmcraft'?doc.project.items:doc.items;
  return Object.values(items).map(it=>app==='filmcraft'?it.kind?.Media?.media?.File:it.kind)
    .filter(ref=>typeof ref?.path==='string' && ref.path);
}
export async function mount(parent,scene,app,onSave,signal,progress,{allowOffline=false}={}) {
  const preload=new AbortController();
  signal=AbortSignal.any([signal,preload.signal]);
  const frame=document.createElement('iframe');
  frame.title=names[app];frame.dataset.app=app;
  frame.allow='autoplay; clipboard-read; clipboard-write; fullscreen; local-fonts';
  const url='/scene/'+encodeURIComponent(scene.id)+'/'+app;
  frame.src='/editors/'+app+'/?control&empty&nosw'+(app==='filmcraft'?'&host=parent':'');
  parent.prepend(frame);
  try {
    const initial=await (await request(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(25000)])})).json();
    let api,adapter;
    const deadline=performance.now()+90000;
    while(performance.now()<deadline) {
      signal.throwIfAborted();
      const win=frame.contentWindow;
      const error=win[app+'Load']?.error || win.document.querySelector('#figcraft_stopped')?.textContent;
      if(error) throw new Error(String(error));
      if(win[app] && win.sceneEditor && (app==='figcraft' ? !win.document.getElementById('figcraft_loading') :
        win[app+'Load']?.readyMs)) {api=win[app];adapter=win.sceneEditor;break;}
      await sleep(80);
    }
    if(!api) throw new Error(names[app]+' gagal membuka canvas. Coba Chrome atau Edge dengan akselerasi grafis.');
    const active=(fn,message)=>bounded(fn,signal,25000,message);
    const files=new Map(), paths=new Map(), missing=[];
    const importFile=async(file,src)=>{
      const local=new frame.contentWindow.File([file],file.name,{type:file.type});
      const imported=await adapter.importMedia(local);
      if(src) files.set(imported.path,src);
      return imported;
    };
    const total=initial.files.length;
    let cursor=0,complete=0;
    async function downloadMedia(entry,filename) {
      const fetchFile=async()=>{
        const response=await request(entry.url,{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});
        return new File([await response.blob()],filename,{type:response.headers.get('Content-Type') || ''});
      };
      try {return await fetchFile();}
      catch(error) {
        signal.throwIfAborted();
        if(error.status && error.status<500) throw error;
        return fetchFile();
      }
    }
    async function prepareMedia() {
      while(cursor<total) {
        const entry=initial.files[cursor++];
        const filename=entry.path.split('/').pop();
        try {
          const file=await downloadMedia(entry,filename);
          const imported=await active(()=>importFile(file,entry.url),'Import media habis waktu.');
          paths.set(entry.path,imported.path);
          complete++;
        } catch(error) {
          signal.throwIfAborted();
          const reason=error.name==='TimeoutError'?'habis waktu setelah dicoba dua kali':error.message;
          if(!allowOffline) throw Object.assign(new Error(filename+' · '+reason,{cause:error}),{mediaFailure:true});
          missing.push(filename);
          // Keep the source mapping so saving the offline project never drops its original URL.
          files.set(entry.path,entry.url);
        }
        progress('Media siap '+complete+'/'+total+(missing.length?' · '+missing.length+' offline':''));
      }
    }
    if(total) {
      progress('Media siap 0/'+total);
      // Native import yields between clips. Limit parallel preloads to bound decoder and network work.
      const workers=app==='filmcraft'?Math.min(3,total):1;
      await Promise.all(Array.from({length:workers},prepareMedia));
    }
    progress('Membuka timeline');
    if(initial.doc) {
      let bytes=Uint8Array.from(atob(initial.doc),ch=>ch.charCodeAt(0));
      if(app!=='figcraft') {
        const doc=JSON.parse(new TextDecoder().decode(bytes));
        for(const ref of references(doc,app)) ref.path=paths.get(ref.path) || ref.path;
        bytes=new TextEncoder().encode(JSON.stringify(doc));
      }
      await active(()=>adapter.restore(bytes,scene.name),'Editor terlalu lama membuka '+scene.name+'.');
    } else if(app==='figcraft') {
      await active(()=>api.execute('file.new',{name:scene.name}),'FigCraft terlalu lama menyiapkan dokumen.');
    } else if(app==='effectcraft') {
      await active(()=>api.execute('comp.new',{name:scene.name,width:1920,height:1080,duration:6.6,frameRate:30}),
        'EffectCraft terlalu lama menyiapkan komposisi.');
    }
    signal.throwIfAborted();
    frame.contentWindow.addEventListener('keydown',event=>{
      if((event.ctrlKey||event.metaKey) && event.key.toLowerCase()==='s' && !event.shiftKey) {
        event.preventDefault();event.stopImmediatePropagation();onSave(app);
      }
    },true);
    let version=initial.version, previous=initial.doc;
    async function checkpoint() {
      const bytes=await adapter.checkpoint();
      const doc=await base64(bytes);
      if(doc===previous) return version;
      const deps=[];
      if(app!=='figcraft') {
        const used=new Set(references(JSON.parse(new TextDecoder().decode(bytes)),app).map(ref=>ref.path));
        for(const file of used) {
          let src=files.get(file);
          if(!src) {
            const content=await api.readFile(file);
            const saved=await request('/scene-blob?name='+encodeURIComponent(file.split('/').pop()),{method:'POST',body:content});
            src=(await saved.json()).url;files.set(file,src);
          }
          deps.push({path:file,url:src});
        }
      }
      const response=await request(url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({version,doc,files:deps})});
      version=(await response.json()).version;previous=doc;return version;
    }
    return {frame,api,adapter,importFile,checkpoint,missing,get version(){return version;}};
  } catch(error) {preload.abort();frame.remove();throw error;}
}
