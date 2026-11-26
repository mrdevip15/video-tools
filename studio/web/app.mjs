const $=id=>document.getElementById(id);
const screen=$('screen'), video=$('source-video'), audio=$('source-audio');
const assetMap=new Map();
const timelineAudio=new Map();
const labels={video:'Video',edit:'Video',vo:'VO',music:'Musik',sfx:'SFX',vfx:'VFX'};
const trackNames=['video','vo','music','sfx'];
const fps=30;
let workspace, project, selectedAsset, selectedClip, panel='edit', group='all', mode='program';
let time=0, playing=false, clockStart=0, animation=0, gridOffset=84;
let dragging=false, busy=false, analysis, analysisBusy=false, nativePreview, nativeBusy=false;
let selectedNative='effectcraft';
const number=seconds=>Number(seconds.toFixed(3));
const currentAsset=()=>assetMap.get(mode==='source'?selectedAsset:(clip()?.assetId||selectedAsset));
const clip=()=>project?.clips.find(item=>item.id===selectedClip);

function element(tag,text,attrs={}) {
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  for(const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  return node;
}
function button(text,callback,variant='secondary') {
  const result=element('button',text,{type:'button',class:'button '+variant});
  result.addEventListener('click',callback);
  return result;
}
function format(units,frames=false) {
  const all=Math.max(0,Math.round(units*fps));
  const seconds=Math.floor(all/fps);
  return [Math.floor(seconds/60),seconds%60,...(frames?[all%fps]:[])].map(n=>String(n).padStart(2,'0')).join(':');
}
async function request(url,options) {
  const response=await fetch(url,options);
  const data=await response.json();
  if(!response.ok) throw Object.assign(new Error(data.error||'Permintaan gagal.'),{status:response.status});
  return data;
}
const tool=async(name,input={})=>(await request('/api/tool',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,input})
})).result;
function status(text,error=false,href,downloadLabel='Unduh MP4') {
  const host=$('status');
  host.classList.toggle('error',error);
  host.replaceChildren(document.createTextNode(text));
  if(href) host.append(element('a',downloadLabel,{href}));
}
function selectButtons(query,key,value) {
  document.querySelectorAll(query).forEach(node=>node.setAttribute('aria-pressed',String(node.dataset[key]===value)));
}
function renderAssets() {
  const query=$('search').value.trim().toLocaleLowerCase();
  const list=[...assetMap.values()].filter(asset=>(group==='all'||asset.group===group)&&
    (asset.name+' '+asset.id+' '+asset.detail).toLocaleLowerCase().includes(query));
  $('asset-count').textContent=list.length+' aset';
  $('assets').replaceChildren(...list.map(asset=>{
    const card=element('button',undefined,{type:'button',class:'asset-card','data-kind':asset.group,'data-asset':asset.id,
      'aria-pressed':String(selectedAsset===asset.id&&mode==='source'),title:asset.name});
    const art=element('span',asset.type==='audio'?(asset.group==='vo'?'◉':asset.group==='sfx'?'✦':'♪'):'',
      {class:'asset-art'+(asset.type==='audio'?' audio':''),'aria-hidden':'true'});
    if(asset.type==='video') art.append(element('img',undefined,{src:asset.thumbnail,alt:'',loading:'lazy',decoding:'async'}));
    const note=element('span',undefined,{class:'asset-info'});
    const choice=project?.choices?.[asset.id];
    note.append(element('strong',asset.name),element('small',labels[asset.group]+' · '+format(asset.duration)+
      (choice==='keep'?' · Masuk':choice==='exclude'?' · Keluar':'')));
    card.append(art,note);
    card.addEventListener('click',()=>openAsset(asset));
    card.draggable=true;
    card.addEventListener('dragstart',event=>event.dataTransfer.setData('application/x-studio-asset',asset.id));
    return card;
  }));
  if(!list.length) $('assets').append(element('p','Aset tidak ditemukan.',{class:'empty'}));
}

