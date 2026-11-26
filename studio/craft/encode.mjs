import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import { WebSocket, WebSocketServer } from 'ws';

// Encode the compositor's own rendered frames. The native encoder works on browsers without
// WebCodecs H.264 and avoids allocating an entire uncompressed sequence inside the WASM runtime.
export function encoderSockets(scenes, work) {
  const sockets=new WebSocketServer({noServer:true,maxPayload:64*1024*1024});
  sockets.on('connection',(ws,req)=>{
    const query=new URL(req.url,'http://localhost').searchParams;
    const fps=Number(query.get('fps')),frames=Number(query.get('frames'));
    if(!Number.isFinite(fps)||fps<=0||fps>240||!Number.isInteger(frames)||frames<1||frames>1_000_000) {
      ws.close(1008,'Invalid frame count or rate');return;
    }
    let child,received=0,writing=false,errors='',directory,timer;
    const send=value=>{if(ws.readyState===WebSocket.OPEN) ws.send(JSON.stringify(value));};
    function abort(reason) {send({error:reason});ws.close();child?.kill();}
    function timeout(){clearTimeout(timer);timer=setTimeout(()=>abort('Render tidak mengirim frame.'),120000);}
    ws.on('close',()=>{clearTimeout(timer);child?.kill();});
    ws.on('error',()=>ws.terminate());
    ws.on('message',(buf,binary)=>{
      if(!child || !binary || writing || received>=frames || buf.length<24 ||
         buf.readUInt32BE(0)!==0x89504e47 || buf.readUInt32BE(16)*buf.readUInt32BE(20)>32_000_000) {
        abort('Frame komposisi tidak valid.');return;
      }
      received++;writing=true;timeout();
      child.stdin.write(buf,error=>{
        writing=false;
        if(error) return abort(error.message);
        if(received===frames) child.stdin.end();
        else send({received});
      });
    });
    void (async()=>{
      directory=await mkdtemp(path.join(work,'composition-'));
      try {
        if(ws.readyState!==WebSocket.OPEN) return;
        const file=path.join(directory,'Composition.mp4');
        child=spawn('ffmpeg',['-nostdin','-v','error','-f','image2pipe','-framerate',String(fps),'-c:v','png',
          '-i','pipe:0','-frames:v',String(frames),'-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264',
          '-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',file],
          {windowsHide:true,stdio:['pipe','ignore','pipe']});
        child.stderr.on('data',chunk=>{errors=(errors+chunk).slice(-500);});
        child.stdin.on('error',err=>abort(err.message));
        const done=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});
        timeout();send({ready:true});
        const code=await done;
        if(ws.readyState!==WebSocket.OPEN) return;
        if(code!==0 || received!==frames) throw new Error(errors || 'Encoder terhenti.');
        send(await scenes.upload(createReadStream(file),'Composition.mp4'));ws.close();
      } finally {await rm(directory,{recursive:true,force:true});}
    })().catch(error=>abort(error.message));
  });
  return sockets;
}
