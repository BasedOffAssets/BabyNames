'use strict';
let installPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
if(typeof navigator!=='undefined'&&navigator.serviceWorker)navigator.serviceWorker.register('/locker-worker.js').catch(()=>{});
function plusSuite(ctx,ui){
 const {Locker,el,button,read,write,download,tell,copy,route,allowed,current,typed,locked,styleKey,img,known,confirmed,replace,lookWith}=ctx;
 const {group,head,desc,field,input,select,preview,stage,valueMap,palette,serial,looksList,allRows,day,request,garment}=ui;
 const labels={bedroom:'My room',binder:'Binder',labPlus:'Remix lab',match:'Photo match',signals:'Rare finds',past:'Time machine',profile:'Profile',debug:'Diagnostics',app:'App'};
 const hidden=new Set(read('plusHidden',[])), settings=read('plusOptions',{});
 const list=k=>{const a=read(k,[]);return Array.isArray(a)?a:[];};
 const code=v=>'L2.'+btoa(JSON.stringify(v));
 const trim=v=>Object.fromEntries(Object.entries(v).filter(([k,id])=>allowed.has(k)&&Number.isSafeInteger(id)));
 const go=(text,id)=>button(text,()=>route('#'+id));
 const put=(k,v)=>{settings[k]=v;write('plusOptions',settings);};
 const toggle=(name,k,fn)=>{const n=input('checkbox','',name);n.checked=!!settings[k];n.onchange=()=>{put(k,n.checked);fn?.(n.checked);};return field(name,n);};
 const journalKey='plusDays'+styleKey;
 function snap(values){
   const date=new Date().toLocaleDateString('sv-SE');
   const rows=list(journalKey);
   if(rows[0]?.date===date&&serial(rows[0].values)===serial(values))return;
   write(journalKey,[{date,values},...rows].slice(0,366));
 }
 if(settings.daily&&list(journalKey)[0]?.date!==new Date().toLocaleDateString('sv-SE'))snap(trim(current));
 const tracker={loaded:0,errors:0};
 for(const event of ['error','load'])document.addEventListener(event,e=>{if(e.target?.tagName==='IMG')tracker[event==='load'?'loaded':'errors']++;},true);
 document.addEventListener('click',e=>{if(settings.haptic&&e.target.closest?.('button')&&typeof navigator!=='undefined')navigator.vibrate?.(8);});
 document.documentElement.classList.toggle('plusGlass',!!settings.glass);
 function launcher(box){
   const grid=el('div','plusGrid');
   for(const [id,label] of Object.entries(labels))if(!hidden.has(id))grid.append(go(label,id));
   box.append(grid,head('Customise Plus'));
   const controls=el('details');controls.append(el('summary','','Show or hide modules'));
   for(const [id,label] of Object.entries(labels)){
     const n=input('checkbox','',label);n.checked=!hidden.has(id);
     n.onchange=()=>{if(n.checked)hidden.delete(id);else hidden.add(id);write('plusHidden',[...hidden]);grid.replaceChildren(...Object.entries(labels).filter(([k])=>!hidden.has(k)).map(([k,v])=>go(v,k)));};
     controls.append(field(label,n));
   }
   box.append(controls,toggle('Frosted controls','glass',v=>document.documentElement.classList.toggle('plusGlass',v)),toggle('Tap feedback where supported','haptic'),toggle('Swipe between Plus pages','swipe'));
 }
 function bedroom(box){
   const shell=el('div','loft'),sky=el('div','windowPane'),rack=el('div','furniture'),avatar=preview(valueMap());
   const clock=new Date().getHours(),light=input('color',settings.light||'#ad97ff','LED colour');
   const weather=select({auto:'Local time',night:'Night',day:'Daylight',rain:'Rain',snow:'Snow'},'Outside');
   weather.value=settings.weather||'auto';
   function paint(){
     shell.style.setProperty('--led',light.value);
     shell.dataset.weather=weather.value==='auto'?(clock>=7&&clock<19?'day':'night'):weather.value;
   }
   light.oninput=paint;light.onchange=()=>put('light',light.value);weather.onchange=()=>{paint();put('weather',weather.value);};paint();
   avatar.className='tenant';shell.append(sky,rack,avatar);
   const edit=input('checkbox','','Arrange furniture');
   let selected;
   const layout=read('roomLayout',{});
   const blocks=[['Wardrobe','picker',6,38],['Mirror','god',72,34],['Cards','binder',68,69],['Shoes','outfits',9,76],['Gallery','cards',12,10]];
   const wallCard=list('plusCards').find(p=>p.style===styleKey);
   function place(){
     rack.replaceChildren();selected=null;
     for(const [title,id,dx,dy] of blocks){
       const b=button('',()=>{if(!edit.checked)return route('#'+id);selected=b;for(const n of rack.children)n.setAttribute('aria-pressed',String(n===b));});
       b.dataset.piece=title;
       const [x,y]=layout[title]||[dx,dy];b.style.left=x+'%';b.style.top=y+'%';
       if(title==='Gallery'||title==='Mirror')b.append(preview(title==='Gallery'&&wallCard?wallCard.values:valueMap()));
       b.append(el('span','',title));rack.append(b);
     }
   }
   place();
   function shift(dx,dy){
     if(!selected)return tell('Turn on arrange and choose a display.');
     const x=Math.max(0,Math.min(78,parseFloat(selected.style.left)+dx)),y=Math.max(1,Math.min(100-100*selected.offsetHeight/shell.clientHeight,parseFloat(selected.style.top)+dy));
     selected.style.left=x+'%';selected.style.top=y+'%';layout[selected.dataset.piece]=[x,y];write('roomLayout',layout);
   }
   const move=group(...[['Left',-4,0],['Up',0,-4],['Down',0,4],['Right',4,0]].map(([k,x,y])=>button(k,()=>shift(x,y))),button('Reset room',()=>{for(const k of Object.keys(layout))delete layout[k];write('roomLayout',{});place();}));
   move.hidden=true;edit.onchange=()=>{move.hidden=!edit.checked;shell.classList.toggle('arrange',edit.checked);};
   box.append(shell,desc('Tap a display to open it. In Arrange, select a piece and use the arrows.'),group(weather,field('LED',light),field('Arrange',edit)),move);
 }
 function binder(box){
   const rows=list('plusCards'),grid=el('div','plusGrid');
   box.append(go('Design a card','cards'),desc('Stored in this browser. Reopen a card to export it.'),grid);
   if(!rows.length)grid.append(desc('No cards saved yet.'));
   for(const p of rows){
     const side=el('div','bound'),tile=button('',()=>{
       if(p.style!==styleKey)return tell('Switch avatar styles before reopening.');
       write('openCard',p);route('#cards');
     });
     tile.append(preview(p.values),el('b','',p.name),desc(p.finish+' · '+(p.edition||p.id)));
     side.append(tile,button('Remove',()=>{if(confirm('Remove this card from your binder?')){write('plusCards',rows.filter(r=>r!==p));route('#binder');}}));grid.append(side);
   }
   const id=input('search','','Card serial');id.placeholder='Check serial in binder';const info=desc('');
   id.oninput=()=>{const p=rows.find(r=>[r.id,r.edition].includes(id.value.trim().toUpperCase()));info.textContent=p&&p.style===styleKey&&serial(p.values)===p.id?'Appearance matches '+p.name:'No matching local appearance';};
   box.append(id,info);
 }
 function labPlus(box){
   const base=valueMap(),grid=el('div','plusGrid'),status=desc(''),limit=input('range',5,'Number of changes');limit.min=1;limit.max=20;
   const filter=select({all:'All available traits',face:'Face and hair',wear:'Clothing only',tone:'Extreme colours'},'Vary');
   const locks=el('details');locks.append(el('summary','','Feature locks'));
   for(const k of [...allowed].sort()){
     const n=input('checkbox','',k);n.checked=locked.has(k);n.onchange=()=>{if(n.checked)locked.add(k);else locked.delete(k);};locks.append(field(k.replaceAll('_',' '),n));
   }
   const shuffle=()=>{
     const keys=[...allowed].filter(k=>!locked.has(k)&&(filter.value==='all'||(filter.value==='wear'&&garment.test(k))||(filter.value==='face'&&!garment.test(k))||(filter.value==='tone'&&/_tone\d*$/.test(k)))&&(known[k]?.length||confirmed[k]?.length||/_tone\d*$/.test(k)));
     const seen=new Set([serial(base)]);grid.replaceChildren();
     for(let i=0;i<140&&seen.size<=20;i++){
       const next={...base},pool=keys.slice();
       for(let j=0;j<Number(limit.value)&&pool.length;j++){
         const k=pool.splice(Math.floor(Math.random()*pool.length),1)[0],ids=[...(known[k]||[]),...(confirmed[k]||[])];
         next[k]=/_tone\d*$/.test(k)?Math.floor(Math.random()*16777216):ids[Math.floor(Math.random()*ids.length)];
       }
       const signature=serial(next);if(seen.has(signature))continue;seen.add(signature);
       const b=button('',()=>{const v={...next},now=valueMap();for(const k of locked){delete v[k];if(k in now)v[k]=now[k];}stage(v);});
       b.append(preview(next),el('span','',signature));grid.append(b);
     }
     status.textContent=(seen.size-1)+' variations · preview only. Save explicitly to apply.';
   };
   box.append(group(filter,field('Changes',limit),button('Generate 20',shuffle,'primary')),locks,group(button('Restore start',()=>stage(base)),go('Fusion','dna'),go('Compare','compare'),go('Tests','experiments')),status,grid);
 }
 function past(box){
   const days=list(journalKey),filter=input('month',days[0]?.date.slice(0,7)||'','Month'),panel=el('div'),screen=el('div'),cards=el('div','plusGrid');
   let timer;
   function paint(){
     clearInterval(timer);screen.replaceChildren();cards.replaceChildren();
     const rows=days.filter(d=>d.date.startsWith(filter.value)).reverse(),freq=new Map(),swatches=new Map();
     for(const d of rows){
       for(const [k,v] of Object.entries(d.values))if(garment.test(k)&&v>=0&&!k.includes('tone'))freq.set(k+' #'+v,(freq.get(k+' #'+v)||0)+1);
       for(const c of palette(d.values))swatches.set(c,(swatches.get(c)||0)+1);
       const b=button('',()=>stage(d.values));b.append(preview(d.values),el('span','',d.date));cards.append(b);
     }
     const rank=m=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,n])=>k+' × '+n).join(' · ');
     let i=0;
     const advance=()=>{if(!rows.length)return;const d=rows[i++%rows.length];screen.replaceChildren(preview(d.values),desc(d.date));Locker.motion.play(screen,[{opacity:0},{opacity:1}],550);};
     const play=button('Play month',()=>{if(timer){clearInterval(timer);timer=null;play.textContent='Play month';}else{advance();timer=setInterval(advance,2300);play.textContent='Pause';}});
     timer=null;play.disabled=!rows.length;
     panel.replaceChildren(desc(rows.length+' snapshots · '+rank(freq)),desc(rank(swatches)),play);
   }
   filter.onchange=paint;box.append(toggle('Capture the first look on days I visit','daily'),desc('Local history begins when enabled. Manual saves keep the latest look for each day.'),group(filter,button('Save today',()=>{snap(valueMap());route('#past');}),go('Server backups','backups')),panel,screen,cards);paint();
   return ()=>clearInterval(timer);
 }
 function signals(box){
   const msg=desc('Reading your index…'),grid=el('div','plusGrid'),filter=select({history:'Historical and missing',back:'Returned listings',duplicates:'Repeated titles',find:'IDs and names'},'Listing signals');
   const search=input('search','','IDs or words');search.placeholder='Type a name or paste IDs';
   const scan=input('file','','Read screenshot');scan.accept='image/png,image/jpeg,image/webp';
   const notice=desc('');const more=button('More',()=>show(true));let rows=[],position=0,visible=[];
   function show(append=false){
     if(!append){
       position=0;grid.replaceChildren();
       const terms=search.value.trim().toLowerCase().split(/[ ,\n]+/).filter(Boolean);
       visible=rows.filter(r=>{
         const key=r.key+' '+r.id+' '+(r.title||'')+' '+(r.collection||'');
         return (filter.value==='find'||(filter.value==='duplicates'&&r.repeated)||(filter.value==='back'&&r.returned)||(filter.value==='history'&&(r.missing||r.archive||r.source==='Archive')))&&(!terms.length||terms.some(t=>/^\d+$/.test(t)?String(r.id)===t:key.toLowerCase().includes(t)));
       });
       msg.textContent=visible.length+' matches · Repeated names are leads. Listing history cannot establish ownership or rarity.';
     }
     for(const r of visible.slice(position,position+16)){
       const b=button('',()=>{if(allowed.has(r.key))ctx.inspect(r.key,r.id);else tell('Not supported by this avatar style.');});
       const evidence=[r.first&&'first '+r.first,r.last&&'last '+r.last,r.missing&&'missing '+r.missing,r.returned&&'returned',r.archive&&'archive'].filter(Boolean);
       if(allowed.has(r.key))b.append(ctx.thumb(r.key,r.id));
       b.append(el('strong','',(r.title||r.key)+' #'+r.id),desc(evidence.join(' · ')||r.source||'Reference'));grid.append(b);
     }
     position+=16;more.hidden=position>=visible.length;
   }
   scan.onchange=async()=>{
     let pic;try{
       if(!window.TextDetector||!scan.files[0]||scan.files[0].size>12000000)throw Error();
       pic=await createImageBitmap(scan.files[0]);const text=(await new window.TextDetector().detect(pic)).map(r=>r.rawValue).join(' ');
       const ids=text.match(/\b\d{2,9}\b/g);if(!ids)throw Error();search.value=ids.join(' ');filter.value='find';show();
     }catch{notice.textContent='Image text detection unavailable or no IDs found. Use Copy Text in your photo app and paste the IDs here.';}finally{pic?.close();}
   };
   filter.onchange=search.oninput=()=>show();box.append(group(filter,search),field('Read screenshot locally where supported',scan),notice,group(go('History','history'),go('New items','tracker'),go('Research','research'),go('Museum','museum')),msg,grid,more);
   allRows().then(data=>{
     const seen=new Map();
     for(const r of data)if(r.title){const k=r.key+r.title.toLowerCase();seen.set(k,1+(seen.get(k)||0));}
     rows=data.map(r=>({...r,repeated:r.title&&seen.get(r.key+r.title.toLowerCase())>1}));show();
   }).catch(()=>msg.textContent='Could not load the index.');
 }
 function match(box){
   const upload=input('file','','Outfit photo');upload.accept='image/jpeg,image/png,image/webp';
   const status=desc('Photo stays on this device. Crop it to your clothing for closer results. Scores combine palette and spatial colour patterns.'),grid=el('div','plusGrid'),previewCanvas=el('canvas','photoSample');
   const cat=select({outfit:'Outfit',hat:'Hat',glasses:'Glasses',footwear:'Shoes',top:'Top',bottom:'Bottom'},'Item type');
   const detail=desc('');let active=true,job=0,tones=[],reference;
   function mosaic(pic){
     const canvas=el('canvas');canvas.width=canvas.height=8;
     const pen=canvas.getContext('2d');pen.drawImage(pic,0,0,8,8);
     return pen.getImageData(0,0,8,8).data;
   }
   const rgb=x=>[(x>>16)&255,(x>>8)&255,x&255];
   const distance=(a,b)=>Math.sqrt(rgb(a).reduce((n,v,i)=>n+(v-rgb(b)[i])**2,0));
   function sample(pic){
     const c=el('canvas');c.width=c.height=36;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(pic,0,0,36,36);
     const pixels=g.getImageData(0,0,36,36).data,m=new Map();
     for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>170){
       const id=((pixels[i]&224)<<16)|((pixels[i+1]&224)<<8)|(pixels[i+2]&224);m.set(id,1+(m.get(id)||0));
     }
     return [...m].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k])=>k);
   }
   const swatch=id=>'#'+id.toString(16).padStart(6,'0');
   upload.onchange=async()=>{
     const f=upload.files[0];if(!f||f.size>12000000)return tell('Choose a picture under 12 MB.');
     let pic;try{
       pic=await createImageBitmap(f);tones=sample(pic);reference=mosaic(pic);
       previewCanvas.width=360;previewCanvas.height=216;
       const g=previewCanvas.getContext('2d');g.drawImage(pic,0,0,360,180);
       tones.forEach((x,i)=>{g.fillStyle=swatch(x);g.fillRect(i*72,180,72,36);});
       detail.textContent=tones.map(swatch).join(' · ');
     }catch{tell('Choose a readable image.');}finally{pic?.close();}
   };
   const find=button('Find similar looks',async()=>{
     if(!tones.length)return tell('Choose a clothing photo first.');
     const key=cat.value;if(!allowed.has(key))return tell('Choose a supported category.');
     const run=++job,ids=[...new Set([...(confirmed[key]||[]),...(known[key]||[])])].filter(n=>n>=0),results=[];
     const size=Math.min(18,ids.length);
     grid.replaceChildren();status.textContent='Comparing up to '+size+' catalogue previews…';find.disabled=true;
     let i=0;
     async function step(){
       while(active&&job===run&&i<size){
         const id=ids[Math.floor(i++*ids.length/size)];let pic;
         try{
           const url=lookWith({...typed(),[key]:id});url.searchParams.set('scale','1');
           const r=await fetch(url.href,{cache:'force-cache',credentials:'omit',signal:AbortSignal.timeout(5500)});
           if(!r.ok)continue;pic=await createImageBitmap(await r.blob());const colors=sample(pic);if(!colors.length)continue;
           const d=tones.reduce((n,a)=>n+Math.min(...colors.map(b=>distance(a,b))),0)/tones.length;
           results.push({id,score:Math.round(100*(1-.65*d/442-.35*pixelDistance(reference,mosaic(pic))/255))});
         }catch{}finally{pic?.close();}
       }
     }
     await Promise.all([step(),step(),step()]);find.disabled=false;if(!active||run!==job)return;
     status.textContent=results.length?'Closest visual matches among '+results.length+' full avatar previews. Colours include skin and hair.':'No readable previews. You can still use the extracted palette.';
     for(const r of results.sort((a,b)=>b.score-a.score).slice(0,6)){
       const tile=button('',()=>locked.has(key)?tell('Feature locked'):ctx.choose(key,r.id));tile.append(ctx.thumb(key,r.id),el('span','','#'+r.id+' · '+r.score+'% visual match'));grid.append(tile);
     }
   });
   box.append(status,upload,previewCanvas,detail,group(cat,find,button('Preview palette',()=>{
     if(!tones.length)return tell('Choose a photo first.');
     const v=typed();let n=0;for(const k of Object.keys(valueMap()))if(garment.test(k)&&/_tone\d*$/.test(k)&&!locked.has(k))v[k]=tones[n++%tones.length];
     if(n)replace(v);else tell('No unlocked clothing tones on this avatar.');
   }),go('Stylist','mix')),grid);
   return ()=>{active=false;job++;};
 }
 function profile(box){
   box.append(group(button('Settings',()=>Locker.settings(),'primary'),go('Backups','backups'),go('Activity','activity'),go('Advanced tools','plus'),go('Diagnostics','debug')));
   const saved=read('plusProfile',{}),name=input('text',saved.name||'My wardrobe','Display name'),tint=input('color',saved.tint||'#8198bf','Banner');
   const fits=looksList(),picks=new Set(saved.style===styleKey&&saved.fits?.length?saved.fits.map((v,i)=>{const p={name:'Profile '+(i+1),values:v};fits.push(p);return p;}):[fits[0]]),sample=el('div','profileStrip'),links=el('div');
   name.maxLength=40;
   const paint=()=>{sample.style.setProperty('--stripe',tint.value);sample.replaceChildren(head(name.value),...[...picks].map(p=>preview(p.values)));};
   tint.oninput=name.oninput=paint;paint();
   const body=()=>({name:name.value,tint:tint.value,style:styleKey,fits:[...picks].map(p=>trim(p.values))});
   const post=async(action,id='')=>{
     const params=new URLSearchParams({action,id,_csrf:document.querySelector('meta[name="csrf"]').content});
     if(action==='create')params.set('profile',JSON.stringify(body()));
     try{
       const rows=await request('/editions',{method:'POST',body:params});
       links.replaceChildren(head('Live links · '+rows.length));
       for(const r of rows)links.append(desc(r.name+' · expires '+day(r.until)),group(button('Copy link',()=>copy(location.origin+'/showcase/'+r.id)),button('Revoke',()=>post('revoke',r.id))));
     }catch{tell('Could not update links. Check sign-in, profile size and the 12-link limit.');}
   };
   box.append(sample,group(field('Display name',name),field('Banner',tint)),desc('Choose up to three appearances. Keep personal details out of the display name.'));
   for(const p of fits){const n=input('checkbox','',p.name);n.checked=picks.has(p);n.onchange=()=>{if(n.checked&&picks.size>=3){n.checked=false;return tell('Choose at most three.');}if(n.checked)picks.add(p);else picks.delete(p);paint();};box.append(field(p.name,n));}
   box.append(button('Save privately on this device',()=>{write('plusProfile',body());tell('Profile saved locally');}),desc('Only Create link publishes a snapshot. Anyone with it can view the name, looks and cosmetic IDs for seven days. Revoke to stop future views. Copies already made remain.'),button('Create link',()=>{
     if(picks.size&&confirm('Share this snapshot with anyone who has its link for seven days?'))post('create');
   }),links);post('list');
 }
 function debug(box){
   const panel=el('div'),data=el('textarea');data.rows=8;data.setAttribute('aria-label','Cosmetic IDs JSON');data.value=JSON.stringify(valueMap(),null,2);
   async function update(){
     const usage=await (typeof navigator==='undefined'?null:navigator.storage?.estimate?.());
     const list=typeof performance.getEntriesByType==='function'?performance.getEntriesByType('resource').filter(e=>e.initiatorType==='img'):[];
     const timing=list.length?Math.round(list.reduce((n,e)=>n+e.duration,0)/list.length)+' ms':'Unavailable';
     panel.replaceChildren(head('This visit'),desc('Image loads '+tracker.loaded+' · failed '+tracker.errors+' · average '+timing),desc('Style '+styleKey+' · '+allowed.size+' editable fields · '+Object.values(known).flat().length+' catalogue entries'),desc('Origin storage '+(usage?Math.round(usage.usage/1024)+' KB':'unavailable')));
   }
   box.append(panel,group(button('Refresh',update),go('Compatibility','experiments'),go('Backups','backups'),button('Clear offline fits',()=>{write('offlineFits',[]);tell('Offline fits cleared');})),head('Appearance JSON'),desc('Use integer IDs or −1 for removal. Locked fields are retained.'),data,group(button('Preview JSON',()=>{
     try{const v=JSON.parse(data.value);if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length===0||Object.entries(v).some(([k,n])=>!allowed.has(k)||!Number.isSafeInteger(n)||n< -1))throw Error();
       const now=valueMap();for(const k of locked){delete v[k];if(k in now)v[k]=now[k];}stage(v);
     }catch{tell('Invalid JSON, property or ID.');}
   }),button('Download JSON',()=>download('appearance.json',JSON.stringify({style:styleKey,values:valueMap()})))));
   update().catch(()=>tell('Storage estimate unavailable.'));
 }
 function app(box){
   const saved=el('div');
   const paint=()=>{saved.replaceChildren();for(const p of list('offlineFits'))saved.append(group(button(p.name,()=>copy(p.code)),button('Remove',()=>{write('offlineFits',list('offlineFits').filter(x=>x.code!==p.code));paint();})));};
   box.append(desc('Use Add to Home Screen in Safari’s Share menu or Install app in a supported browser.'),button('Install Locker',async()=>{if(!installPrompt)return tell('Use your browser menu to install if available.');await installPrompt.prompt();installPrompt=null;}),
     head('Offline fits'),desc('Pin codes only on a private device. Anyone using this browser can read them offline. No passwords or account pages are cached. Tap a pinned fit to copy its code.'));
   const choice=select(Object.fromEntries(looksList().map((p,i)=>[i,p.name])),'Fit');
   box.append(group(choice,button('Pin offline',()=>{const p=looksList()[Number(choice.value)||0],c=code(trim(p.values));write('offlineFits',[{name:p.name,code:c},...list('offlineFits').filter(r=>r.code!==c)].slice(0,24));paint();})),saved);paint();
   box.append(button('Enable discovery alerts while open',async()=>{
     if(!('Notification' in window))return tell('Notifications unavailable in this browser.');
     try{put('notify',(await Notification.requestPermission())==='granted');tell(settings.notify?'Alerts enabled':'Notifications not allowed');}catch{tell('Notifications unavailable.');}
   }),button('Disable alerts',()=>put('notify',false)));
 }
 function notices(){
   if(!settings.notify||!window.Notification||Notification.permission!=='granted')return;
   request('/collection').then(async r=>{
     const old=Number(read('plusCount',r.count));write('plusCount',r.count);
     if(old<r.count){const reg=await navigator.serviceWorker?.getRegistration();await reg?.showNotification('Locker',{body:(r.count-old)+' catalogue additions',tag:'locker-count'});}
   }).catch(()=>{});
 }
 if(typeof navigator!=='undefined'){notices();window.addEventListener('focus',notices);}
 function render(name,box){
   if(name!=='plus')box.append(go('← Plus','plus'));
   if(settings.swipe){
     let start;
     box.ontouchstart=e=>{start=e.target.closest('input,button,select,textarea,canvas,.tools')?null:e.touches[0];};
     box.ontouchend=e=>{if(!start)return;const end=e.changedTouches[0],dx=end.clientX-start.clientX;if(Math.abs(dx)>90&&Math.abs(end.clientY-start.clientY)<40){const pages=['plus',...Object.keys(labels).filter(k=>!hidden.has(k))];route('#'+pages[(pages.indexOf(name)+(dx<0?1:-1)+pages.length)%pages.length]);}};
   }else box.ontouchstart=box.ontouchend=null;
   return ({plus:launcher,bedroom,binder,labPlus,match,signals,past,profile,debug,app})[name](box);
 }
 return {labels,render};
}