function openAsset(asset) {
  stop();
  mode='source';
  selectedAsset=asset.id;
  selectedClip=undefined;
  nativePreview=undefined;
  video.pause();
  audio.pause();
  video.hidden=asset.type!=='video';
  $('audio-preview').hidden=asset.type!=='audio';
  screen.hidden=true;
  $('monitor-empty').hidden=true;
  $('mode-label').textContent='PREVIEW ASET';
  $('monitor-label').textContent=asset.name;
  $('program').hidden=false;
  $('transport').hidden=true;
  if(asset.type==='video') {
    video.src=asset.media;
    video.poster=asset.thumbnail;
  } else {
    $('audio-name').textContent=asset.name;
    audio.src=asset.media;
  }
  renderAssets();
  renderInspector();
  renderTimeline();
}
function program() {
  if(mode==='program') return;
  mode='program';
  audio.pause();
  video.pause();
  video.hidden=true;
  $('audio-preview').hidden=true;
  $('mode-label').textContent='MONITOR';
  $('monitor-label').textContent='Timeline';
  $('program').hidden=true;
  $('transport').hidden=false;
  renderAssets();
  syncPicture(true);
  renderInspector();
}
function activeAt(item) { return time+1e-7>=item.start && time<item.start+item.duration-1e-7; }
function align(media,asset,position,force) {
  if(media.dataset.asset!==asset.id) {
    media.dataset.asset=asset.id;
    if(media===screen) screen.poster=asset.thumbnail;
    media.src=asset.media;
  }
  if(force || Math.abs((media.currentTime||0)-position)>.17) {
    try { media.currentTime=Math.max(0,position); } catch {}
  }
  if(playing&&media.paused) void media.play().catch(()=>{});
  if(!playing&&!media.paused) media.pause();
}
function syncPicture(force=false) {
  if(!project||mode!=='program') return;
  let picture=project.clips.find(item=>item.track==='video'&&activeAt(item));
  if(!playing&&Math.abs(time-project.duration)<1e-5) {
    picture ??= project.clips.find(item=>item.track==='video'&&Math.abs(item.start+item.duration-time)<1e-5);
  }
  const asset=assetMap.get(picture?.assetId);
  screen.hidden=!asset;
  $('monitor-empty').hidden=Boolean(asset);
  if(asset) {
    screen.muted=!picture.sourceAudio||picture.muted||picture.gain===0;
    screen.volume=Math.min(1,picture.gain);
    screen.style.filter=workspace.looks[picture.look]?.css||'none';
    align(screen,asset,picture.sourceIn+Math.min(time-picture.start,picture.duration-1/fps),force);
  } else screen.pause();
  for(const [id,media] of timelineAudio) {
    if(!project.clips.some(item=>item.id===id)) { media.pause(); media.removeAttribute('src'); timelineAudio.delete(id); }
  }
  for(const item of project.clips) {
    if(item.track==='video') continue;
    const use=activeAt(item)&&!item.muted&&item.gain>0;
    const entry=assetMap.get(item.assetId);
    let media=timelineAudio.get(item.id);
    if(use&&entry) {
      if(!media) { media=new Audio(); timelineAudio.set(item.id,media); }
      media.volume=Math.min(1,item.gain);
      align(media,entry,item.sourceIn+time-item.start,force);
    } else media?.pause();
  }
  updateCursor();
}
function updateCursor() {
  const cursor=$('lane-grid').querySelector('.playhead');
  if(cursor) cursor.style.left=gridOffset+time*Number($('zoom').value)+'px';
  $('clock').value=format(time,true);
  $('split').disabled=!(clip()&&time>clip().start+.04&&time<clip().start+clip().duration-.04);
}
function seek(value) {
  if(!project) return;
  time=Math.max(0,Math.min(project.duration,value));
  if(playing) clockStart=performance.now()-time*1000;
  syncPicture(true);
}
function tick(now) {
  if(!playing) return;
  time=Math.min(project.duration,(now-clockStart)/1000);
  if(time>=project.duration) return stop();
  syncPicture();
  animation=requestAnimationFrame(tick);
}
function stop() {
  playing=false;
  cancelAnimationFrame(animation);
  $('play').textContent='▶';
  $('play').setAttribute('aria-label','Putar');
  screen.pause();
  for(const media of timelineAudio.values()) media.pause();
  updateCursor();
}
function play() {
  if(mode!=='program'||!project?.duration) return;
  if(playing) return stop();
  if(time>=project.duration-1/fps) seek(0);
  playing=true;
  clockStart=performance.now()-time*1000;
  $('play').textContent='❚❚';
  $('play').setAttribute('aria-label','Jeda');
  syncPicture(true);
  animation=requestAnimationFrame(tick);
}

