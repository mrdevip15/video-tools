import {request,tool} from './editors.mjs';

export async function library({run,focus,status,report,scene}) {
  const $=id=>document.getElementById(id);
  const workspace=await (await request('/api/workspace')).json();
  let project=workspace.project, analysis;
  const current=()=>workspace.assets.find(a=>a.id===$('asset').value);
  async function choose(id,choice) {
    try {
      project=await tool('set_asset_choice',{assetId:id,choice});
      choices();showChoice();
    } catch(error){report(error);}
  }
  function showChoice() {
    for(const id of ['keep','exclude']) $(id).setAttribute('aria-pressed',String(project.choices[current()?.id]===id));
  }
  function choices() {
    const body=$('choices').tBodies[0];body.replaceChildren();
    for(const option of $('asset').options) {
      const id=option.value,row=body.insertRow(),preview=document.createElement('button');
      preview.textContent=option.text;preview.onclick=()=>{$('asset').value=id;update();};
      row.insertCell().append(preview);
      for(const [key,label,mark] of [['keep','Masuk','✓'],['exclude','Keluar','×']]) {
        const btn=document.createElement('button');btn.textContent=mark;btn.setAttribute('aria-label',label+' · '+option.text);
        btn.setAttribute('aria-pressed',String(project.choices[id]===key));btn.onclick=()=>choose(id,key);row.insertCell().append(btn);
      }
    }
  }
  function update() {
    const a=current();$('preview').replaceChildren();$('analysis').replaceChildren();analysis=null;
    if(!a) return;
    const player=document.createElement(a.type==='video'?'video':'audio');
    player.src=a.media;player.controls=true;player.preload='none';$('preview').append(player);
    showChoice();
  }
  function list() {
    $('asset').replaceChildren();
    const group=$('group').value;
    for(const a of workspace.assets.filter(a=>!group || a.group===group)) $('asset').add(new Option(a.name,a.id));
    const preferred=(group==='music'?'MUS-':group==='vo'?'VO-':group==='sfx'?'SFX-':group==='vfx'?'VFX-':'')+scene().id;
    if([...$('asset').options].some(o=>o.value===preferred)) $('asset').value=preferred;
    choices();update();
  }
  $('asset').onchange=update;$('group').onchange=list;list();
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
    $('analyze').disabled=true;status('Menganalisis '+a.name+'…');
    try {
      const bpm=Number($('bpm').value);
      let job=await tool('analyze_audio',{assetId:a.id,cutEvery:Number($('period').value),...(bpm?{bpm}:{})});
      while(job.state==='running') {await new Promise(r=>setTimeout(r,400));job=await tool('get_job',{id:job.id});}
      if(job.state!=='done') throw new Error(job.error || 'Analisis gagal.');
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
    } catch(error){report(error);} finally {$('analyze').disabled=false;}
  };
}
