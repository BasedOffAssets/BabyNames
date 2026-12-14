const pendingTools=new Map();
function loadLockerTool(name){
  if(pendingTools.has(name))return pendingTools.get(name);
  const task=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.integrity=lockerModules[name];
    script.src='/ui/'+name+'?v='+encodeURIComponent(script.integrity);
    const timer=setTimeout(fail,16000);
    function fail(){clearTimeout(timer);script.remove();reject(new Error('Tool unavailable'));}
    script.onerror=fail;
    script.onload=()=>{clearTimeout(timer);resolve();};
    document.head.append(script);
  }).catch(error=>{pendingTools.delete(name);throw error;});
  pendingTools.set(name,task);
  return task;
}
function lockedDraft(next,before,current,locks){
  if(!locks.size)return next;
  const result={...next};
  const layers=/^(top|bottom|sock|footwear|outerwear)(_tone\d*)?$/;
  const keepLayers=[...locks].some(k=>layers.test(k)) &&
    Number(next.outfit??current.outfit??-1)!==Number(before.outfit??current.outfit??-1);
  for(const k of new Set([...Object.keys(before),...Object.keys(next)])){
    const parent=k.replace(/_tone\d*$/,'');
    if(locks.has(k)||locks.has(parent)||(locks.has('hair')&&parent==='hair_treatment')||
       (keepLayers&&(k==='outfit'||layers.test(k)))||
       (locks.has('outfit')&&Number(before.outfit??current.outfit)>=0&&layers.test(k))){
      if(Object.hasOwn(before,k))result[k]=before[k];else delete result[k];
    }
  }
  return result;
}
function recoverChanges(pending,style,current,now){
  if(!pending||pending.style!==style||!(now>=pending.time&&now-pending.time<1800000))return {};
  return Object.fromEntries(Object.entries(pending.value||{}).filter(([k,v])=>Number(current[k])!==Number(v)));
}
function tileWindow(count,width,height,top,size){
  const columns=Math.max(1,Math.floor((width+8)/(size+8))),step=size+68;
  const rows=Math.ceil(count/columns),start=Math.max(0,Math.min(rows-1,Math.floor(top/step)-1));
  return {columns,step,first:start*columns,last:Math.min(count,(start+Math.ceil(height/step)+3)*columns),offset:start*step,total:rows*step};
}
function installRefinement({Locker,stage,img,saved,frame,scale,previous,lookWith,replace,route,inspect,recent,allowed,current,styleKey,studio,thumb}){
  const {el,button,prefs,open,dialog,read,write,tell}=Locker;
  const widgets={stats:'Collection counts',links:'Shortcuts',recent:'Recent picks',news:'Discoveries',daily:'Daily look'};
  const order=()=>[...new Set([...(Array.isArray(prefs.order)?prefs.order:[]),...Object.keys(widgets)])].filter(k=>Object.hasOwn(widgets,k));
  const defaults=['archive','roulette','vault','challenge','showroom'];
  const shortcuts=()=>Array.isArray(prefs.links)?prefs.links:defaults;
  const apply=()=>{
    const root=document.documentElement;
    root.dataset.size=prefs.size||'regular';
    root.classList.toggle('reach',!!prefs.reach);
    root.classList.toggle('roomy',!!prefs.roomy);
  };
  apply();
  Locker.preferences=(box,refresh)=>{
    function change(){apply();refresh();Locker.redrawTools?.();}
    function group(title){
      const part=el('details');part.append(el('summary','',title));box.append(part);return part;
    }
    const layout=group('Layout & performance');
    for(const [key,label,options] of [['size','Thumbnails',{regular:'Regular',small:'Small',large:'Large'}],['start','Open on',{home:'Overview',picker:'Items',studio:'Equipped',vault:'My vault',showroom:'Showroom'}]]){
      const row=el('label','control',label),select=el('select');
      for(const [v,text] of Object.entries(options))select.add(new Option(text,v));
      select.value=prefs[key]||Object.keys(options)[0];
      select.onchange=()=>{prefs[key]=select.value;change();};row.append(select);layout.append(row);
    }
    for(const [k,title] of [['reach','One-handed controls'],['roomy','Extra spacing'],['battery','Battery saver · smaller previews on reload']]){
      const row=el('label','control',title),input=el('input');input.type='checkbox';input.checked=!!prefs[k];
      input.onchange=()=>{prefs[k]=input.checked;change();};row.append(input);layout.append(row);
    }
    const sorter=group('Arrange overview');
    function draw(){
      while(sorter.children.length>1)sorter.lastElementChild.remove();
      const keys=order();
      keys.forEach((key,i)=>{
        const row=el('div','control',widgets[key]);
        for(const d of [-1,1]){
          const b=button(d<0?'↑':'↓',()=>{
            [keys[i],keys[i+d]]=[keys[i+d],keys[i]];prefs.order=keys;change();draw();
          });
          b.disabled=!keys[i+d];b.setAttribute('aria-label','Move '+widgets[key]+(d<0?' up':' down'));row.append(b);
        }
        sorter.append(row);
      });
    }
    draw();
    for(const [key,title] of [['links','Overview shortcuts'],['hiddenTools','Hide menu entries']]){
      const part=group(title),set=new Set(key==='links'?shortcuts():prefs.hiddenTools||[]);
      for(const [name,label] of Object.entries(Locker.toolNames)){
        if(['scan','results'].includes(name)||key==='hiddenTools'&&['home','picker','archive','profile','vault'].includes(name))continue;
        const row=el('label','control',label),input=el('input');input.type='checkbox';input.checked=set.has(name);
        input.onchange=()=>{if(input.checked)set.add(name);else set.delete(name);prefs[key]=[...set];change();};
        row.append(input);part.append(row);
      }
    }
  };
  Locker.overview=(box,stats,links,news,daily)=>{
    const strip=el('div','refStrip');
    for(const entry of recent().slice(0,12)){
      const [k,id]=entry.split(':');if(!allowed.has(k))continue;
      const b=button(studio.record(k,Number(id))?.title||k.replaceAll('_',' '),()=>inspect(k,Number(id)));
      const pic=el('img');pic.loading='lazy';pic.alt='';const u=lookWith({[k]:id});u.searchParams.set('scale',1);pic.src=u.href;
      pic.onerror=()=>pic.remove();b.prepend(pic);strip.append(b);
    }
    links.classList.add('launchGrid');
    links.replaceChildren();
    for(const k of shortcuts())if(Object.hasOwn(Locker.toolNames,k)){
      const link=button(Locker.toolNames[k],()=>route('#'+k));link.prepend(fashionIcon(k));links.append(link);
    }
    const recentBox=el('div');if(strip.childElementCount)recentBox.append(el('h3','','Recent picks'),strip);
    const nodes={stats,links,news,daily,recent:recentBox};
    const continueBox=el('div','resumeRow');
    const visits=read('pageVisits',[]);
    const last=Array.isArray(visits)&&visits.find(k=>k!=='picker'&&k!=='home'&&Object.hasOwn(Locker.toolNames,k)&&!['results','scan'].includes(k)&&!prefs.hiddenTools?.includes(k));
    const action=button('Continue customising',()=>route('#picker'),'primary');
    continueBox.append(action,button(last?'Resume '+Locker.toolNames[last]:'My collection',()=>route('#'+(last||'vault'))));
    const shelf=el('section','shelf15'),rail=el('div','refStrip'),title=el('h3','','Accessories');
    const caption=el('p','sub','Finding pieces for your avatar…');
    const header=el('div','heading');header.append(title,button('Archive ↗',()=>route('#archive')));
    shelf.append(header,caption,rail);
    box.append(continueBox,shelf);
    studio.loadIndex().then(()=>{
      if(!shelf.isConnected)return;
      const {featured,items}=accessoryShelf(studio.records(),allowed,styleKey);
      title.textContent=featured?'From the archive':'Accessory picks';
      caption.textContent=featured?'Archived or limited listings. Availability can change.':items.length?'Selected for your avatar style.':'Explore the archive to find more pieces.';
      for(const r of items){
        const tile=button(r.title||r.key,()=>inspect(r.key,r.id));
        const pic=thumb(r.key,r.id);pic.onerror=()=>pic.replaceWith(el('span','sub','No preview'));
        tile.prepend(pic);rail.append(tile);
      }
    });
    box.append(...order().map(k=>nodes[k]));
  };
  const bar=el('div','refBar'),status=el('span','refStatus');
  function network(){status.textContent=navigator.onLine===false?'Offline':'Online';status.classList.toggle('down',navigator.onLine===false);}
  network();for(const t of ['online','offline'])window.addEventListener(t,network);
  const original=button('Hold original',()=>{}),ghost=el('img','refGhost');
  original.title='Hold to compare with your saved avatar';ghost.alt='Saved avatar';ghost.hidden=true;
  img.after(ghost);
  function reveal(){
    const u=new URL(saved);u.searchParams.set('rotation',new URL(img.src).searchParams.get('rotation')||0);
    ghost.src=u.href;ghost.style.transform=img.style.transform;ghost.hidden=false;img.style.visibility='hidden';
  }
  function end(){ghost.hidden=true;img.style.visibility='';}
  ghost.onerror=end;
  original.onpointerdown=e=>{original.setPointerCapture(e.pointerId);reveal();};
  original.onkeydown=e=>{if([' ','Enter'].includes(e.key))reveal();};
  for(const t of ['pointerup','pointercancel','lostpointercapture','keyup','blur'])original.addEventListener(t,end);
  original.oncontextmenu=e=>e.preventDefault();
  function historyPanel(){
    const box=open('Edit history'),list=el('div','refStrip');
    function entry(value,label){
      const b=button(label,()=>{dialog.close();replace(value);}),pic=el('img');
      const u=lookWith(value);u.searchParams.set('scale',1);pic.alt='';pic.loading='lazy';pic.src=u.href;pic.onerror=()=>pic.remove();b.prepend(pic);list.append(b);
    }
    entry({},'Saved avatar');
    const prior=read('priorLook',null);
    if(prefs.draft!==false&&prior?.style===styleKey)entry(prior.value,'Before save');
    previous.slice().reverse().forEach((s,i)=>entry(JSON.parse(s),(i+1)+' back'));
    box.append(el('p','sub','Tap a thumbnail to preview it. Locked layers stay in place.'),list);
  }
  function keys(){open('Controls').append(el('p','sub','Double tap to zoom. Pinch to resize, drag to pan when zoomed or rotate at normal size. Swipe the item grid to change category. Hold a tile for details.'),el('p','sub','W Items · H Overview · M Mutation · D Database · G Lab · J Journal · / Search · ← → Rotate · Ctrl or ⌘ Z Undo · Shift with undo to redo · Esc Exit wide view'));}
  const historyButton=button('Edits',historyPanel);
  historyButton.title='View previous edits';
  bar.append(status,original,historyButton,button('Help',keys));
  document.querySelector('.nightnav').after(bar);
  document.addEventListener('keydown',e=>{if(e.key==='?'&&!dialog.open&&!e.target.closest('input,textarea,select,[contenteditable]'))keys();});
  let tap,point;
  stage.addEventListener('pointerdown',e=>{point=e.isPrimary?[e.clientX,e.clientY]:null;},true);
  stage.addEventListener('pointerup',e=>{
    if(!point||Math.hypot(e.clientX-point[0],e.clientY-point[1])>9)return;
    if(tap&&e.timeStamp-tap[2]<310&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])<30){frame(scale()>1?1:2.15);tap=null;}
    else tap=[...point,e.timeStamp];
  });
}