async function edit(name,params) {
  if(busy) return;
  busy=true;
  try {
    accept(await tool(name,{...params,revision:project.revision}));
    if(name==='set_asset_choice') renderAssets();
    status('Perubahan disimpan.');
  } catch(error) {
    status(error.message,true);
    if(error.status===409) accept(await request('/api/project'));
  } finally { busy=false; }
}
function selectClip(item) {
  selectedClip=item.id;
  selectedAsset=item.assetId;
  nativePreview=undefined;
  program();
  renderInspector();
  renderTimeline();
}
function showPanel(name) {
  panel=name;
  selectButtons('[data-panel]','panel',panel);
  renderInspector();
}
function laneTime(event) {
  return (event.clientX-$('lane-grid').getBoundingClientRect().left-gridOffset)/Number($('zoom').value);
}
async function addAsset(asset,start,track) {
  if(!asset) return;
  const useTrack=track||(asset.type==='video'?'video':asset.group);
  const ids=new Set(project.clips.map(item=>item.id));
  await edit('add_clip',{assetId:asset.id,track:useTrack,
    ...(start!==undefined?{start:Math.max(0,start)}:useTrack==='video'?{}:{start:time})});
  const added=project.clips.find(item=>!ids.has(item.id)&&item.assetId===asset.id);
  if(added) { selectClip(added); seek(added.start); }
}
function marksForTimeline() {
  if(!analysis) return [];
  const {assetId,result}=analysis;
  const markers=result.beats?.length?result.beats:result.onsets||[];
  const instances=project.clips.filter(item=>item.assetId===assetId);
  return instances.flatMap(item=>markers.map(mark=>mark.timeSeconds).filter(value=>
    value>=item.sourceIn&&value<item.sourceIn+item.duration).map(value=>item.start+value-item.sourceIn)).slice(0,600);
}
function renderTimeline() {
  if(!project) return;
  const grid=$('lane-grid');
  const zoom=Number($('zoom').value);
  gridOffset=matchMedia('(max-width:760px)').matches?68:84;
  const visible=Math.max(6,($('lane-scroll').clientWidth-gridOffset)/zoom);
  const layout=Math.max(visible,project.duration+2);
  const tickStep=Math.max(zoom<55?2:1,Math.ceil(layout/380));
  grid.style.setProperty('--step',tickStep*zoom+'px');
  grid.style.setProperty('--grid-width',Math.ceil(gridOffset+layout*zoom)+'px');
  grid.replaceChildren();
  for(const track of ['ruler',...trackNames]) {
    const lane=element('div',undefined,{class:'lane '+track});
    const body=element('div',undefined,{class:'lane-body'});
    lane.append(element('div',track==='ruler'?'TIME':labels[track],{class:'lane-label'}),body);
    grid.append(lane);
    if(track==='ruler') {
      for(let value=0;value<=layout;value+=tickStep) {
        const tick=element('span',format(value),{class:'tick'});
        tick.style.left=value*zoom+'px';
        body.append(tick);
      }
      for(const at of marksForTimeline()) {
        const mark=element('span',undefined,{class:'marker','aria-hidden':'true'});
        mark.style.left=at*zoom+'px';
        body.append(mark);
      }
    } else {
      body.addEventListener('dragover',event=>{if(event.dataTransfer.types.includes('application/x-studio-asset'))event.preventDefault();});
      body.addEventListener('drop',event=>{
        event.preventDefault();
        void addAsset(assetMap.get(event.dataTransfer.getData('application/x-studio-asset')),laneTime(event),track);
      });
      const ends=[];
      for(const item of project.clips.filter(entry=>entry.track===track)) {
        const entry=assetMap.get(item.assetId);
        let sublane=ends.findIndex(end=>end<=item.start+.001);
        if(sublane<0) sublane=ends.length;
        ends[sublane]=item.start+item.duration;
        const block=element('button',entry?.name||item.assetId,{type:'button',class:'clip '+track,
          'aria-pressed':String(selectedClip===item.id),'data-clip':item.id,
          title:(entry?.name||item.assetId)+' · '+format(item.start,true)});
        block.style.top=5+sublane*39+'px';
        block.style.left=item.start*zoom+'px';
        block.style.width=Math.max(3,item.duration*zoom-2)+'px';
        block.addEventListener('click',event=>{event.stopPropagation();if(!dragging)selectClip(item);});
        block.addEventListener('pointerdown',event=>{
          if(event.button!==0) return;
          const origin=event.clientX;
          let delta=0;
          block.setPointerCapture(event.pointerId);
          block.onpointermove=move=>{
            delta=(move.clientX-origin)/zoom;
            if(Math.abs(move.clientX-origin)>5) {
              dragging=true;
              block.style.left=Math.max(0,(item.start+delta)*zoom)+'px';
            }
          };
          block.onpointerup=()=>{
            block.onpointermove=null;
            block.onpointerup=null;
            if(!dragging) return;
            setTimeout(()=>{dragging=false;},0);
            selectedClip=item.id;
            void edit('update_clip',{id:item.id,start:Math.max(0,item.start+delta)}).finally(renderTimeline);
          };
          block.onpointercancel=()=>{dragging=false;renderTimeline();};
        });
        body.append(block);
      }
      if(ends.length>1) lane.style.height=46+(ends.length-1)*39+'px';
    }
    body.addEventListener('click',event=>{program();seek(laneTime(event));});
  }
  grid.append(element('div',undefined,{class:'playhead','aria-hidden':'true'}));
  $('remove').disabled=!clip();
  updateCursor();
}

