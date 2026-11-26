export const names = {filmcraft:'FilmCraft',effectcraft:'EffectCraft',figcraft:'FigCraft'};
const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
export async function request(url,options) {
  const response=await fetch(url,options);
  if(!response.ok) {
    const error=await response.text();
    let message=error;try { message=JSON.parse(error).error || error; } catch {}
    throw new Error(message || response.statusText);
  }
  return response;
}
export async function tool(name,input={}) {
  const response=await request('/api/tool',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,input})});
  return (await response.json()).result;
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
export async function mount(parent,scene,app,onSave) {
  const frame=document.createElement('iframe');
  frame.title=names[app];frame.dataset.app=app;
  frame.allow='autoplay; clipboard-read; clipboard-write; fullscreen; local-fonts';
  const url='/scene/'+encodeURIComponent(scene.id)+'/'+app;
  frame.src='/editors/'+app+'/?control&empty&nosw'+(app==='filmcraft'?'&host=parent':'');
  parent.prepend(frame);
  try {
    const initial=await (await request(url)).json();
    let api,adapter;
    const deadline=performance.now()+90000;
    while(performance.now()<deadline) {
      const win=frame.contentWindow;
      const error=win[app+'Load']?.error || win.document.querySelector('#figcraft_stopped')?.textContent;
      if(error) throw new Error(String(error));
      if(win[app] && win.sceneEditor && (app==='figcraft' ? !win.document.getElementById('figcraft_loading') :
        win[app+'Load']?.readyMs)) {api=win[app];adapter=win.sceneEditor;break;}
      await sleep(80);
    }
    if(!api) throw new Error(names[app]+' gagal membuka canvas. Coba Chrome atau Edge dengan akselerasi grafis.');
    const files=new Map(), paths=new Map();
    const importFile=async(file,src)=>{
      const local=new frame.contentWindow.File([file],file.name,{type:file.type});
      const imported=await adapter.importMedia(local);
      if(src) files.set(imported.path,src);
      return imported;
    };
    for(const entry of initial.files) {
      const response=await request(entry.url);
      const imported=await importFile(new File([await response.blob()],entry.path.split('/').pop()),entry.url);
      paths.set(entry.path,imported.path);
    }
    if(initial.doc) {
      let bytes=Uint8Array.from(atob(initial.doc),ch=>ch.charCodeAt(0));
      if(app!=='figcraft') {
        const doc=JSON.parse(new TextDecoder().decode(bytes));
        for(const ref of references(doc,app)) ref.path=paths.get(ref.path) || ref.path;
        bytes=new TextEncoder().encode(JSON.stringify(doc));
      }
      await adapter.restore(bytes,scene.name);
    } else if(app==='figcraft') {
      await api.execute('file.new',{name:scene.name});
    } else if(app==='effectcraft') {
      await api.execute('comp.new',{name:scene.name,width:1920,height:1080,duration:6.6,frameRate:30});
    }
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
    return {frame,api,adapter,importFile,checkpoint,get version(){return version;}};
  } catch(error) {frame.remove();throw error;}
}