function accessoryShelf(rows,allowed,style,limit=8){
  const highlighted=[],references=[];
  for(const row of rows){
    if(!allowed.has(row.key)||row.id<0||!['hat','glasses','bag','earring','necklace','watch','ring','bracelet','accessory'].includes(row.key))continue;
    if(row.referenceStyle&&!style.endsWith('-'+row.referenceStyle)&&!row.live&&!row.archive)continue;
    const evidence=evidenceFor(row);
    if(evidence.includes('Unavailable'))continue;
    if(evidence.includes('Limited')||evidence.includes('Archived'))highlighted.push(row);
    else if(row.title&&references.length<limit)references.push(row);
    if(highlighted.length===limit)break;
  }
  return {featured:highlighted.length>0,items:highlighted.length?highlighted:references};
}
function similarPieces(rows,key,id,limit=6){
  const matches=[],other=[];let target;
  for(const r of rows)if(r.key===key&&r.id>=0){
    if(r.id===id)target=r;
    else other.push(r);
  }
  for(const r of other){
    const score=['collection','brand','colour','color'].reduce((n,k)=>n+(r[k]&&target?.[k]===r[k]?1:0),0);
    if(score)matches.push({r,score});
  }
  const picks=matches.sort((a,b)=>b.score-a.score).map(x=>x.r);
  return [...new Set([...picks,...other])].slice(0,limit);
}
function fashionIcon(key){
  const paths={
    hat:'M3 15h18l-2 3H5zM5 15V10a7 7 0 0 1 14 0v5M12 3v12',
    hair:'M4 14C0 3 14 0 19 6c4 5-1 8 2 14H5Q2 18 4 14ZM7 13Q12 11 13 6Q14 11 18 12',
    top:'M8 4 2 7l2 5 3-1v10h10V11l3 1 2-5-6-3a4 4 0 0 1-8 0Z',
    bottom:'M6 3h12l2 18h-6l-2-12-2 12H4zM6 6h12',
    footwear:'M3 8l5 2 3-3 4 5 6 2v5H3zM3 16h18',
    outerwear:'M8 3h8l5 5v10l-4-1v4H7v-4l-4 1V8zM8 3l4 7 4-7M12 10v11',
    glasses:'M2 10h8v3a4 4 0 0 1-8 0zM14 10h8v3a4 4 0 0 1-8 0zM10 12h4M2 10l2-4m18 4-2-4',
    archive:'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
    vault:'M4 3h16v18H4zM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    roulette:'M3 4h18v16H3zM7 8h1m4 4h1m4 4h1',
    challenge:'M7 3h10v6a5 5 0 0 1-10 0zM7 5H3q0 7 5 7m9-7h4q0 7-5 7M12 14v6m-5 1h10',
    showroom:'M3 6l9-4 9 4v12l-9 4-9-4zM3 6l9 5 9-5m-9 5v11'
  };
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',paths[key]||'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z');svg.append(path);
  return svg;
}
function installStudioGestures({look,panel,stage,grip,route,Locker,refresh}){
  let idle,origin;
  const sheet=Locker.dialog;
  let drag;
  sheet.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'||sheet.scrollTop>0||!e.target.closest('.heading')||e.target.closest('button,input,a')||innerWidth>760)return;
    drag=e.clientY;sheet.setPointerCapture(e.pointerId);
  });
  sheet.addEventListener('pointermove',e=>{
    if(drag===undefined||!sheet.hasPointerCapture(e.pointerId))return;
    sheet.style.transform='translateY('+Math.max(0,e.clientY-drag)+'px)';
  });
  function release(e){
    if(drag===undefined)return;
    if(e.type==='pointerup'&&e.clientY-drag>100)sheet.close();
    drag=undefined;sheet.style.removeProperty('transform');
  }
  for(const t of ['pointerup','pointercancel','lostpointercapture','close'])sheet.addEventListener(t,release);

  function wake(){
    clearTimeout(idle);look.classList.remove('idle15');
    idle=setTimeout(()=>{if(!look.matches(':focus-within'))look.classList.add('idle15');},3500);
  }
  for(const t of ['pointermove','pointerdown','focusin','focusout'])look.addEventListener(t,wake,{passive:true});
  wake();
  const viewport=window.visualViewport;
  function keyboard(){
    const raised=viewport&&innerHeight-viewport.height>130&&document.activeElement?.matches('input,select,textarea');
    document.body.classList.toggle('typing15',!!raised);
  }
  viewport?.addEventListener('resize',keyboard);
  for(const t of ['focusin','focusout'])document.addEventListener(t,keyboard);
  panel.addEventListener('touchstart',e=>{
    origin=null;
    if(e.touches.length!==1||window.scrollY>0||panel.scrollTop>0||!['home','archive'].includes(document.body.dataset.page))return;
    if(e.target.closest('button,a,input,textarea,select,.refStrip,.grip,.nightnav,.dialog'))return;
    origin=e.touches[0];
  },{passive:true});
  panel.addEventListener('touchend',e=>{
    const start=origin;origin=null;
    const end=e.changedTouches[0];
    if(!start||!end||Math.abs(end.clientX-start.clientX)>40||end.clientY-start.clientY<110)return;
    const page=document.body.dataset.page;
    if(!['archive','home'].includes(page))return;
    refresh();route('#'+page);Locker.tell('Refreshing catalogue…');
  },{passive:true});
  panel.addEventListener('touchcancel',()=>origin=null,{passive:true});
}