function field(label,input,classes='') {
  const field=element('label',undefined,{class:classes});
  field.append(element('span',label),input);
  return field;
}
function inputNumber(name,value,min,max,step=.033333) {
  return element('input',undefined,{type:'number',name,value,min,max,step,required:''});
}
function select(name,options,value) {
  const result=element('select',undefined,{name});
  options.forEach(([id,label])=>result.append(element('option',label,{value:id})));
  result.value=value;
  return result;
}
function renderInspector() {
  if(!project) return;
  const box=$('inspect-content');
  const selected=clip(), asset=currentAsset();
  box.replaceChildren();
  if(panel==='beat') return renderBeat(box,asset);
  if(panel==='craft') return renderCraft(box,asset);
  if(!asset) {box.append(element('h3','Belum ada klip'),element('p','Pilih aset dari library atau klik klip di timeline.'));return;}
  box.append(element('h3',asset.name),element('p',asset.detail));
  if(!selected) {
    const row=element('div',undefined,{class:'button-row'});
    row.append(button('Tambahkan ke timeline',()=>void addAsset(asset),'primary'));
    const choice=project.choices[asset.id]||'pending';
    for(const [value,label] of [['keep','Masuk'],['exclude','Keluarkan']]) {
      const toggle=button(label,()=>void edit('set_asset_choice',{assetId:asset.id,choice:choice===value?'pending':value}));
      toggle.setAttribute('aria-pressed',String(choice===value));
      row.append(toggle);
    }
    box.append(row);
    return;
  }
  const form=element('form');
  const fields=element('div',undefined,{class:'form-grid'});
  fields.append(field('Mulai (detik)',inputNumber('start',number(selected.start),0,7200,'any')),
    field('Durasi (detik)',inputNumber('duration',number(selected.duration),.033,asset.duration,'any')),
    field('Mulai di sumber',inputNumber('sourceIn',number(selected.sourceIn),0,asset.duration,'any')),
    field('Gain (%)',inputNumber('gain',Math.round(selected.gain*100),0,200,1)));
  if(selected.track==='video') {
    fields.append(field('Look',select('look',Object.entries(workspace.looks).map(([id,look])=>[id,look.label]),selected.look),'wide'));
  }
  if(asset.embeddedAudio && selected.track==='video') {
    const input=element('input',undefined,{type:'checkbox',name:'sourceAudio'});
    input.checked=selected.sourceAudio;
    fields.append(field('Suara footage',input,'wide check'));
  }
  const mute=element('input',undefined,{type:'checkbox',name:'muted'});
  mute.checked=selected.muted;
  fields.append(field('Mute',mute,'wide check'));
  const submit=element('button','Simpan klip',{type:'submit',class:'button primary'});
  form.append(fields,submit);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const values=new FormData(form);
    const patch={id:selected.id,muted:values.has('muted')};
    for(const key of ['start','duration','sourceIn','gain']) patch[key]=Number(values.get(key))/(key==='gain'?100:1);
    if(values.has('look')) patch.look=values.get('look');
    if(asset.embeddedAudio&&selected.track==='video') patch.sourceAudio=values.has('sourceAudio');
    void edit('update_clip',patch);
  });
  box.append(form);
}

