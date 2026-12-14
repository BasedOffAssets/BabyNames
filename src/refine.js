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
function installRefinement({Locker,stage,img,saved,frame,scale,previous,lookWith,replace,route,inspect,recent,allowed,current,styleKey}){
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
        if(['scan','results'].includes(name)||key==='hiddenTools'&&['picker','archive','god','vault'].includes(name))continue;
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
      const b=button(k.replaceAll('_',' ')+' #'+id,()=>inspect(k,Number(id)));
      const pic=el('img');pic.loading='lazy';pic.alt='';const u=lookWith({[k]:id});u.searchParams.set('scale',1);pic.src=u.href;
      pic.onerror=()=>pic.remove();b.prepend(pic);strip.append(b);
    }
    links.classList.add('launchGrid');
    links.replaceChildren();
    for(const k of shortcuts())if(Object.hasOwn(Locker.toolNames,k))links.append(button(Locker.toolNames[k],()=>route('#'+k)));
    const recentBox=el('div');if(strip.childElementCount)recentBox.append(el('h3','','Recent picks'),strip);
    const nodes={stats,links,news,daily,recent:recentBox};
    const continueBox=el('div','resumeRow');
    const visits=read('pageVisits',[]);
    const last=Array.isArray(visits)&&visits.find(k=>k!=='home'&&Object.hasOwn(Locker.toolNames,k)&&!['results','scan'].includes(k)&&!prefs.hiddenTools?.includes(k));
    const action=button(last?'Continue in '+Locker.toolNames[last]:'Browse items',()=>route('#'+(last||'picker')),'primary');
    continueBox.append(action,button('Explore pages',()=>Locker.directory.show()));
    box.append(continueBox);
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
