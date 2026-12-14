// Keep catalogue observations separate from browser-local labels and selections.
function mergeWardrobe(rows,known,confirmed,current){
  const index=new Map();
  function add(key,id,fields={}){
    if(!Number.isSafeInteger(id)||id<0||!(/^[a-z][a-z0-9_]*$/).test(key))return;
    const tag=key+':'+id;
    index.set(tag,{...index.get(tag),...fields,key,id});
  }
  for(const [key,ids] of Object.entries(known))for(const id of ids)add(key,id);
  for(const [id,title] of outfitGallery)add('outfit',id,{title,source:'Reference',referenceStyle:'5'});
  for(const [key,id,title,colour] of [
    ['hat',2776,'Golden crown','Gold'],['hat',2869,'Cowboy hat','Brown'],
    ['hat',2875,'Beret','Red'],['hat',2787,'Hard hat','Yellow'],
    ['glasses',2841,'Sunglasses','Black'],['glasses',2473,'Round frames','Black'],
    ['glasses',2453,'Square frames','Yellow'],['glasses',2381,'Cat-eye','Green'],
    ['glasses',2446,'Aviators','Blue'],['glasses',2415,'Heart shades','Red'],
    ['hat',2546,'Baseball cap','Blue'],['hat',2571,'Beanie','Green']
  ])add(key,id,{title,colour,referenceStyle:'5',source:'Reference'});
  for(const row of rows)add(row.key,row.id,row);
  for(const [key,ids] of Object.entries(confirmed))for(const id of ids)add(key,id,{worn:true});
  for(const [key,id] of Object.entries(current))add(key,id,{worn:true,equipped:true});
  return index;
}
function lockerGradient(a,b,n){
  const start=parseInt(a.slice(1),16),end=parseInt(b.slice(1),16);
  return Array.from({length:n},(_,i)=>[16,8,0].reduce((rgb,shift)=>{
    const x=(start>>shift)&255,y=(end>>shift)&255;
    return (rgb<<8)+Math.round(x+(y-x)*i/Math.max(1,n-1));
  },0));
}
function installWardrobe(ctx,ui){
  const {Locker,el,button,read,write,open,dialog,route,words,thumb,styleKey,known,current,confirmed,allowed,inspect,choose,locked,typed,replace,download,tell}=ctx;
  const {head,desc,group,preview,stage,request,day,field,input,select,presets,annotated,allRows}=ui;
  const wish=new Set(read('wishlist',[])),compare=new Set();
  const title=r=>r.title||words(r.key)+' #'+r.id;
  const pick=(s)=>{const [key,id]=s.split(':');return {key,id:Number(id)};};
  const go=(label,name)=>button(label,()=>route('#'+name));
  const grid=()=>el('div','tiles sixTiles');
  const tagCard=r=>{
    const b=button('',()=>inspect(r.key,r.id),'tile');
    b.append(thumb(r.key,r.id),title(r));return b;
  };
  function shortlist(){
    const box=open('Compare items'),line=grid();
    box.append(desc('Each preview uses the same starting look.'),line);
    for(const tag of compare){
      const {key,id}=pick(tag),cell=el('div');
      cell.append(tagCard({key,id}),button('Remove',()=>{compare.delete(tag);shortlist();}));
      line.append(cell);
    }
    if(!compare.size)box.append(desc('Open an item and select Add to comparison.'));
  }
  function actions(box,key,id){
    const tag=key+':'+id;
    const save=button(wish.has(tag)?'Remove from wishlist':'Add to wishlist',()=>{
      if(wish.has(tag))wish.delete(tag);else wish.add(tag);
      write('wishlist',[...wish]);save.textContent=wish.has(tag)?'Remove from wishlist':'Add to wishlist';
    });
    const pin=button(compare.has(tag)?'Remove from comparison':'Add to comparison',()=>{
      if(compare.has(tag))compare.delete(tag);
      else if(compare.size<6)compare.add(tag);
      else {pin.textContent='Six selected · open comparison';pin.onclick=shortlist;return;}
      pin.textContent=compare.has(tag)?'Remove from comparison':'Add to comparison';
      line.textContent='Compare ('+compare.size+')';
    });
    const line=button('Compare ('+compare.size+')',shortlist);
    box.append(group(save,pin,line));
    const slots=Object.keys(current).filter(k=>k.startsWith(key+'_tone')&&allowed.has(k));
    if(slots.length){
      const variations=group();
      for(const slot of slots){
        const colour=input('color','#'+(Number(typed()[slot]??current[slot])&0xffffff).toString(16).padStart(6,'0'),words(slot));
        colour.onchange=()=>{dialog.close();replace({...typed(),[key]:id,[slot]:parseInt(colour.value.slice(1),16)});};
        variations.append(field(words(slot),colour));
      }
      box.append(head('Preview a colour variation'),variations);
    }
    const worn=desc('Checking saved history…');box.append(worn);
    history().then(rows=>{
      const dates=rows.filter(r=>r.values[key]===id).map(r=>day(r.time));
      worn.textContent=dates.length?'Seen in '+dates.length+' snapshots · '+dates.slice(0,4).join(' · '):'No matching snapshot for this style.';
    }).catch(()=>worn.textContent='Snapshot history unavailable.');
  }
  let historyPromise;
  const history=()=>historyPromise ||= request('/backups').then(r=>r.entries.filter(e=>e.style===styleKey).sort((a,b)=>b.time-a.time)).catch(e=>{historyPromise=null;throw e;});
  function home(box){
    const stars=read('favourites',[]),fits=[...document.querySelectorAll('#looks .wear')].reverse();
    const stats=el('div','sixStats');
    for(const [label,count,to] of [['Saved',fits.length,'looks'],['Favourites',stars.length,'stars'],['Wishlist',wish.size,'wishlist'],['Presets',presets.filter(p=>p.style===styleKey).length,'journal']]){
      const b=go('',to),num=el('strong','',String(count));b.append(num,label);stats.append(b);ctx.Locker?.motion?.count(num,count);
    }
    box.append(stats,group(go('Discover','discover'),go('Smart search','smart'),go('Timeline','timeline'),go('Compare','compare'),go('Wardrobe','picker'),go('Outfits','outfits'),go('Mutation Lab','mutation'),go('Colours','colours'),go('Features','features'),go('Tests','experiments'),go('Generate','lab'),go('Calendar','journal'),go('Database','database')));
    const now=new Date(),seed=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000;
    const ids=known.outfit?.filter(id=>id>0)||[];
    const [id,name]=ids.length?[ids[seed%ids.length],'Outfit #'+ids[seed%ids.length]]:outfitGallery[seed%outfitGallery.length];
    const daily=el('div','sixDaily'),info=el('div');
    info.append(head('Today’s pick'),el('strong','',name),group(button('Preview',()=>{
      if(['outfit','top','bottom','footwear','outerwear','sock'].some(k=>locked.has(k)))return tell('Unlock the clothing layers in Studio first.');
      choose('outfit',id);
    },'primary'),button('Details',()=>inspect('outfit',id))));
    daily.append(preview({outfit:id}),info);box.append(daily);
    const recent=grid();
    box.append(head('Latest discoveries'),recent);
    allRows().then(rows=>{
      const items=rows.filter(r=>r.added||r.first).sort((a,b)=>String(b.added||b.first).localeCompare(String(a.added||a.first))).slice(0,4);
      if(!items.length)recent.append(desc('No dated discoveries yet.'));
      for(const r of items)recent.append(tagCard(r));
    }).catch(()=>recent.append(desc('Discoveries unavailable.')));
    if(fits.length){
      const line=grid();box.append(head('Recently saved'),line);
      for(const card of fits.slice(0,4)){
        const b=button('',()=>card.click(),'tile');b.append(card.querySelector('img').cloneNode(),card.textContent);line.append(b);
      }
    }
    if(stars.length){
      const line=grid();box.append(head('Favourite pieces'),line);
      for(const t of stars.slice(-4).reverse())line.append(tagCard(pick(t)));
    }
    box.append(head('More tools'),group(go('Equipped','studio'),go('Exact IDs','manual'),go('Worn finds','finds'),go('Activity','activity'),go('Backups','backups'),button('Settings',()=>Locker.settings())));
    box.append(head('Shortcuts'),desc('M mutations · W wardrobe · G generator · D database · H home · / search · Ctrl or ⌘ Z undo'));
  }
  function wishlist(box){
    box.append(group(button('Compare ('+compare.size+')',shortlist),go('Browse database','database')));
    const line=grid();box.append(line);
    function draw(){
      line.replaceChildren();
      if(!wish.size)line.append(desc('Use ••• on an item to add it here.'));
      for(const t of [...wish].reverse()){
        const cell=el('div');cell.append(tagCard(pick(t)),button('Remove',()=>{wish.delete(t);write('wishlist',[...wish]);draw();}));line.append(cell);
      }
    }
    draw();dialog.addEventListener('close',draw,{once:true});
  }
  function journal(box){
    box.append(group(go('Save a preset','lab'),go('Saved fits','looks'),go('Backups','backups')));
    const mine=()=>presets.filter(p=>p?.style===styleKey&&p.values);
    const q=input('search','','Filter presets');q.placeholder='Name, folder or tag';
    const list=grid();
    function draw(){
      list.replaceChildren();
      for(const p of mine().filter(p=>[p.title,p.folder,p.tags].join(' ').toLowerCase().includes(q.value.trim().toLowerCase()))){
        const cell=el('article'),b=button('',()=>stage(p.values,p.style),'tile');
        b.append(preview(p.values),p.title);
        cell.append(b,desc([p.folder,p.tags].filter(Boolean).join(' · ')),button('Organise',()=>{
          const modal=open('Organise preset');
          const fields=['title','folder','tags'].map(k=>input('text',p[k]||'',k));
          fields.forEach((n,i)=>{n.maxLength=90;modal.append(field(['Name','Folder','Tags'][i],n));});
          modal.append(button('Save',()=>{
            if(!fields[0].value.trim())return fields[0].focus();
            [p.title,p.folder,p.tags]=fields.map(n=>n.value.trim());write('presets',presets);dialog.close();draw();
          }));
        }));
        list.append(cell);
      }
      if(!list.children.length)list.append(desc('No matching local presets.'));
    }
    q.oninput=draw;box.append(head('Local presets'),q,list);draw();
    const month=input('month','','Month'),now=new Date();
    const monthKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
    month.value=monthKey(now);
    const calendar=el('div','sixCalendar'),timeline=el('div');
    box.append(head('Outfit calendar'),desc('Recorded snapshots and local presets only. Select a day to preview its looks.'),month,calendar,timeline);
    historyPromise=null;
    history().catch(()=>{box.append(desc('Snapshot history unavailable. Showing local presets.'));return [];}).then(rows=>{
      const events=[...rows,...mine().filter(p=>Number.isFinite(p.time))].sort((a,b)=>b.time-a.time);
      if(events.length)month.value=monthKey(new Date(events[0].time));
      function renderMonth(){
        const first=new Date(month.value+'-01T12:00:00');if(!Number.isFinite(first.getTime()))return;
        const inside=events.filter(r=>monthKey(new Date(r.time))===month.value);
        function show(records){
          timeline.replaceChildren();
          if(!records.length)timeline.append(desc('No looks recorded this month.'));
          for(const r of records){
            const card=button('',()=>stage(r.values,r.style),'sixEvent');
            card.append(preview(r.values),day(r.time)+' · '+(r.title||r.source||'Snapshot'));timeline.append(card);
          }
        }
        calendar.replaceChildren();
        for(const d of ['Mo','Tu','We','Th','Fr','Sa','Su'])calendar.append(el('span','sub',d));
        for(let n=0;n<(first.getDay()+6)%7;n++)calendar.append(el('span'));
        for(let i=1;i<=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();i++){
          const dayRows=inside.filter(r=>new Date(r.time).getDate()===i);
          const b=button(String(i),()=>show(dayRows));b.disabled=!dayRows.length;b.title=dayRows.length+' looks';calendar.append(b);
        }
        show(inside);
      }
      month.onchange=renderMonth;renderMonth();
      box.append(button('Show whole month',renderMonth));
    }).catch(()=>timeline.append(desc('Could not load the outfit history.')));
  }
  return {home,wishlist,journal,actions,wish,compare,shortlist};
}