async function finishJob(initial) {
  while(true) {
    await new Promise(resolve=>setTimeout(resolve,700));
    const result=await tool('get_job',{id:initial.id});
    if(result.state==='failed') throw new Error(result.error);
    if(result.state==='done') return result;
  }
}

function renderBeat(box,asset) {
  if(!asset) {box.append(element('p','Pilih aset yang mengandung audio.'));return;}
  box.append(element('h3','Audio & Beat'),element('p',asset.name));
  const form=element('form'),fields=element('div',undefined,{class:'form-grid'});
  const bpm=element('input',undefined,{type:'number',min:20,max:400,step:'any',placeholder:'Otomatis',name:'bpm'});
  fields.append(field('BPM acuan',bpm),field('Cut tiap N beat',inputNumber('period',4,1,32,1)));
  const run=element('button',analysisBusy?'Menganalisis…':'Analisis audio',{type:'submit',class:'button primary'});
  run.disabled=analysisBusy;
  form.append(fields,run);
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const input={assetId:asset.id,cutEvery:Number(fields.querySelector('[name=period]').value)};
    if(bpm.value) input.bpm=Number(bpm.value);
    analysisBusy=true;
    renderInspector();
    status('Membaca waveform dan beat…');
    try {
      analysis=await finishJob(await tool('analyze_audio',input));
      status('Analisis audio selesai.');
      renderTimeline();
    } catch(error) {status(error.message,true);}
    finally {analysisBusy=false;renderInspector();}
  });
  box.append(form);
  if(analysis?.assetId!==asset.id) return;
  const data=analysis.result;
  const levels=data.loudness?.integratedLufs;
  const detail=(data.bpm?data.bpm+' BPM':'Tempo tak terkunci')+' · '+data.beats.length+' beat · '+data.onsets.length+
    ' onset'+(levels==null?'':' · '+levels+' LUFS');
  const canvas=element('canvas',undefined,{width:540,height:138,class:'beat-image',role:'img','aria-label':'Waveform dan penanda beat'});
  box.append(canvas,element('p',detail));
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#99bf9e';
  data.waveform.forEach((amplitude,index)=>{
    const x=canvas.width*index/data.waveform.length, h=Math.max(1,amplitude*67);
    ctx.fillRect(x,69-h,2,h*2);
  });
  ctx.fillStyle='#e2be80';
  for(const mark of (data.beats.length?data.beats:data.onsets)) ctx.fillRect(canvas.width*mark.timeSeconds/data.durationSeconds,0,1,138);
  const cuts=element('div',undefined,{class:'beat-list'});
  const header=element('h3','Saran cut');
  for(const mark of data.cuts.slice(0,12)) {
    const at=mark.timeSeconds;
    cuts.append(button(format(at,true),()=>{
      const target=project.clips.find(item=>item.id===selectedClip&&item.assetId===asset.id)||
        project.clips.find(item=>item.assetId===asset.id);
      if(target) {program();seek(target.start+at-target.sourceIn);}
      else if(asset.type==='video') video.currentTime=at;
      else audio.currentTime=at;
    }));
  }
  if(data.cuts.length) box.append(header,cuts);
  box.append(element('a','Unduh marker JSON',{href:analysis.download+'?download',class:'button secondary'}));
}

