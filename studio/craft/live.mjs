import { randomUUID } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';

export function liveEditors(server, allowedHost, encoder) {
  const clients = new Map(), pending = new Map();
  const sockets = new WebSocketServer({noServer:true,maxPayload:8*1024*1024});
  server.on('upgrade',(req,socket,head)=>{
    const target=req.url==='/live'?sockets:req.url.startsWith('/encode-composition?')?encoder:null;
    if (!target || !allowedHost.has(req.headers.host) || req.headers.origin!=='http://'+req.headers.host) {
      socket.destroy();return;
    }
    target.handleUpgrade(req,socket,head,ws=>target.emit('connection',ws,req));
  });
  function finish(id,error,result) {
    const call = pending.get(id);
    if (!call) return;
    clearTimeout(call.timer);pending.delete(id);
    if (error) call.reject(new Error(error)); else call.resolve(result);
  }
  sockets.on('connection',ws=>{
    const id=randomUUID(), client={id,ws,scene:null,editor:null};
    clients.set(id,client);
    ws.send(JSON.stringify({type:'connected',id}));
    ws.on('error',()=>ws.terminate());
    ws.on('message',raw=>{
      let message;try {message=JSON.parse(raw);} catch {ws.close(1007);return;}
      if (message?.type==='state') {
        client.scene=String(message.scene).slice(0,100);
        client.editor=String(message.editor).slice(0,30);
      }
      if (message?.type==='reply' && pending.get(message.id)?.client===id) {
        finish(message.id,message.error,message.result);
      }
    });
    ws.on('close',()=>{
      clients.delete(id);
      for (const [key,call] of pending) if (call.client===id) finish(key,'Editor terputus. Periksa hasil sebelum mengulang perintah.');
    });
  });
  return {
    craft_sessions: () => [...clients.values()].filter(c=>c.scene).map(({id,scene,editor})=>({id,scene,editor})),
    craft_command: input => {
      const visible=[...clients.values()].filter(c=>c.scene);
      const client=input.session ? clients.get(input.session) : visible.length===1 ? visible[0] : null;
      if (!client || client.ws.readyState!==WebSocket.OPEN) throw new Error('Pilih sesi yang terbuka melalui craft_sessions.');
      const id=randomUUID(), deadline=Date.now()+120_000;
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>finish(id,'Editor belum membalas. Periksa aktivitas sebelum mengulang.'),120_000);
        pending.set(id,{client:client.id,resolve,reject,timer});
        client.ws.send(JSON.stringify({type:'call',id,input,scene:client.scene,deadline}),err=>{if(err) finish(id,err.message);});
      });
    },
  };
}
