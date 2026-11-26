import {createHash,randomUUID} from 'node:crypto';
import {mkdir,readFile,rename,rm,stat,writeFile} from 'node:fs/promises';
import path from 'node:path';

// Only these artwork layers belong to an effect. Camera plates and photographed print cels stay in the scene.
const overlays=[
  ['FX-PRINT-A','Print Strike · tinta vermilion','Tarikan tinta merah dan hitam pada impact.','A',/^(Black impression|Second print pull)/],
  ['FX-TEAR-A','Print Strike · sobekan kertas','Sapuan stencil kertas untuk transisi.','A',/^Torn stencil/],
  ['FX-HEAT-B','Heat Mirage · pijar dan debu','Pantulan amber, kilatan panas dan butiran yang terlontar.','B',/^(03 \/|04 \/|05 \/)/],
  ['FX-MASCOT-C','Bento Panic · maskot api','Lompatan maskot, tiga pose dan pecahan bintang.','C',/^(Bento Panic \/|Miniature contact shadow|Bite punctuation|Hot crumb)/],
  ['FX-INK-T3','Katon · ink fire','Sembilan cel semburan api tinta dan bara.','T4',/^09 \/ Ink fire cel|^10 \/ Drifting ink ember/],
  ['FX-SEAL-T1','Roti Tawar · segel energi','Segel energi FigCraft dan garis charge.','T1',/^05 · FigCraft energy seal|^06 · Inward charge streaks/],
];
const hits=[
  ['SFX-SHURIKEN','Shuriken · lintasan stereo','ninjutsu-sfx.wav',.42,1.19],
  ['SFX-KATON','Katon · semburan api','ninjutsu-sfx.wav',3.10,5.09],
  ['SFX-CERAMIC-B','Heat Mirage · ketuk keramik','approaches/02-heat-mirage/sfx-heat-mirage.wav',.12,.34],
  ['SFX-SPRING-C','Bento Panic · spring chirp','approaches/03-bento-panic/cartoon-sfx.wav',1.09,1.32],
  ['SFX-PAPER-A','Print Strike · sapuan kertas','approaches/01-print-strike/sfx.wav',.68,.89],
];
const ticks=254016000000;
export async function componentSources(base,inventory,cache) {
  const entries=[];
  const versions=[...inventory.newApproaches,...inventory.previousExports];
  for(const [id,name,detail,family,keep] of overlays) {
    const version=versions.find(v=>v.id===family);
    const original=version?.effectcraft || inventory.previous.VFX.find(v=>version?.assets.includes(v.id))?.files.find(f=>f.endsWith('.ecproj'));
    if(!original) continue;
    const file=path.resolve(base,original);
    let source;try{source=await readFile(file);}catch(e){if(e.code==='ENOENT') continue;throw e;}
    const doc=JSON.parse(source),comp=doc.items[doc.activeComp];
    const layers=comp.kind.layers.filter(layer=>keep.test(layer.name));
    if(!layers.length) continue;
    const keepItems=new Set([comp.id,...layers.map(l=>l.source.item)]);
    doc.items=Object.fromEntries(Object.entries(doc.items).filter(([,item])=>keepItems.has(item.id)));
    comp.name=name;comp.kind.layers=layers;
    const hash=createHash('sha256').update('alpha-overlay-v1').update(source).update(keep.source);
    let complete=true;
    for(const item of Object.values(doc.items)) {
      if(!item.kind.path) continue;
      let media=path.resolve(path.dirname(file),item.kind.path);
      if(path.extname(media).toLowerCase()!=='.png') throw new Error('Expected standalone artwork in '+id);
      let info=await stat(media).catch(()=>null);
      if(!info) {
        const name=path.win32.basename(item.kind.path);
        for(const folder of ['fig-exports','figcraft-assets','katon-assets','.']) {
          media=path.join(path.dirname(file),folder,name);info=await stat(media).catch(()=>null);
          if(info?.isFile()) break;
        }
      }
      if(!info?.isFile()) {complete=false;break;}
      item.kind.path=media;hash.update(String(info.mtimeMs)+'/'+info.size);
    }
    if(!complete) continue;
    const start=Math.min(...layers.map(l=>l.in_point))/ticks,end=Math.max(...layers.map(l=>l.out_point))/ticks;
    const prefix=path.join(cache,id+'-'+hash.digest('hex').slice(0,12));
    entries.push({id,name,detail,group:'vfx',type:'video',duration:end-start,embeddedAudio:false,componentOnly:true,
      family,timelineOffset:start,choiceParent:version.assets.find(key=>key.startsWith('VFX-')),file:prefix+'.webm',native:{effectcraft:prefix+'.ecproj'},
      prepare:async(run,temp)=>{
        const project=path.join(temp,'overlay.ecproj');
        await writeFile(project,JSON.stringify(doc));
        const master=path.join(temp,'layer.mov');
        const cli=path.join(process.env.ProgramFiles || 'C:/Program Files','ArtCraft','EffectCraft','effectcraft-cli.exe');
        await run(cli,['render','--project',project,'--start',start,'--end',end,'--resolution','half',
          '--format','prores','--prores','4444','--channels','rgba','--audio','off','--out',master]);
        await run('ffmpeg',['-nostdin','-v','error','-i',master,'-an','-c:v','libvpx-vp9','-pix_fmt','yuva420p',
          '-b:v','0','-crf','23','-auto-alt-ref','0','-threads','2','-deadline','realtime','-cpu-used','6',path.join(temp,'result.webm')]);
        await rename(project,prefix+'.ecproj');
      }});
  }
  for(const [id,name,relative,start,end] of hits) {
    const input=path.join(base,relative),info=await stat(input).catch(()=>null);if(!info) continue;
    entries.push({id,name,detail:'Potongan SFX stereo dari '+path.basename(input)+'.',type:'audio',group:'sfx',componentOnly:true,
      duration:end-start,timelineOffset:start,embeddedAudio:false,native:{},file:path.join(cache,id+'-'+Math.round(info.mtimeMs)+'.wav'),
      prepare:async(run,temp)=>run('ffmpeg',['-nostdin','-v','error','-ss',start,'-i',input,'-t',(end-start).toFixed(3),
        '-vn','-af','afade=t=in:d=0.003,afade=t=out:st='+(end-start-.012).toFixed(3)+':d=0.012','-c:a','pcm_s24le',path.join(temp,'result.wav')])});
  }
  const artwork=[
    ['A','approaches/01-print-strike/figcraft-assets',['Black-impression','Paper-tear','Printer-gutter','Registration','Vermilion-pull'],'Print Strike'],
    ['C','approaches/03-bento-panic/fig-exports',['ready','leap','panic','star'],'Bento Panic'],
    ['T4','katon-assets',['impact-hatching',...Array.from({length:9},(_,i)=>'flame-cel-'+String(i+1).padStart(2,'0'))],'Katon'],
    ['T1','',['seal'],'Roti Tawar'],
    ['D0','../assets',['episode-title','boss-tag','charge','glint','hit-lines','gloom-tag','roti-tag','aduk-tag','loc-ameyoko','loc-asakusa','loc-hardoff','loc-skytree','end-card'],'Day 4'],
  ];
  for(const [family,folder,files,label] of artwork) for(const key of files) {
    const file=path.join(base,folder,key+'.png');
    if(!await stat(file).catch(()=>null)) continue;
    entries.push({id:'ART-'+family+'-'+key,name:label+' · '+key.replaceAll('-',' '),detail:'Artwork PNG · '+label,
      family,group:'vfx',type:'image',componentOnly:true,duration:3,embeddedAudio:false,file,native:{}});
  }
  return entries;
}

export function componentFiles(run) {
  const pending=new Map();
  return async entry=>{
    if(!entry.prepare || await stat(entry.file).catch(()=>null)) return entry.file;
    if(!pending.has(entry.file)) {
      const temp=path.join(path.dirname(entry.file),randomUUID());
      const task=async()=>{
        await mkdir(temp,{recursive:true});
        try {
          await entry.prepare(run,temp);
          await rename(path.join(temp,'result'+path.extname(entry.file)),entry.file);
          return entry.file;
        } finally {await rm(temp,{recursive:true,force:true});}
      };
      pending.set(entry.file,task().finally(()=>pending.delete(entry.file)));
    }
    return pending.get(entry.file);
  };
}
