// The native bar is painted into the WASM canvas. Keep its controls reachable at the pane's visible width.
export function filmMenu(pane,{run,report,onAppearance}) {
  const bar=document.createElement('div'),popup=document.createElement('div');
  bar.className='film-strip';popup.className='film-popup';popup.hidden=true;
  bar.innerHTML='<button class="menu-trigger" aria-expanded="false" aria-controls="film-commands">☰ Menu</button>';
  popup.id='film-commands';
  popup.innerHTML='<input type="search" aria-label="Cari perintah FilmCraft" placeholder="Cari perintah…"><select aria-label="Grup menu FilmCraft"></select><div class="command-list"></div>';
  const trigger=bar.firstChild,search=popup.querySelector('input'),group=popup.querySelector('select'),list=popup.lastChild;
  const toggle=document.getElementById('compact-film'),scroll=pane.querySelector('.editor-scroll');
  const native=(method,input={})=>run('filmcraft',r=>r.api.request(method,input));
  const quick=[
    ['home','Home'],['search','Search effects'],['quickExport','Quick export'],['workspaces','Workspaces'],
    ['volume','Master volume'],['appearance','Appearance'],['notifications','Progress'],['fullscreen','Fullscreen'],['discord','Discord'],
  ].map(([id,label])=>({id:'header.'+id,label,path:['Toolbar'],enabled:true,quick:true}));
  let menu=[],manual=localStorage.getItem('craft.studio.compactFilm')==='true', menuRequest=0;
  function close() {menuRequest++;popup.hidden=true;trigger.setAttribute('aria-expanded','false');}
  function adjust() {
    const narrow=pane.clientWidth<1440;
    bar.hidden=!(manual || narrow);
    if(bar.hidden) close();
    toggle.disabled=narrow;toggle.setAttribute('aria-pressed',String(!bar.hidden));
    toggle.title=narrow?'Toolbar ringkas otomatis mengikuti lebar panel':'Ringkas toolbar FilmCraft';
  }
  toggle.onclick=()=>{manual=!manual;localStorage.setItem('craft.studio.compactFilm',String(manual));adjust();};
  for(const mode of ['Import','Edit','Export']) {
    const button=document.createElement('button');button.textContent=mode;
    button.onclick=()=>{close();native('ui.set',{mode}).catch(report);};bar.append(button);
  }
  const title=document.createElement('span');bar.append(title);
  pane.append(bar,popup);
  function draw() {
    const needle=search.value.trim().toLowerCase(),fragment=document.createDocumentFragment();
    for(const cmd of menu) {
      const path=cmd.path.join(' › ');
      if(needle?!((path+' '+cmd.label).toLowerCase().includes(needle)):cmd.path[0]!==group.value) continue;
      const button=document.createElement('button'),label=document.createElement('span'),hint=document.createElement('small');
      button.dataset.command=cmd.id;button.disabled=!cmd.enabled;
      label.textContent=(cmd.checked?'✓ ':'')+cmd.label;
      hint.textContent=[needle?path:cmd.path.slice(1).join(' › '),cmd.shortcut].filter(Boolean).join(' · ');
      button.append(label,hint);button.onclick=async()=>{
        close();
        try {
          if(cmd.quick) {
            if(['header.quickExport','header.workspaces'].includes(cmd.id)) scroll.scrollLeft=scroll.scrollWidth;
            await native('ui.click',{id:cmd.id});
            if(cmd.id==='header.appearance') onAppearance();
          } else await native('ui.menu.invoke',{id:cmd.id,params:{}});
          pane.querySelector('iframe')?.contentWindow.focus();
        } catch(error){report(error);}
      };fragment.append(button);
    }
    list.replaceChildren(fragment);if(!list.childElementCount) list.textContent='Perintah tidak ditemukan.';
  }
  trigger.onclick=async()=>{
    if(!popup.hidden) {close();return;}
    const ticket=++menuRequest;
    popup.hidden=false;trigger.setAttribute('aria-expanded','true');search.value='';list.textContent='Memuat perintah…';search.focus();
    try {
      const items=await native('ui.menu.list');
      if(ticket!==menuRequest) return;
      menu=[...quick,...items];group.replaceChildren(...[...new Set(menu.map(cmd=>cmd.path[0]))].map(name=>new Option(name,name)));
      draw();
    } catch(error){if(ticket===menuRequest) {close();report(error);}}
  };
  group.onchange=()=>{search.value='';draw();};search.oninput=draw;
  popup.onkeydown=e=>{if(e.key==='Escape'){close();trigger.focus();}};
  document.addEventListener('pointerdown',event=>{if(!popup.contains(event.target)&&event.target!==trigger) close();});
  window.addEventListener('blur',close);
  new ResizeObserver(adjust).observe(pane);adjust();
  return scene=>{close();title.textContent=scene.name;};
}