function renderCraft(box,asset) {
  box.append(element('h3','Craft'));
  const exportNative=button('Buat proyek FilmCraft',async()=>{
    exportNative.disabled=true;
    status('Menyiapkan timeline FilmCraft…');
    try {
      const job=await finishJob(await tool('export_filmcraft'));
      status('Proyek FilmCraft siap.',false,job.download+'?download','Unduh .fcproj');
    } catch(error){status(error.message,true);}
    finally{exportNative.disabled=false;}
  });
  box.append(exportNative);
  if(!asset?.crafts.length) {box.append(element('p','Pilih aset dengan proyek FilmCraft, EffectCraft, atau FigCraft.'));return;}
  if(!asset.crafts.includes(selectedNative)) selectedNative=asset.crafts[0];
  const choice=select('craft',asset.crafts.map(id=>[id,
    {filmcraft:'FilmCraft',effectcraft:'EffectCraft',figcraft:'FigCraft'}[id]]),selectedNative);
  choice.addEventListener('change',()=>{selectedNative=choice.value;nativePreview=undefined;renderInspector();});
  const fields=element('div',undefined,{class:'form-grid'});
  fields.append(field('Engine',choice,'wide'));
  box.append(element('p',asset.name),fields);
  const row=element('div',undefined,{class:'button-row'});
  const render=button(nativeBusy?'Merender…':'Render frame',async()=>{
    const engine=selectedNative;
    const request={assetId:asset.id,engine,seconds:Math.max(0,Math.min(asset.duration-.05,time))};
    nativeBusy=true;
    renderInspector();
    try {
      nativePreview={...await finishJob(await tool('render_craft_preview',request)),assetId:asset.id,engine};
    } catch(error){status(error.message,true);}
    finally{nativeBusy=false;renderInspector();}
  });
  render.disabled=nativeBusy;
  row.append(render,element('a','File proyek',{class:'button secondary',
    href:'/craft-file/'+encodeURIComponent(asset.id)+'?engine='+selectedNative}));
  box.append(row);
  if(nativePreview?.assetId===asset.id&&nativePreview.engine===selectedNative) {
    box.append(element('img',undefined,{class:'craft-image',alt:'Hasil render frame native',src:nativePreview.download}));
  }
}

function accept(next) {
  project=next;
  time=Math.min(time,project.duration);
  if(!clip()) selectedClip=undefined;
  $('project-title').textContent=project.name;
  $('revision').textContent='R'+project.revision;
  $('status-project').textContent='Proyek lokal · '+format(project.duration,true);
  renderTimeline();
  renderInspector();
  syncPicture(true);
}
function dialog(...children) {
  const host=$('dialog-content');
  host.className='dialog-form';
  host.replaceChildren(...children);
  $('dialog').showModal();
}
const done=()=>button('Tutup',()=>$('dialog').close());

