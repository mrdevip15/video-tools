import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createEngine, looks } from './engine.mjs';
import { makeMcp, validate, tools } from './tools.mjs';
import { craftRoot, distribution, installEditors } from './craft/releases.mjs';
import { createScenes } from './craft/scenes.mjs';
import { liveEditors } from './craft/live.mjs';
import { encoderSockets } from './craft/encode.mjs';
import { crew } from './crew.mjs';
import { themes } from './themes.mjs';
import { defaultLibraryProject } from './libraries.mjs';

const here=path.dirname(fileURLToPath(import.meta.url)), root=path.dirname(here);
const port=Number(process.env.VIDEO_STUDIO_PORT||4174);
const origin='http://127.0.0.1:'+port;
const publicDir=path.join(here,'web');
const contentTypes={
  '.wasm':'application/wasm','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webmanifest':'application/manifest+json',
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8','.mp4':'video/mp4','.mov':'video/quicktime','.m4v':'video/mp4',
  '.webm':'video/webm','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.png':'image/png','.wav':'audio/wav','.mp3':'audio/mpeg',
  '.m4a':'audio/mp4','.aac':'audio/aac','.flac':'audio/flac','.ogg':'audio/ogg',
};

if(process.argv.includes('--stdio')) {
  const server=makeMcp(async(name,input)=>{
    const response=await fetch(origin+'/api/tool',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name,input,client:'mcp'})});
    const data=await response.json();
    if(!response.ok) throw new Error(data.error);
    return data.result;
  });
  await server.connect(new StdioServerTransport());
} else {
  const work=path.resolve(process.env.VIDEO_STUDIO_DATA||path.join(root,'out','craft-studio'));
  const engine=await createEngine(root,work);
  await installEditors();
  const scenes=await createScenes(root,work,engine);
  const send=(res,status,body)=>res.writeHead(status,{'Content-Type':contentTypes['.json'],'Cache-Control':'no-store'}).end(JSON.stringify(body));
  const execute=async(name,params,actor)=>{
    const result=await engine.operations[name](validate(name,params),actor);
    if(name==='get_agent_references') return result.map(a=>({...a,previewUrl:origin+a.media,thumbnailUrl:origin+a.thumbnail}));
    return result;
  };
  const body=async (req,limit=128_000)=>{
    const chunks=[];
    let bytes=0;
    for await(const chunk of req){
      bytes+=chunk.length;
      if(bytes>limit) throw Object.assign(new Error('Request terlalu besar.'),{status:413});
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');
  };
  async function sendFile(req,res,file,download) {
    const {size}=await stat(file);
    const headers={'Content-Type':contentTypes[path.extname(file).toLowerCase()]||'application/octet-stream',
      'Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'};
    if(download) headers['Content-Disposition']="attachment; filename*=UTF-8''"+encodeURIComponent(download);
    let start=0,end=size-1, status=200;
    if(req.headers.range) {
      const range=req.headers.range.match(/^bytes=(\d*)-(\d*)$/);
      if(!range||(!range[1]&&!range[2])) return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
      start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]));
      end=range[1]&&range[2]?Math.min(end,Number(range[2])):end;
      if(start>end||start>=size) return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
      headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
      status=206;
    }
    headers['Content-Length']=end-start+1;
    res.writeHead(status,headers);
    if(req.method==='HEAD'||size===0) return res.end();
    const stream=createReadStream(file,{start,end});
    stream.on('error',()=>res.destroy());
    res.on('close',()=>stream.destroy());
    stream.pipe(res);
  }
  const allowedHost=new Set(['127.0.0.1:'+port,'localhost:'+port,'[::1]:'+port]);
  const server = createServer(async(req,res)=>{
    try {
      if(!allowedHost.has(req.headers.host) || (req.headers.origin&&
        ![origin,'http://localhost:'+port,'http://[::1]:'+port].includes(req.headers.origin))) {
        return send(res,403,{error:'Editor hanya menerima koneksi lokal.'});
      }
      const url=new URL(req.url,origin);
      const pathname=decodeURIComponent(url.pathname);
      const method=req.method;
      const parts=pathname.split('/').slice(1);
      if(pathname==='/api/scenes' && method==='GET') return send(res,200,scenes.scenes());
      if(parts[0]==='scene-import' && parts.length===2 && method==='GET') {
        return send(res,200,await scenes.registerAsset(parts[1]));
      }
      if(parts[0]==='scene' && parts.length===3) {
        if(method==='GET') return send(res,200,await scenes.load(parts[1],parts[2]));
        if(method==='PUT') return send(res,200,await scenes.save(parts[1],parts[2],await body(req,64*1024*1024)));
      }
      if(pathname==='/scene-blob' && method==='POST') return send(res,201,await scenes.upload(req,url.searchParams.get('name')||''));
      if(pathname==='/mcp') {
        if(method!=='POST') return send(res,405,{jsonrpc:'2.0',id:null,error:{code:-32000,message:'Method not allowed.'}});
        const mcp=makeMcp((name,input)=>execute(name,input,'mcp'));
        const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
        res.once('close',()=>{void mcp.close().catch(()=>{});});
        await mcp.connect(transport);
        return await transport.handleRequest(req,res,await body(req));
      }
      if(pathname==='/api/workspace'&&method==='GET') {
        const projectId=url.searchParams.get('projectId') ?? defaultLibraryProject.id;
        return send(res,200,{project:engine.operations.get_project(),assets:engine.operations.list_assets(),
          components:engine.operations.list_components({projectId}),libraryProjectId:projectId,
          looks,themes:themes.map(({id,name})=>({id,name})),tools:Object.keys(tools),mcp:origin+'/mcp'});
      }
      if(pathname==='/api/project'&&method==='GET') return send(res,200,engine.operations.get_project());
      if(pathname==='/api/tool'&&method==='POST') {
        const {name,input,client}=await body(req);
        return send(res,200,{result:await execute(name,input,client==='mcp'?'mcp':'studio')});
      }
      if(pathname==='/api/import'&&method==='POST') {
        return send(res,201,await engine.upload(req,url.searchParams.get('name')||'',url.searchParams.get('group'),url.searchParams.get('projectId')));
      }
      if(!['GET','HEAD'].includes(method)) return send(res,405,{error:'Metode tidak didukung.'});
      if(pathname==='/crew.mjs') return await sendFile(req,res,path.join(here,'crew.mjs'));
      if(parts.length===2 && ['scene-media','scene-blob'].includes(parts[0])) {
        return await sendFile(req,res,await scenes.media(parts[1],parts[0]==='scene-blob'));
      }
      if(parts[0]==='editors' && parts.length>=3 && ['filmcraft','effectcraft','figcraft'].includes(parts[1])) {
        const [,app,...rest]=parts;
        if(rest.at(-1)==='') rest[rest.length-1]='index.html';
        if(rest.some(p=>!p || p==='.' || p==='..' || !/^[\w.-]+$/.test(p))) return send(res,404,{error:'File tidak ditemukan.'});
        const base=rest.length===1 && rest[0]==='index.html' ? path.join(craftRoot,app) : distribution(app);
        return await sendFile(req,res,path.join(base,...rest));
      }
      if(['/', '/suite.css','/suite.mjs','/editors.mjs','/presence.mjs','/library.mjs','/film-menu.mjs'].includes(pathname)) {
        return await sendFile(req,res,path.join(publicDir,pathname==='/'?'suite.html':pathname.slice(1)));
      }
      const sep=pathname.indexOf('/',1);
      const kind=pathname.slice(0,sep);
      const key=pathname.slice(sep+1);
      if(kind==='/media') return await sendFile(req,res,await engine.file(key));
      if(kind==='/thumb') return await sendFile(req,res,await engine.thumb(key));
      if(kind==='/job-file'){
        const job=engine.jobs.get(key);
        if(job?.file) return await sendFile(req,res,job.file,url.searchParams.has('download')?job.filename:undefined);
      }
      if(kind==='/craft-file'){
        const file=engine.asset(key).native[url.searchParams.get('engine')];
        if(file) {await engine.file(key);return await sendFile(req,res,file,path.basename(file));}
      }
      if(['/library', '/style.css','/app.mjs'].includes(pathname)) {
        return await sendFile(req,res,path.join(publicDir,pathname==='/library'?'index.html':pathname.slice(1)));
      }
      return send(res,404,{error:'Halaman tidak ditemukan.'});
    } catch(error) {
      if(res.headersSent) return res.end();
      const status=error.status||(error.name==='ZodError'||error instanceof SyntaxError?400:error.code==='ENOENT'?404:500);
      send(res,status,{error:error.message});
    }
  });
  server.requestTimeout=0;
  Object.assign(engine.operations,liveEditors(server,allowedHost,encoderSockets(scenes,work)));
  engine.operations.craft_roster=()=>crew;
  server.listen(port,'127.0.0.1',()=>console.log('Video Studio · '+origin+'   MCP · '+origin+'/mcp'));
}