// Render locally to the format supported by the browser. No screen capture.
async function lockerFilm(sources,title,finish,download,tell){
 if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return tell('Video recording unavailable. Use HTML export.');
 const pictures=[];let stream;
 try{
   for(const url of sources.slice(0,12)){
     const r=await fetch(url,{credentials:'omit',cache:'force-cache',signal:AbortSignal.timeout(8500)});
     if(!r.ok)throw Error();
     pictures.push(await createImageBitmap(await r.blob()));
   }
   if(!pictures.length)throw Error();
   const canvas=document.createElement('canvas');canvas.width=720;canvas.height=1000;
   const c=canvas.getContext('2d');
   stream=canvas.captureStream(24);
   const mime=['video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
   if(!mime)throw Error();
   const rec=new MediaRecorder(stream,{mimeType:mime}),parts=[];
   const done=new Promise((ok,no)=>{rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};rec.onerror=no;rec.onstop=ok;});
   rec.start();
   const duration=pictures.length===1?4:pictures.length*1.65;
   for(let i=0;i<duration*24;i++){
     const t=i/(duration*24),pic=pictures[Math.floor(t*pictures.length)];
     const g=c.createLinearGradient(-420+900*t,0,650+800*t,1000);
     for(const [n,color] of ['#143352','#8955a9','#b4eeff','#ed97ab','#31284f'].entries())g.addColorStop(n/4,color);
     c.fillStyle='#10121c';c.fillRect(0,0,720,1000);c.save();c.translate(360,500);c.rotate(Math.sin(t*Math.PI*2)*.045);
     c.fillStyle=g;c.fillRect(-310,-440,620,880);c.fillStyle='#101322';c.fillRect(-296,-426,592,840);
     c.fillStyle=g;c.fillRect(-280,-330,560,610);
     const scale=Math.min(540/pic.width,580/pic.height);
     c.drawImage(pic,-pic.width*scale/2,-30-pic.height*scale/2,pic.width*scale,pic.height*scale);
     c.fillStyle='white';c.font='900 italic 51px sans-serif';c.fillText(title,-264,-360,528);
     c.font='bold 27px monospace';c.fillText('LOCKER   /   '+finish.toUpperCase(),-262,350,530);
     c.restore();await new Promise(ok=>setTimeout(ok,42));
   }
   rec.stop();await done;if(!parts.length)throw Error();
   download('locker-film.'+mime.split('/')[1],new Blob(parts,{type:mime}));
 }catch{tell('Recording failed or image unavailable. Try HTML export.');}
 finally{for(const pic of pictures)pic.close();stream?.getTracks().forEach(t=>t.stop());}
}