document.querySelectorAll('[data-group]').forEach(option=>option.addEventListener('click',()=>{
  group=option.dataset.group;
  selectButtons('[data-group]','group',group);
  renderAssets();
}));
document.querySelectorAll('[data-panel]').forEach(option=>option.addEventListener('click',()=>showPanel(option.dataset.panel)));
$('search').addEventListener('input',renderAssets);
$('program').addEventListener('click',program);
$('play').addEventListener('click',play);
$('rewind').addEventListener('click',()=>seek(0));
$('forward').addEventListener('click',()=>seek(project.duration));
$('zoom').addEventListener('input',renderTimeline);
$('split').addEventListener('click',()=>{if(clip())void edit('split_clip',{id:selectedClip,at:time});});
$('remove').addEventListener('click',()=>{if(clip())void edit('remove_clip',{id:selectedClip});});
$('import').addEventListener('click',()=>$('file').click());
$('file').addEventListener('change',async()=>{
  const file=$('file').files[0];
  if(!file) return;
  $('import').disabled=true;
  status('Mengimpor '+file.name+'…');
  try {
    const imported=await request('/api/import?name='+encodeURIComponent(file.name),{
      method:'POST',headers:{'Content-Type':'application/octet-stream'},body:file});
    assetMap.set(imported.id,imported);
    status('Media siap.');
    openAsset(imported);
  } catch(error){status(error.message,true);}
  finally{$('file').value='';$('import').disabled=false;}
});
$('export').addEventListener('click',async()=>{
  $('export').disabled=true;
  status('Merender MP4 1080p…');
  try {
    const job=await finishJob(await tool('render_project'));
    status('Ekspor selesai.',false,job.download+'?download');
  } catch(error){status(error.message,true);}
  finally{$('export').disabled=false;}
});
$('project-title').addEventListener('click',()=>{
  const input=element('input',undefined,{value:project.name,maxlength:90,required:''});
  const submit=element('button','Simpan',{type:'submit',class:'button primary'});
  dialog(element('h2','Nama proyek'),field('Nama',input),submit);
  const host=$('dialog-content');
  host.onsubmit=event=>{event.preventDefault();$('dialog').close();void edit('rename_project',{name:input.value});};
  input.focus();input.select();
});
$('mcp').addEventListener('click',()=>{
  const url=element('input',undefined,{value:workspace.mcp,readonly:'','aria-label':'URL server MCP'});
  const actions=element('div',undefined,{class:'dialog-actions'});
  const copy=button('Salin URL',async()=>{try{await navigator.clipboard.writeText(url.value);copy.textContent='Disalin';}
    catch{url.focus();url.select();}},'primary');
  actions.append(done(),copy);
  dialog(element('h2','Hubungkan AI lewat MCP'),element('p','Tambahkan URL Streamable HTTP ini ke klien MCP lokal. AI dan Studio memakai timeline yang sama.'),
    field('Endpoint MCP',url),element('pre',workspace.tools.join(' · ')),actions);
  $('dialog-content').onsubmit=null;
});

window.addEventListener('resize',renderTimeline);
window.addEventListener('keydown',event=>{
  if($('dialog').open||/INPUT|TEXTAREA|SELECT|BUTTON|VIDEO|AUDIO/.test(event.target.tagName)||mode!=='program') return;
  if(event.code==='Space'){event.preventDefault();play();}
  if(event.key==='ArrowLeft'){event.preventDefault();seek(time-1/fps);}
  if(event.key==='ArrowRight'){event.preventDefault();seek(time+1/fps);}
});
for(const media of [screen,video,audio]) media.addEventListener('error',()=>{
  if(media.src) status('Browser tidak dapat memutar media ini.',true);
});

try {
  workspace=await request('/api/workspace');
  for(const asset of workspace.assets) assetMap.set(asset.id,asset);
  selectedClip=workspace.project.clips.find(item=>item.track==='video')?.id;
  selectedAsset=workspace.project.clips.find(item=>item.id===selectedClip)?.assetId;
  accept(workspace.project);
  renderAssets();
  status('Siap mengedit');
  setInterval(async()=>{
    if(busy||dragging) return;
    try {
      const next=await request('/api/project');
      if(next.assetCount!==assetMap.size) {
        for(const asset of await tool('list_assets')) assetMap.set(asset.id,asset);
        renderAssets();
      }
      if(next.revision>project.revision) {
        accept(next);
        renderAssets();
        status(next.updatedBy==='mcp'?'Timeline diperbarui lewat MCP.':'Timeline diperbarui.');
      }
    } catch {}
  },1400);
} catch(error) { status(error.message,true); }
