import { names } from './editors.mjs';
import { crew,crewMember } from '/crew.mjs';

const colors=['#edbc73','#90c3ff','#e899c6','#82d4a7','#c4a1ff','#84d4d6'];
const anchors={filmcraft:{x:.38,y:.76},effectcraft:{x:.57,y:.45},figcraft:{x:.48,y:.42}};
export function presence({scene,active,pane,focus,run}) {
  const people=new Map(),agentColors=new Map(),feed=document.getElementById('feed');
  const roster=new Map();
  for(const member of crew) {
    const row=document.createElement('li'),dot=document.createElement('i'),
      name=document.createElement('strong'),role=document.createElement('small');
    row.style.setProperty('--agent',member.color);row.title=member.task;
    name.textContent=member.name;role.textContent=member.role;row.append(dot,name,role);
    document.getElementById('roster').append(row);roster.set(member.name,row);
  }
  let ws, retry, stopped=false;
  function update() {
    if(ws?.readyState===WebSocket.OPEN && scene()) ws.send(JSON.stringify({type:'state',scene:scene().id,editor:active()}));
  }
  function point(name,editor,location,finished=false,linger=3400) {
    const key=editor+'|'+name;
    let person=people.get(key);
    if(!person) {
      const node=document.createElement('span');node.className='cursor';
      if(!agentColors.has(name)) agentColors.set(name,crewMember(name)?.color || colors[agentColors.size%colors.length]);
      const color=agentColors.get(name);
      node.style.setProperty('--agent',color);node.append(document.createElement('i'),document.createElement('b'));
      node.lastChild.textContent=name;pane(editor).querySelector('.cursors').append(node);
      person={node,color,count:0};people.set(key,person);
    }
    person.count=Math.max(0,person.count+(finished?-1:1));
    const working=[...people.entries()].some(([k,p])=>k.endsWith('|'+name) && p.count>0);
    const member=roster.get(name);
    if(member) {member.classList.toggle('working',working);member.setAttribute('aria-label',name+(working?' sedang bekerja':' sedang idle'));}
    clearTimeout(person.timer);
    const pos=location || anchors[editor];
    // Keep labels readable when several agents indicate the same control.
    const nearby=[...people.entries()].filter(([k,p])=>k!==key && k.startsWith(editor+'|') &&
      p.pos && Math.abs(p.pos.x-pos.x)<.055 && Math.abs(p.pos.y-pos.y)<.05);
    const occupied=new Set(nearby.map(([,p])=>p.lane));
    let lane=0;while(occupied.has(lane)) lane++;
    person.pos=pos;person.lane=lane;
    person.node.style.left='clamp(0px,'+pos.x*100+'%,calc(100% - 65px))';
    person.node.style.top='clamp(0px,calc('+pos.y*100+'% + '+(lane*22)+'px),calc(100% - 35px))';
    if(!person.count) person.timer=setTimeout(()=>{person.node.remove();people.delete(key);},linger);
    document.getElementById('agent-count').textContent=new Set([...people.entries()].filter(([,p])=>p.count).map(([k])=>k.slice(k.indexOf('|')+1))).size;
    return person.color;
  }
  async function action(msg) {
    const {editor,label,pointer}=msg.input;
    const agent=crewMember(msg.input.agent)?.name || msg.input.agent;
    if(!Object.hasOwn(names,editor)) throw new Error('Editor tidak dikenal.');
    if(msg.scene!==scene()?.id || Date.now()>msg.deadline) throw new Error('Scene telah berubah atau perintah kedaluwarsa.');
    if(document.getElementById('follow').checked) focus(editor);
    const row=document.createElement('li'), title=document.createElement('strong'), note=document.createElement('small');
    title.textContent=agent+' · '+names[editor];note.textContent='Menunggu editor';
    row.style.setProperty('--agent',point(agent,editor,pointer));
    row.append(title,document.createTextNode(label),note);feed.prepend(row);
    while(feed.children.length>100) feed.lastChild.remove();
    document.getElementById('empty-feed').hidden=true;
    try {
      if(msg.input.action==='focus') {
        note.textContent='Fokus · '+new Date().toLocaleTimeString('id-ID');
        return {editor,scene:msg.scene};
      }
      const result=await run(editor,async runtime=>{
        if(Date.now()>msg.deadline) throw new Error('Perintah kedaluwarsa dalam antrean.');
        note.textContent='Sedang mengerjakan';
        const {action,command,params}=msg.input;
        if(action==='inspect') {
          const rev=await runtime.checkpoint();
          return {revision:rev,state:await runtime.api.inspect()};
        }
        if(action==='commands') {
          const raw=await runtime.api.commands(), list=Array.isArray(raw)?raw:raw.commands;
          if(!Array.isArray(list)) return raw;
          const matches=list.filter(row=>!command || String(row.id || row.command || row).toLowerCase().includes(command.toLowerCase()));
          return {total:matches.length,commands:matches.slice(0,100)};
        }
        if(!command) throw new Error('Nama command diperlukan.');
        if(msg.input.expectedRevision!==undefined) {
          const latest=await runtime.checkpoint();
          if(latest!==msg.input.expectedRevision) throw new Error('Konflik revisi. '+names[editor]+' sudah di revisi '+latest+'. Periksa ulang target edit.');
        }
        const value=await runtime.api.execute(command,params || {});
        const revision=await runtime.checkpoint();
        return {revision,value};
      });
      note.textContent='Selesai · '+new Date().toLocaleTimeString('id-ID');
      return result;
    } catch(error) {note.textContent='Gagal · '+error.message;throw error;}
    finally {point(agent,editor,pointer,true,msg.input.action==='focus'?12000:3400);}
  }
  function connect() {
    const socket=new WebSocket('ws://'+location.host+'/live');ws=socket;
    socket.onopen=update;
    socket.onmessage=async event=>{
      const msg=JSON.parse(event.data);
      if(msg.type==='connected') {document.getElementById('session-id').textContent='Sesi '+msg.id;return;}
      if(msg.type!=='call') return;
      const reply={type:'reply',id:msg.id};
      try {reply.result=await action(msg);} catch(error) {reply.error=error.message;}
      if(socket.readyState===WebSocket.OPEN) socket.send(JSON.stringify(reply));
    };
    socket.onclose=()=>{if(!stopped) retry=setTimeout(connect,1500);};
  }
  connect();
  addEventListener('pagehide',()=>{stopped=true;clearTimeout(retry);ws?.close();});
  addEventListener('pageshow',event=>{if(event.persisted){stopped=false;connect();}});
  return update;
}
