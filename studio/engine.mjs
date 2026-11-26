import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readFile, readdir, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { scanCatalog, publicAsset, asComponent } from './catalog.mjs';
import {componentFiles} from './components.mjs';
import {availableInLibrary,defaultLibraryProject} from './libraries.mjs';
import { selectTheme } from './themes.mjs';

export const tracks = ['video', 'vo', 'music', 'sfx'];
export const looks = {
  clean: { label:'Original', css:'none', filter:'null' },
  amber: { label:'Warm film', css:'sepia(.26) saturate(1.25) contrast(1.08)', filter:'colorbalance=rs=.07:gs=.018:bs=-.07,eq=contrast=1.08:saturation=1.22' },
  ink: { label:'Ink mono', css:'grayscale(1) contrast(1.35)', filter:'hue=s=0,eq=contrast=1.35' },
  punch: { label:'High contrast', css:'contrast(1.25) saturate(1.25)', filter:'eq=contrast=1.25:saturation=1.25' },
};
const frame = 1 / 30;
const snap = seconds => Math.round(seconds*30)/30;
const round = seconds => Number(seconds.toFixed(6));
const fail = (message, status=400) => Object.assign(new Error(message),{status});

async function json(file, fallback) {
  try { return JSON.parse(await readFile(file,'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; return fallback; }
}

async function save(file, data) {
  const temp = file+'.'+randomUUID()+'.tmp';
  try { await writeFile(temp,JSON.stringify(data,null,2)+'\n'); await rename(temp,file); }
  catch (error) { await rm(temp,{force:true}); throw error; }
}

export function run(command,args,{readStderr=false,...options}={}) {
  return new Promise((resolve,reject) => {
    const child = spawn(command,args.map(String),{windowsHide:true,...options});
    const chunks=[];
    let error='';
    let size=0;
    child.stdout.on('data', data => {
      size += data.length;
      if (size > 32_000_000) { child.kill(); return; }
      chunks.push(data);
    });
    child.stderr.on('data', data => { error=(error+data.toString()).slice(-5000); });
    child.once('error',reject);
    child.once('close',code => code===0 ? resolve(readStderr?Buffer.from(error):Buffer.concat(chunks)) :
      reject(new Error((error.trim() || command+' exited '+code).slice(-1600))));
  });
}

const videoFilter='fps=30,scale=1920:1080:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1,format=yuv420p';
async function encodePicture(clip, asset, filename, duration) {
  const source = asset ? ['-ss',round(clip.sourceIn),'-i',asset.file] : ['-f','lavfi','-i','color=black:s=1920x1080:r=30'];
  const look = asset ? looks[clip.look].filter : 'null';
  await run('ffmpeg',['-nostdin','-v','error','-y','-filter_threads','2',...source,'-t',round(duration),
    '-map','0:v:0','-an','-vf',videoFilter+','+look,'-c:v','libx264','-threads','3','-preset','fast','-crf','19',filename]);
}

async function ffmpegExport(project, getAsset, directory) {
  const video = project.clips.filter(clip=>clip.track==='video').sort((a,b)=>a.start-b.start);
  if (!video.length) throw fail('Tambahkan video ke timeline sebelum ekspor.');
  const duration=projectDuration(project);
  const parts=[];
  let end=0;
  const part=async (clip,asset,length)=>{
    const name='picture-'+parts.length+'.mp4';
    await encodePicture(clip,asset,path.join(directory,name),length);
    parts.push(name);
  };
  for (const clip of video) {
    if (clip.start>end+frame/2) await part(null,null,clip.start-end);
    await part(clip,getAsset(clip.assetId),clip.duration);
    end=clip.start+clip.duration;
  }
  if(duration>end+frame/2) await part(null,null,duration-end);
  const list=path.join(directory,'picture.ffconcat');
  await writeFile(list,'ffconcat version 1.0\n'+parts.map(name=>"file '"+name+"'\n").join(''));
  const audio=project.clips.filter(clip=>!clip.muted && clip.gain>0 && (clip.track!=='video' || clip.sourceAudio));
  const inputs=audio.flatMap(clip=>['-i',getAsset(clip.assetId).file]);
  const filters=audio.map((clip,index)=>'['+(index+1)+':a]atrim=start='+round(clip.sourceIn)+':duration='+
    round(clip.duration)+',asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,volume='+
    clip.gain+',adelay='+Math.round(clip.start*1000)+':all=1[a'+index+']');
  const out=path.join(directory,'Studio Export.mp4');
  if (audio.length) {
    filters.push(audio.map((_,i)=>'[a'+i+']').join('')+'amix=inputs='+audio.length+
      ':normalize=0:duration=longest,apad,alimiter=limit=.95:level=false:latency=true[a]');
  }
  await run('ffmpeg',['-nostdin','-v','error','-y','-f','concat','-safe','0','-i',list,...inputs,
    ...(audio.length?['-filter_complex_threads','2','-filter_complex',filters.join(';'),'-map','[a]','-c:a','aac','-b:a','224k']:['-an']),
    '-map','0:v:0','-c:v','copy','-t',round(duration),'-movflags','+faststart',out]);
  return {file:out,filename:path.basename(out),duration};
}

export const projectDuration=project => Math.max(0,...project.clips.map(clip=>clip.start+clip.duration));

function craftBinary(engine) {
  const name={effectcraft:'EffectCraft',filmcraft:'FilmCraft',figcraft:'FigCraft'}[engine];
  return path.join(process.env.ProgramFiles||'C:/Program Files','ArtCraft',name,engine+'-cli.exe');
}

async function filmcraftExport(project, getAsset, directory) {
  if(!project.clips.length) throw fail('Timeline masih kosong.');
  const groups={vo:[],music:[],sfx:[]};
  for(const clip of project.clips.filter(x=>x.track!=='video').sort((a,b)=>a.start-b.start)){
    const lanes=groups[clip.track];
    let lane=lanes.find(group=>group.at(-1).start+group.at(-1).duration<=clip.start+.0001);
    if(!lane) {lane=[];lanes.push(lane);}
    lane.push(clip);
  }
  const soundTracks=Object.values(groups).flat();
  const picture=project.clips.filter(clip=>clip.track==='video');
  const sourceClips=[...picture,...soundTracks.flat()];
  const filenames=new Map();
  for(const clip of sourceClips) {
    if(clip.track==='video' && clip.look!=='clean') {
      const base=path.join(directory,'Look-'+clip.id+'.mp4');
      if(clip.sourceAudio && !clip.muted) {
        const render=path.join(directory,'Picture-'+clip.id+'.mp4');
        await encodePicture(clip,getAsset(clip.assetId),render,clip.duration);
        await run('ffmpeg',['-nostdin','-v','error','-y','-i',render,'-ss',round(clip.sourceIn),'-i',
          getAsset(clip.assetId).file,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-t',round(clip.duration),base]);
      } else await encodePicture(clip,getAsset(clip.assetId),base,clip.duration);
      filenames.set(clip.id,base);
    } else filenames.set(clip.id,getAsset(clip.assetId).file);
  }
  const target=path.join(directory,'Studio Timeline.fcproj');
  const film=(...args)=>run(craftBinary('filmcraft'),['--compact',...args]);
  await film('--save-as',target,'exec','file.newSequence',JSON.stringify({
    name:project.name,width:1920,height:1080,fps:30,sampleRate:48000,video:1,audio:1+soundTracks.length
  }));
  const unique=[...new Set(filenames.values())];
  const imported=JSON.parse((await film('--project',target,'--save','import',...unique)).toString());
  const media=new Map(unique.map((file,index)=>[file,imported.items[index]]));
  const specs=sourceClips.map(clip=>{
    const baked=clip.track==='video'&&clip.look!=='clean';
    const index=soundTracks.findIndex(lane=>lane.includes(clip));
    return {id:'timeline.place',params:{item:media.get(filenames.get(clip.id)),track:index<0?'V1':'A'+(index+2),
      ...(index<0?{audioTrack:'A1',audio:clip.sourceAudio&&!clip.muted&&clip.gain>0}:{}),
      seconds:round(clip.start),sourceIn:{seconds:baked?0:round(clip.sourceIn)},duration:{seconds:round(clip.duration)}}};
  });
  async function apply(name, commands){
    const file=path.join(directory,name+'.jsonl');
    await writeFile(file,commands.map(command=>JSON.stringify(command)).join('\n')+'\n');
    return (await film('--project',target,'--save','run',file)).toString().trim().split(/\r?\n/).map(line=>JSON.parse(line));
  }
  const placed=await apply('placement',specs);
  const gain=[];
  placed.forEach((row,index)=>{
    const clip=sourceClips[index];
    const audio=row.result?.clips[clip.track==='video'?1:0];
    if(audio && (clip.gain!==1||clip.muted)) gain.push({id:'clip.audioGain',params:{clips:[audio],mode:'set',
      db:clip.muted||clip.gain===0?-96:20*Math.log10(clip.gain)}});
  });
  if(gain.length) await apply('gain',gain);
  return {file:target,filename:path.basename(target),duration:projectDuration(project)};
}

export async function createEngine(root, work) {
  await mkdir(path.join(work,'media'),{recursive:true});
  await mkdir(path.join(work,'jobs'),{recursive:true});
  await mkdir(path.join(work,'thumbs'),{recursive:true});
  const importedFile=path.join(work,'imports.json'), projectFile=path.join(work,'project.json');
  const catalog=await scanCatalog(root);
  const imported=await json(importedFile,[]);
  for (const asset of imported) catalog.set(asset.id,asset);
  const initial = [
    ['VFX-B','video',1],['VO-B','vo',.96],['MUS-B','music',.8],['SFX-B','sfx',.9],['ROOM-B','sfx',.6]
  ].filter(([id])=>catalog.has(id));
  let project=await json(projectFile,null);
  if(!project) {
    project={ name:'Day 4 Jepang',revision:0,updatedBy:'studio',choices:{},clips:initial.map(([assetId,track,gain])=>({
      id:randomUUID(),assetId,track,gain,start:0,sourceIn:0,duration:6.6,muted:false,sourceAudio:false,look:'clean'
    }))};
    await save(projectFile,project);
  }
  project.choices ??= {};
  project.libraryProjects ??= [defaultLibraryProject];
  for(const id of [...catalog.keys()].filter(id=>/^(A|B|C|(VO|MUS|SFX|VFX)-[ABC])$/.test(id))) {
    project.choices[id] ??= 'keep';
  }
  const jobs=new Map(), thumbs=new Map();
  const jobRoot=path.join(work,'jobs');
  for(const item of await readdir(jobRoot,{withFileTypes:true})) {
    if(!item.isDirectory()) continue;
    const result=await json(path.join(jobRoot,item.name,'job.json'),null).catch(()=>null);
    if(result?.id===item.name && ['done','failed'].includes(result.state)) jobs.set(item.name,result);
  }
  let writes=Promise.resolve();
  const locked=callback=>{
    const result=writes.then(callback);
    writes=result.catch(()=>{});
    return result;
  };
  const asset=id=>{
    const entry=catalog.get(id);
    if(!entry) throw fail('Aset tidak ditemukan: '+id,404);
    return entry;
  };
  function checkLibraryProject(id) {
    if(id && !project.libraryProjects.some(p=>p.id===id)) throw fail('Proyek library tidak ditemukan.',404);
  }
  const materialize=componentFiles(run);
  const snapshot=()=>{
    const choices={...project.choices};
    for(const a of catalog.values()) if(a.choiceParent && choices[a.choiceParent]) choices[a.id]??=choices[a.choiceParent];
    return { ...project,choices,duration:projectDuration(project),assetCount:[...catalog.values()].filter(a=>!a.componentOnly).length };
  };
  const sort=(a,b)=>a.start-b.start || tracks.indexOf(a.track)-tracks.indexOf(b.track);
  const find=(draft,id)=>{
    const result=draft.clips.find(clip=>clip.id===id);
    if(!result) throw fail('Klip tidak ditemukan.',404);
    return result;
  };
  function validateClip(draft,clip) {
    const entry=asset(clip.assetId);
    if(!tracks.includes(clip.track) || (clip.track==='video')!==(entry.type==='video')) throw fail('Jenis aset tidak cocok dengan track.');
    if(!Object.hasOwn(looks,clip.look)) throw fail('Look tidak dikenal.');
    if(![clip.start,clip.duration,clip.sourceIn,clip.gain].every(Number.isFinite) || clip.start<0 ||
      clip.start+clip.duration>7200 || clip.duration<frame-.0001 || clip.sourceIn<0 ||
      clip.sourceIn+clip.duration>entry.duration+.002 || clip.gain<0 || clip.gain>2) throw fail('Rentang klip atau volume tidak valid.');
    if(clip.sourceAudio && !entry.embeddedAudio) throw fail('Aset video ini tidak punya audio mandiri.');
    if(clip.track==='video' && draft.clips.some(other=>other.id!==clip.id && other.track==='video' &&
      other.start+other.duration>clip.start+.0001 && clip.start+clip.duration>other.start+.0001)) throw fail('Klip video bertumpuk.');
  }
  const mutate=(revision,actor,callback)=>locked(async()=>{
    if(revision!==undefined && revision!==project.revision) throw fail('Proyek berubah. Muat revisi terbaru lalu coba lagi.',409);
    const draft=structuredClone(project);
    callback(draft);
    draft.clips.sort(sort);
    draft.revision++;
    draft.updatedBy=actor;
    await save(projectFile,draft);
    project=draft;
    return snapshot();
  });

  async function craftPath(id,engine) {
    await materialize(asset(id));
    const file=asset(id).native[engine];
    if(!file) throw fail('Aset ini tidak memiliki proyek '+engine+'.',404);
    return {file,binary:craftBinary(engine)};
  }
  function startJob(type,callback) {
    if([...jobs.values()].some(job=>job.state==='running' && job.type===type)) throw fail('Masih ada '+type+' yang berjalan.',409);
    const id=randomUUID();
    let job={id,type,state:'running'};
    jobs.set(id,job);
    Promise.resolve().then(async()=>{
      const directory=path.join(jobRoot,id);
      await mkdir(directory,{recursive:true});
      const result=await callback(directory);
      job={...job,state:'done',...result,download:result.file?'/job-file/'+id:undefined};
      await save(path.join(directory,'job.json'),job);
      jobs.set(id,job);
    }).catch(error=>jobs.set(id,{...job,state:'failed',error:error.message}));
    return job;
  }

  const operations={
    list_assets: ({group}={})=>Array.from(catalog.values()).filter(item=>!item.componentOnly && (!group||item.group===group)).map(publicAsset),
    list_library_projects:()=>project.libraryProjects,
    create_library_project:({name,revision},actor)=>mutate(revision,actor,draft=>{
      if(draft.libraryProjects.some(p=>p.name.toLocaleLowerCase()===name.toLocaleLowerCase())) {
        throw fail('Nama proyek library sudah dipakai.',409);
      }
      draft.libraryProjects.push({id:randomUUID(),name});
    }),
    list_components: ({group,scope,projectId}={})=>{
      checkLibraryProject(projectId);
      return Array.from(catalog.values()).map(asComponent).filter(a=>a && (!group||a.group===group) &&
        (!scope||a.scope===scope) && (a.scope!=='project'||a.projectId===projectId));
    },
    import_media: async ({file,group,projectId})=>{
      const actual=await realpath(path.resolve(root,file));
      const relative=path.relative(await realpath(root),actual);
      if(!relative || path.isAbsolute(relative) || relative==='..' || relative.startsWith('..'+path.sep)) {
        throw fail('Impor MCP menerima media dari folder repo ini.',403);
      }
      if(!(await stat(actual)).isFile()) throw fail('Pilih file audio atau video.');
      return upload(createReadStream(actual),path.basename(actual),group,projectId);
    },
    get_project: snapshot,
    get_agent_references:({agent,projectId})=>{
      checkLibraryProject(projectId);
      return (project.references?.[agent]||[]).map(id=>asComponent(asset(id)))
        .filter(a=>a && availableInLibrary(a,{projectId,includePrivate:true}))
        .map(a=>({...a,note:project.referenceNotes?.[agent]?.[a.id]||''}));
    },
    set_agent_reference:({agent,assetId,assigned,note,revision},actor)=>mutate(revision,actor,draft=>{
      if(assigned && !asComponent(asset(assetId))) throw fail('Pilih komponen dari galeri.');
      draft.references??={};draft.referenceNotes??={};draft.referenceNotes[agent]??={};
      const ids=new Set(draft.references[agent] || []);
      if(assigned) {
        ids.add(assetId);
        if(note!==undefined) draft.referenceNotes[agent][assetId]=note;
      } else {ids.delete(assetId);delete draft.referenceNotes[agent][assetId];}
      draft.references[agent]=[...ids];
    }),
    create_theme_scene:input=>startJob('draft tema',async directory=>{
      checkLibraryProject(input.projectId);
      const components=operations.list_components(input).filter(a=>input.planner==='codex'?a.scope==='global':availableInLibrary(a,input));
      const preferences=structuredClone(snapshot());
      if(input.planner==='codex') {preferences.references={};preferences.referenceNotes={};}
      const plan=await selectTheme(input,components,preferences,directory);
      const key=path.basename(directory);
      const name=plan.name+' · '+key.slice(0,4);
      const durations=new Map(await Promise.all(Object.values(plan.picks).filter(Boolean).map(async id=>{
        if(asset(id).type==='image') return [id,asset(id).duration];
        const output=await run('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',await materialize(asset(id))]);
        const seconds=Number(output.toString().trim());
        if(!Number.isFinite(seconds)||seconds<frame) throw fail('Durasi media tidak valid untuk '+asset(id).name);
        return [id,seconds];
      })));
      const length=12;
      const clips=Object.entries(plan.picks).filter(([,id])=>id).map(([slot,assetId])=>({
        id:randomUUID(),assetId,track:({vfx:'video',ambience:'sfx'})[slot] || slot,
        start:durations.size>1?snap(asset(assetId).timelineOffset || 0):0,sourceIn:0,
        duration:Math.floor(Math.min(length,durations.get(assetId))*30+.00001)/30,look:'clean',
        gain:({music:.55,sfx:.85,ambience:.45})[slot]??1,muted:false,sourceAudio:false,
      }));
      const exported=await filmcraftExport({name,clips},asset,directory);
      return {...exported,plan,scene:{id:'draft-'+key,name,crafts:['filmcraft']}};
    }),
    rename_project: ({name,revision},actor)=>mutate(revision,actor,draft=>{ draft.name=name; }),
    set_asset_choice: ({assetId,choice,revision},actor)=>mutate(revision,actor,draft=>{
      asset(assetId);
      draft.choices[assetId]=choice;
    }),
    add_clip: ({assetId,track,start,sourceIn=0,duration,gain=1,revision},actor)=>mutate(revision,actor,draft=>{
      const entry=asset(assetId);
      track ||= entry.type==='video'?'video':entry.group==='ambience'?'sfx':entry.group;
      const clip={id:randomUUID(),assetId,track,start:snap(start??(track==='video'?Math.max(0,...draft.clips
        .filter(c=>c.track==='video').map(c=>c.start+c.duration)):0)),sourceIn:snap(sourceIn),
        duration:snap(duration??Math.floor((entry.duration-sourceIn)*30+.001)/30),
        gain,muted:false,sourceAudio:entry.type==='video'&&entry.embeddedAudio,look:'clean'};
      validateClip(draft,clip);
      draft.clips.push(clip);
    }),
    update_clip: ({id,revision,...patch},actor)=>mutate(revision,actor,draft=>{
      const clip=find(draft,id);
      for(const [key,value] of Object.entries(patch)) clip[key]=['start','duration','sourceIn'].includes(key)?snap(value):value;
      validateClip(draft,clip);
    }),
    remove_clip: ({id,revision},actor)=>mutate(revision,actor,draft=>{
      find(draft,id);
      draft.clips=draft.clips.filter(clip=>clip.id!==id);
    }),
    split_clip: ({id,at,revision},actor)=>mutate(revision,actor,draft=>{
      const first=find(draft,id);
      const split=snap(at-first.start);
      if(split<frame-.0001||first.duration-split<frame-.0001) throw fail('Playhead harus berada di dalam klip.');
      const second={...first,id:randomUUID(),start:snap(first.start+split),sourceIn:snap(first.sourceIn+split),
        duration:snap(first.duration-split)};
      first.duration=split;
      draft.clips.push(second);
    }),
    get_job: ({id})=>{
      const job=jobs.get(id);
      if(!job) throw fail('Job tidak ditemukan.',404);
      const {file,...view}=job;
      return view;
    },
    analyze_audio: ({assetId,bpm,cutEvery=4})=>startJob('analisis',async directory=>{
      const entry=asset(assetId);
      await materialize(entry);
      const file=path.join(directory,'Beat Markers.json');
      const [,pcm,measurement]=await Promise.all([
        run(process.execPath,[path.join(root,'bin','video-tools.js'),'audio',entry.file,'--fps','30',
          '--cut-every',cutEvery,...(bpm?['--bpm',bpm]:[]),'-o',file],{cwd:root}),
        run('ffmpeg',['-nostdin','-v','error','-i',entry.file,'-vn','-ac','1','-ar','1000','-f','s16le','pipe:1']),
        run('ffmpeg',['-nostdin','-hide_banner','-i',entry.file,'-vn','-af','loudnorm=print_format=json',
          '-f','null','-'],{readStderr:true}).catch(()=>null),
      ]);
      const data=await json(file);
      const {source,...result}=data;
      const stride=Math.max(2,Math.ceil(pcm.length/480));
      result.waveform=Array.from({length:Math.ceil(pcm.length/(stride+stride%2))},(_,i)=>{
        const width=stride+stride%2;
        let max=0;
        for(let at=i*width;at<Math.min((i+1)*width,pcm.length-1);at+=2) max=Math.max(max,Math.abs(pcm.readInt16LE(at)));
        return round(max/32768);
      });
      const levels=measurement?.toString().match(/\{[^{}]*"input_i"[^{}]*\}/)?.[0];
      if(levels) {
        const {input_i,input_tp,input_lra}=JSON.parse(levels);
        result.loudness={integratedLufs:Number.isFinite(+input_i)?+input_i:null,
          truePeakDbtp:Number.isFinite(+input_tp)?+input_tp:null, rangeLu:Number.isFinite(+input_lra)?+input_lra:null};
      }
      await save(file,result);
      return {assetId,result,file,filename:path.basename(file)};
    }),
    render_project: ()=>startJob('ekspor',directory=>ffmpegExport(structuredClone(project),asset,directory)),
    export_filmcraft: ()=>startJob('ekspor FilmCraft',directory=>filmcraftExport(structuredClone(project),asset,directory)),
    inspect_craft: async ({assetId,engine})=>{
      const native=await craftPath(assetId,engine);
      const args=engine==='filmcraft'?['--project',native.file,'inspect','sequence']:
        engine==='effectcraft'?['info','--project',native.file,'--json']:['info',native.file,'--json'];
      return JSON.parse((await run(native.binary,args)).toString('utf8'));
    },
    render_craft_preview: ({assetId,engine,seconds=1,frameName})=>startJob('preview Craft',async directory=>{
      const native=await craftPath(assetId,engine);
      const file=path.join(directory,'Craft Preview.png');
      const args=engine==='filmcraft'?['--project',native.file,'render','--seconds',seconds,'--out',file,'--scale','0.5']:
        engine==='effectcraft'?['render-frame','--project',native.file,'--time',seconds,'--out',file,'--scale','0.5']:
        ['export',native.file,'--out',file,...(frameName?['--node',frameName]:[])];
      await run(native.binary,args);
      return {file,filename:path.basename(file)};
    }),
  };

  async function upload(req,name,group,projectId) {
    checkLibraryProject(projectId);
    const extension=path.extname(name).toLowerCase();
    const image=['.png','.jpg','.jpeg','.webp'].includes(extension);
    if(!image && !['.mp4','.mov','.webm','.m4v','.mp3','.wav','.m4a','.ogg','.flac','.aac'].includes(extension))
      throw fail('Format media belum didukung.');
    const id='IMPORT-'+randomUUID().slice(0,12);
    const file=path.join(work,'media',id+extension);
    let count=0;
    try {
      await pipeline(req,async function* (stream) {
        for await (const chunk of stream) {
          count+=chunk.length;
          if(count>1_500_000_000) throw fail('Ukuran file melebihi 1,5 GB.',413);
          yield chunk;
        }
      },createWriteStream(file,{flags:'wx'}));
      const probe=JSON.parse((await run('ffprobe',['-v','error','-show_entries','format=duration:stream=codec_type,codec_name:stream_disposition=attached_pic','-of','json',file])).toString());
      const picture=probe.streams?.find(stream=>stream.codec_type==='video'&&!stream.disposition?.attached_pic);
      const sound=probe.streams?.some(stream=>stream.codec_type==='audio');
      const duration=image?3:Number(probe.format?.duration);
      if(!Number.isFinite(duration)||duration<frame||(!picture&&!sound)) throw fail('Tidak bisa membaca media sumber.');
      if(group && !(picture?['edit','vfx']:['sfx','music','vo','ambience']).includes(group))
        throw fail('Jenis file tidak cocok dengan kategori yang dipilih.');
      let prepared=file;
      if(!image && picture && (!['h264','vp8','vp9','av1'].includes(picture.codec_name) || extension==='.mov')) {
        const overlay=group==='vfx';
        prepared=path.join(work,'media',id+(overlay?'-overlay.webm':'-preview.mp4'));
        await run('ffmpeg',['-v','error','-nostdin','-y','-i',file,'-map','0:v:0','-map','0:a:0?',
          ...(overlay?['-c:v','libvpx-vp9','-pix_fmt','yuva420p','-b:v','0','-crf','23','-auto-alt-ref','0','-c:a','libopus']:
            ['-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart']),prepared]);
      }
      const entry={id,name:path.basename(name,extension),type:image?'image':picture?'video':'audio',group:group || (image?'vfx':picture?'edit':'sfx'),componentOnly:image,
        scope:projectId?'project':'private',projectId:projectId || undefined,
        detail:'Media impor lokal.',file:prepared,native:{},duration,embeddedAudio:Boolean(sound)};
      await locked(async()=>{
        await save(importedFile,[...imported,entry]);
        imported.push(entry);
        catalog.set(id,entry);
      });
      return asComponent(entry) || publicAsset(entry);
    } catch(error) { await rm(file,{force:true}); throw error; }
  }
  const thumb=id=>{
    if(thumbs.has(id)) return thumbs.get(id);
    const entry=asset(id);
    const alpha=entry.componentOnly && entry.type==='video';
    const ext=alpha?'.png':'.jpg',filename=path.join(work,'thumbs',id+ext);
    const result=(async()=>{
      if(!(await stat(filename).catch(()=>null))) {
        await materialize(entry);
        const view=entry.type==='audio'
          ? ['-t',Math.min(12,entry.duration),'-i',entry.file,'-filter_complex',
            '[0:a:0]aformat=channel_layouts=mono,showwavespic=s=400x110:colors=0xabc8cc:scale=sqrt[wave]','-map','[wave]']
          : [...(alpha?['-c:v','libvpx-vp9']:[]),'-ss',Math.min(2.1,entry.duration/2),'-i',entry.file,'-vf','scale=400:-2'];
        const temp=path.join(work,'thumbs',randomUUID()+ext);
        try {
          await run('ffmpeg',['-nostdin','-y','-v','error','-threads','1','-filter_complex_threads','1',
            ...view,'-frames:v','1','-q:v','3','-threads','1',temp]);
          await rename(temp,filename);
        } finally { await rm(temp,{force:true}); }
      }
      return filename;
    })().catch(error=>{thumbs.delete(id);throw error;});
    thumbs.set(id,result);
    return result;
  };
  return { asset,jobs,operations,upload,thumb,file:id=>materialize(asset(id)) };
}
