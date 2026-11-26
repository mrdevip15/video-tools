import {request,tool} from './editors.mjs';
import {crew} from '/crew.mjs';

const groups={sfx:'SFX',vfx:'VFX',music:'Musik',vo:'VO',ambience:'Ambience'};
const descriptions={manga:'Tinta, halftone dan dentuman mesin cetak.',mirage:'Refraksi panas dan dengung kaca gesek.',
  comedy:'Reaksi maskot, bunyi kartun dan musik arcade.',ninjutsu:'Mantra Katon, lintasan shuriken dan perkusi Jepang.'};
async function finishJob(job) {
  while(job.state==='running') {
    await new Promise(resolve=>setTimeout(resolve,500));
    job=await tool('get_job',{id:job.id});
  }
  if(job.state!=='done') throw new Error(job.error || 'Job gagal.');
  return job;
}
export async function library({run,focus,status,report,refreshScenes,openScene}) {
  const $=id=>document.getElementById(id);
  let workspace=await (await request('/api/workspace')).json();
  let project=workspace.project, analysis, visible=[];
  let selectedId,category='sfx',scope='global',autoMode=false,analysisPending=false,revision=0;
  const previousProject=localStorage.getItem('craft.studio.libraryProject');
  let projectId=previousProject==='' || project.libraryProjects.some(p=>p.id===previousProject)
    ? previousProject : workspace.libraryProjectId;
  const workspaceURL=id=>'/api/workspace?'+new URLSearchParams({projectId:id});
  if(projectId!==workspace.libraryProjectId) {workspace=await (await request(workspaceURL(projectId))).json();project=workspace.project;}
  const find=id=>workspace.components.find(a=>a.id===id);
  const current=()=>find(selectedId);
  function accept(snapshot) {if(snapshot.revision>=project.revision) project=snapshot;}
  function showAsset(id) {
    if(!visible.some(a=>a.id===id)) {
      const asset=find(id);scope=asset.scope;category=asset.group;$('asset-search').value='';updateScopes();
    }
    selectedId=id;list();$('asset-detail').scrollIntoView({block:'nearest'});
  }
  async function choose(id,choice) {
    try {
      accept(await tool('set_asset_choice',{assetId:id,choice}));
      choices();highlight();
    } catch(error){report(error);}
  }
  function highlight() {
    for(const id of ['keep','exclude']) $(id).setAttribute('aria-pressed',String(project.choices[current()?.id]===id));
    for(const card of $('asset-grid').querySelectorAll('button')) {
      card.setAttribute('aria-pressed',String(card.dataset.id===selectedId));
      card.dataset.choice=project.choices[card.dataset.id] || '';
    }
  }
  function choices() {
    const body=$('choices').tBodies[0];body.replaceChildren();
    for(const {id,name} of visible) {
      const row=body.insertRow(),preview=document.createElement('button');
      preview.textContent=name;preview.onclick=()=>showAsset(id);
      row.insertCell().append(preview);
      for(const [key,label,mark] of [['keep','Masuk','✓'],['exclude','Keluar','×']]) {
        const btn=document.createElement('button');btn.textContent=mark;btn.setAttribute('aria-label',label+' · '+name);
        btn.setAttribute('aria-pressed',String(project.choices[id]===key));btn.onclick=()=>choose(id,key);row.insertCell().append(btn);
      }
    }
  }
  function update() {
    const a=current();$('preview').querySelector('video,audio')?.pause();
    $('preview').replaceChildren();$('analysis').replaceChildren();analysis=null;
    $('asset-detail').hidden=!a;$('analyze').disabled=a?.type!=='audio' || analysisPending;$('beat-details').hidden=a?.type!=='audio';
    highlight();references();
    if(!a) return;
    $('asset-kind').textContent=groups[a.group];$('asset-name').textContent=a.name;$('asset-description').textContent=a.detail;
    $('preview').classList.toggle('transparency',a.group==='vfx');
    if(a.type==='image'){
      const img=document.createElement('img');img.src=a.media;img.alt=a.name;$('preview').append(img);return;
    }
    const player=document.createElement(a.type);
    if(a.type==='video') {player.poster=a.thumbnail;player.playsInline=true;}
    player.src=a.media;player.controls=true;player.preload='metadata';player.setAttribute('aria-label','Preview '+a.name);
    $('preview').append(player);
  }
  function list() {
    const search=$('asset-search').value.trim().toLocaleLowerCase();
    visible=workspace.components.filter(a=>a.scope===scope && a.group===category && (a.name+' '+a.detail+' '+a.id).toLocaleLowerCase().includes(search))
      .sort((a,b)=>Number(Boolean(b.componentOnly))-Number(Boolean(a.componentOnly)));
    $('component-groups').replaceChildren(...Object.entries(groups).map(([id,label])=>{
      const button=document.createElement('button');button.dataset.group=id;button.textContent=label;
      button.setAttribute('aria-pressed',String(category===id));
      button.onclick=()=>{category=id;$('asset-search').value='';list();$('component-groups').querySelector('[aria-pressed=true]')?.focus();};
      return button;
    }));
    $('asset-count').textContent=visible.length+' '+groups[category];
    $('asset-grid').dataset.category=category;
    $('import-file').accept=category==='vfx'?'video/*,image/png,image/jpeg,image/webp':'audio/*';
    if(!visible.some(a=>a.id===selectedId)) selectedId=visible[0]?.id;
    $('asset-grid').replaceChildren(...visible.map(a=>{
      const card=document.createElement('button'),art=document.createElement('img'),caption=document.createElement('span');
      card.className='asset-card';card.dataset.id=a.id;card.dataset.group=a.group;card.title=a.name;
      card.setAttribute('aria-label',groups[a.group]+' · '+a.name);
      art.src=a.thumbnail;art.loading='lazy';art.decoding='async';art.alt='';
      const kind=document.createElement('small'),name=document.createElement('strong');
      kind.textContent=a.type==='image'?'PNG':a.group==='vfx'?'Overlay':a.group==='sfx' && a.componentOnly?'One-shot · '+a.duration.toFixed(2)+' s':groups[a.group];
      name.textContent=a.name;caption.append(kind,name);card.append(art,caption);
      card.onclick=()=>{
        if(selectedId!==a.id){selectedId=a.id;update();}
        const player=$('preview').querySelector('audio,video');
        if(player) {if(player.paused) player.play().catch(report);else player.pause();}
      };return card;
    }));
    $('import-library').hidden=scope==='global';
    if(!visible.length) $('asset-grid').textContent=search?'Tidak ada aset yang cocok.':'Belum ada '+groups[category]+' di library ini.';
    choices();update();
  }
  function references() {
    const agent=$('ref-agent').value,ids=project.references?.[agent] || [];
    const assigned=ids.includes(selectedId);
    $('ref-note').disabled=!current();$('assign-ref').disabled=!current();
    $('ref-note').value=project.referenceNotes?.[agent]?.[selectedId] || '';
    $('assign-ref').textContent=assigned?'Simpan catatan':'Kirim referensi';
    $('ref-list').replaceChildren(...ids.filter(find).map(id=>{
      const item=document.createElement('li'),preview=document.createElement('button'),remove=document.createElement('button');
      const name=find(id).name;preview.textContent=name;preview.onclick=()=>showAsset(id);
      remove.textContent='×';remove.setAttribute('aria-label','Lepas '+name+' dari '+agent);
      remove.onclick=()=>assign(agent,id,false);item.append(preview,remove);return item;
    }));
  }
  async function assign(agent,assetId,assigned) {
    const note=$('ref-note').value.trim();
    try {
      accept(await tool('set_agent_reference',{agent,assetId,assigned,...(assigned?{note}:{})}));
      references();status(find(assetId).name+(assigned?' tersimpan untuk ':' dilepas dari ')+agent+'.');
    } catch(error){report(error);}
  }
  for(const a of crew) $('ref-agent').add(new Option(a.name+' · '+a.role,a.name));
  $('ref-agent').onchange=references;
  $('assign-ref').onclick=()=>current() && assign($('ref-agent').value,selectedId,true);
  $('asset-search').oninput=list;
  function updateScopes() {
    $('library-scopes').hidden=autoMode;
    for(const button of $('library-scopes').children) button.setAttribute('aria-pressed',String(scope===button.dataset.scope));
    $('project-library').hidden=scope!=='project' && !autoMode;
    $('create-library-project').hidden=true;
    $('library-project').replaceChildren(new Option('Tanpa project',''),...project.libraryProjects.map(p=>new Option(p.name,p.id)));
    $('library-project').value=projectId;
  }
  async function refresh(id=projectId) {
    const ticket=++revision;
    const fresh=await (await request(workspaceURL(id))).json();
    if(ticket!==revision) return;
    accept(fresh.project);workspace=fresh;projectId=id;
    updateScopes();list();
  }
  for(const button of $('library-scopes').children) button.onclick=()=>{
    scope=button.dataset.scope;$('asset-search').value='';updateScopes();list();
  };
  $('library-project').onchange=async()=>{
    const next=$('library-project').value;
    try {await refresh(next);localStorage.setItem('craft.studio.libraryProject',next);}
    catch(error){updateScopes();report(error);}
  };
  $('new-library-project').onclick=()=>{$('create-library-project').hidden=false;$('library-project-name').focus();};
  $('cancel-library-project').onclick=()=>{$('create-library-project').hidden=true;};
  $('create-library-project').onsubmit=async event=>{
    event.preventDefault();
    const name=$('library-project-name').value.trim();if(!name) return;
    try {
      accept(await tool('create_library_project',{name}));
      const next=project.libraryProjects.find(p=>p.name===name).id;
      await refresh(next);localStorage.setItem('craft.studio.libraryProject',next);
      $('library-project-name').value='';status('Project library '+name+' dibuat.');
    } catch(error){report(error);}
  };
  updateScopes();list();
  $('import-library').onclick=()=>$('import-file').click();
  $('import-file').onchange=async()=>{
    const file=$('import-file').files[0];if(!file) return;
    if(scope==='project' && !projectId) {
      $('import-file').value='';report(new Error('Pilih atau buat project library dulu.'));return;
    }
    $('import-library').disabled=true;
    try {
      const query=new URLSearchParams({name:file.name,group:category});
      if(scope==='project') query.set('projectId',projectId);
      const a=await (await request('/api/import?'+query,{method:'POST',body:file})).json();
      workspace.components.push(a);category=a.group;$('asset-search').value='';selectedId=a.id;list();status(a.name+' masuk ke galeri.');
    } catch(error){report(error);} finally {$('import-library').disabled=false;$('import-file').value='';}
  };
  function tab(auto) {
    autoMode=auto;updateScopes();
    $('browse-page').hidden=auto;$('auto-page').hidden=!auto;
    $('browse').setAttribute('aria-pressed',String(!auto));$('auto').setAttribute('aria-pressed',String(auto));
    if(auto) $('preview').querySelector('audio,video')?.pause();
  }
  $('browse').onclick=()=>tab(false);$('auto').onclick=()=>tab(true);
  for(const [i,theme] of workspace.themes.entries()) {
    const label=document.createElement('label'),radio=document.createElement('input'),name=document.createElement('strong'),info=document.createElement('span');
    radio.type='radio';radio.name='theme';radio.value=theme.id;radio.checked=i===0;
    name.textContent=theme.name;info.textContent=descriptions[theme.id];label.append(radio,name,info);$('themes').append(label);
  }
  function plannerInfo(){
    const codex=$('planner').value==='codex';
    $('private-option').hidden=codex;
    $('planner-info').textContent=codex?
      'Codex memakai katalog Global. Kalau CLI gagal, pencocokan Global berjalan lokal.':
      'Pilih aset dari Global dan Project yang dipilih. Buat draft dengan track terpisah di FilmCraft.';
  }
  $('planner').onchange=plannerInfo;plannerInfo();
  $('make-draft').onclick=async()=>{
    const themeId=$('themes').querySelector(':checked').value,planner=$('planner').value;
    $('make-draft').disabled=true;$('draft-result').hidden=true;
    $('draft-status').textContent='Memilih aset dan menyusun timeline…';
    try {
      const job=await finishJob(await tool('create_theme_scene',{
        themeId,planner,...(projectId?{projectId}:{}),includePrivate:planner==='library' && $('include-private').checked,
      }));
      await refreshScenes();
      const heading=document.createElement('h2'),items=document.createElement('dl'),open=document.createElement('button');
      heading.textContent=job.scene.name;
      for(const [slot,id] of Object.entries(job.plan.picks)) {
        if(!id) continue;
        const label=document.createElement('dt'),value=document.createElement('dd');
        label.textContent=groups[slot];value.textContent=find(id)?.name || id;items.append(label,value);
      }
      open.id='open-draft';open.textContent='Buka di FilmCraft';open.onclick=()=>openScene(job.scene).catch(report);
      $('draft-result').replaceChildren(heading,items,open);$('draft-result').hidden=false;
      $('draft-status').textContent=job.plan.notice || 'Draft siap · '+job.plan.planner;
    } catch(error) {$('draft-status').textContent=error.message;report(error);}
    finally {$('make-draft').disabled=false;}
  };
  for(const choice of ['keep','exclude']) $(choice).onclick=()=>current() && choose(current().id,choice);
  $('to-bin').onclick=async()=>{
    const a=current();if(!a) return;
    try {
      await run('filmcraft',async r=>{
        const ref=await (await request('/scene-import/'+encodeURIComponent(a.id))).json();
        const blob=await (await request(ref.url)).blob();
        // Keep a content-addressed copy for files outside the scene's original media pool.
        await r.importFile(new File([blob],ref.name));await r.checkpoint();
      });
      status(a.name+' masuk ke bin FilmCraft.');
    } catch(error){report(error);}
  };
  $('analyze').onclick=async()=>{
    const a=current();if(!a) return;
    analysisPending=true;$('analyze').disabled=true;status('Menganalisis '+a.name+'…');
    try {
      const bpm=Number($('bpm').value);
      const job=await finishJob(await tool('analyze_audio',{assetId:a.id,cutEvery:Number($('period').value),...(bpm?{bpm}:{})}));
      if(current()?.id!==a.id) return;
      analysis=job.result;
      const canvas=document.createElement('canvas');canvas.width=500;canvas.height=90;canvas.setAttribute('aria-label','Waveform dan beat');
      const ctx=canvas.getContext('2d');ctx.fillStyle='#accce4';
      analysis.waveform.forEach((p,i)=>ctx.fillRect(i*500/analysis.waveform.length,45-p*37,Math.ceil(500/analysis.waveform.length),Math.max(1,p*74)));
      ctx.fillStyle='#e4be71';
      for(const beat of analysis.beats) ctx.fillRect(beat.timeSeconds/analysis.durationSeconds*500,0,1,90);
      const summary=document.createElement('p');summary.textContent=(analysis.bpm?analysis.bpm+' BPM':'Tempo bebas')+' · '+analysis.beats.length+' beat · '+analysis.onsets.length+' onset · '+(analysis.loudness?.integratedLufs??'—')+' LUFS';
      const marks=document.createElement('button');marks.textContent='Pasang '+analysis.cuts.length+' marker cut';marks.disabled=!analysis.cuts.length;
      const data=analysis;
      marks.onclick=async()=>{
        marks.disabled=true;
        try {
          const n=await run('filmcraft',async r=>{
            const seq=await r.api.execute('sequence.inspect',{});
            const clips=seq.audio.flatMap(t=>t.items).filter(c=>c.name===a.filename || c.name.endsWith('-'+a.filename));
            const existing=new Set(seq.markers.map(m=>m.name+'|'+m.time));
            const ticksPerSecond=254016000000;
            const spans=clips.length?clips:[{start:seq.playhead||0,sourceIn:0,sourceOut:Infinity}];
            let total=0;
            for(const clip of spans) for(const beat of data.cuts) {
              const sourceTick=Math.round(beat.timeSeconds*ticksPerSecond);
              if(sourceTick<clip.sourceIn || sourceTick>=clip.sourceOut) continue;
              const time=Math.round(clip.start+(sourceTick-clip.sourceIn)/(clip.speed || 1));
              const name=a.name+' · cut '+beat.frame,key=name+'|'+time;
              if(existing.has(key)) continue;
              await r.api.execute('markers.add',{time,name,target:'program'});existing.add(key);total++;
            }
            await r.checkpoint();return total;
          });
          await focus('filmcraft');status(n+' marker dipasang di FilmCraft.');
        } catch(error) {report(error);marks.disabled=false;}
      };
      const hint=document.createElement('small');hint.textContent='Marker mengikuti klip audio yang cocok, atau dimulai dari playhead.';
      const download=document.createElement('a');download.href=job.download+'?download';download.textContent='Unduh analisis JSON';
      $('analysis').replaceChildren(canvas,summary,marks,hint,download);status('Analisis selesai.');
    } catch(error){report(error);} finally {analysisPending=false;$('analyze').disabled=current()?.type!=='audio';}
  };
  return ()=>refresh();
}
