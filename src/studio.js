'use strict';
// The editor only stages cosmetic values. Saving is always an explicit action.
function installStudio(ctx){
  const {Locker,form,el,button,read,write,tell,open,dialog,download,copy,allowed,lookWith,words,typed,replace,choose,current,locked,look,img,saved,thumb,panel,sections,route,known,discovered,styleKey,frame,inspect,confirmed}=ctx;
  const $=Locker.$, prefs=Locker.prefs;
  const group=(...nodes)=>{const g=el('div','tools');g.append(...nodes);return g;};
  const head=(text)=>el('h3','subhead',text);
  const desc=text=>el('p','sub',text);
  const entries=o=>Object.entries(o);
  const slug=(key,id)=>key+':'+id;
  const valueMap=()=>Object.fromEntries(entries({...current,...typed()}).filter(([key])=>allowed.has(key)).map(([k,v])=>[k,Number(v)]));
  const colours=()=>entries(valueMap()).filter(([k])=>/_tone\d*$/.test(k));
  const hex=id=>'#'+(id&0xffffff).toString(16).padStart(6,'0');
  const day=time=>new Date(time).toLocaleString(prefs.locale||'en-GB');
  function input(type,value,title){
    const n=el('input');n.type=type;n.value=value;n.setAttribute('aria-label',title);return n;
  }
  function select(options,name){
    const n=el('select');n.setAttribute('aria-label',name);
    for(const [key,title] of entries(options))n.add(new Option(title,key));
    return n;
  }
  function field(title,node){
    const n=el('label','control',title);n.append(node);return n;
  }
  function preview(values){
    const pic=el('img','preview');pic.alt='Avatar preview';pic.loading='lazy';pic.src=lookWith(values).href;
    return pic;
  }
  function stage(values,style){
    if(style && style!==styleKey)return tell('This look uses another avatar style.');
    const filtered=entries(values).filter(([key,id])=>allowed.has(key)&&Number.isSafeInteger(id)&&id>=-1);
    if(!filtered.length)return tell('No compatible properties.');
    replace(Object.fromEntries(filtered.filter(([key,id])=>current[key]!==id)));
    tell(filtered.length===Object.keys(values).length?'Preview ready · Save to apply':'Only supported fields were restored');
  }
  function jsonFile(callback){
    const f=input('file','','Load JSON');f.accept='.json,application/json';
    f.onchange=async()=>{
      try{
        const file=f.files[0];if(!file||file.size>500000)throw Error();
        const data=JSON.parse(await file.text());
        if(!data?.values||typeof data.values!=='object'||Array.isArray(data.values))throw Error();
        callback(data);
      }catch{tell('Choose a valid Locker snapshot.');}
    };f.click();
  }
  async function request(path,options={}){
    const r=await fetch(path,options);
    if(!r.ok)throw Error(r.status===401?'Session expired. Sign in again.':'Could not load this data. Check storage and try again.');
    return r.json();
  }
  const post=body=>request('/backups',{method:'POST',body:new URLSearchParams({...body,_csrf:document.querySelector('meta[name="csrf"]').content})});
  const discovery={discover:'Rarity inspector',history:'Catalogue time machine',tracker:'New item tracker',combos:'Combination finder',timeline:'Avatar timeline',compare:'Before & after',smart:'Smart search'};
  const names={...discovery,colours:'Colour Lab',features:'Feature Explorer',experiments:'Experiments',mutation:'Mutation Lab',home:'Your locker',wishlist:'Wishlist',journal:'Journal',lab:'The Lab',database:'Item database',photo:'Photo studio',backups:'Backups',activity:'Activity'};
  for(const name of Object.keys(names)){const n=el('section','workpage');n.hidden=true;sections[name]=n;panel.append(n);}
  const paper=el('div','poster','LOCKER');paper.setAttribute('aria-hidden','true');look.prepend(paper);
  const scenes={Carbon:'#18191c',Chalk:'#787978',Merlot:'#4d202f',Harbour:'#24354b',Pine:'#20362f',Dusk:'#4c394b'};
  const backdrop=name=>{
    if(Object.hasOwn(scenes,name))look.style.setProperty('--studio',scenes[name]);
    else look.style.removeProperty('--studio');
    write('scene',name);
  };
  if(read('scene',''))backdrop(read('scene',''));
  const cinema=button('Cinema',()=>look.classList.toggle('cinema'),'cinema-toggle');
  look.append(cinema);
  const hero=el('div','introline');
  hero.append(el('span','','01 / Collection'),el('span','',styleKey+' · '+Object.values(known).reduce((sum,a)=>sum+a.length,0).toLocaleString()+' options'));
  $('picker').prepend(hero);
  const annotated=read('annotations',{}),results=read('previews',{});
  let saveTimer,hoverTimer,hover,revision=0,tab='',databasePromise;
  let index=mergeWardrobe([],known,confirmed,current,styleKey);
  const allRows=()=>databasePromise ||= request('/database').then(rows=>{
    index=mergeWardrobe(rows,known,confirmed,current,styleKey);
    mergedPool=null;
    return [...index.values()];
  }).catch(e=>{databasePromise=null;throw e;});
  function bind(tile,key,id){
    tile.dataset.item=slug(key,id);
    const pic=tile.querySelector('img');
    if(!pic||id<0)return;
    const mark=status=>{
      results[styleKey+':'+slug(key,id)]={status,time:Date.now()};
      clearTimeout(saveTimer);
      saveTimer=setTimeout(()=>write('previews',Object.fromEntries(entries(results).sort((a,b)=>b[1].time-a[1].time).slice(0,1500))),500);
    };
    pic.addEventListener('load',()=>{mark('Preview loaded');tile.classList.add('loaded');});
    pic.addEventListener('error',()=>mark('Preview failed'));
    const reset=()=>{clearTimeout(hoverTimer);hover?.remove();hover=null;};
    tile.addEventListener('pointerenter',e=>{
      if(!prefs.hover||e.pointerType!=='mouse')return;
      reset();hoverTimer=setTimeout(()=>{
        if(!tile.isConnected)return;
        hover=preview({...typed(),[key]:id});hover.className='ghost';hover.onload=event=>event.currentTarget.classList.add('ready');$('stage').append(hover);
      },450);
    });
    for(const event of ['pointerleave','click','contextmenu'])tile.addEventListener(event,reset);
  }
  function annotate(box,key,id){
    const tag=slug(key,id),record=annotated[tag]||{};
    const editor=el('details');editor.append(el('summary','','Notes & tags'));
    const colour=input('text',record.colour||'','Colour'),brand=input('text',record.brand||'','Brand');
    colour.maxLength=brand.maxLength=50;
    const note=input('text',record.note||'','Private note'),tags=input('text',record.tags||'','Tags');
    note.maxLength=240;tags.maxLength=100;
    editor.append(field('Brand',brand),field('Colour name or HEX',colour),field('Note',note),field('Tags · separate with commas',tags),button('Save notes',()=>{
      annotated[tag]={note:note.value,tags:tags.value,colour:colour.value,brand:brand.value};write('annotations',annotated);editor.open=false;
    }));
    box.append(editor);
    box.append(button('Inspect listing history',()=>{dialog.close();route('#discover');sections.discover.querySelector('input')?.dispatchEvent(new CustomEvent('lookup',{detail:tag}));}));
    const extra=desc('Loading source details…');box.append(extra);
    allRows().then(rows=>{
      const r=index.get(tag);
      const status=results[styleKey+':'+tag];
      const slots=colours().filter(([k])=>k.startsWith(key+'_')).map(([k])=>words(k));
      extra.textContent=[r?.title,r?.collection,r?.source||'Local catalogue',r?.first&&'First seen '+r.first,r?.last&&'Last seen '+r.last,r?.missing&&'Missing since '+r.missing,r?.added&&'Added '+r.added,r?.referenceStyle&&'Reference style '+r.referenceStyle,r?.styles?.length?'Listed styles '+r.styles.join(', '):null,r?.worn?'Worn':null,status&&status.status+' · '+day(status.time),slots.length?'Colours: '+slots.join(', '):null].filter(Boolean).join(' / ')||'No further source details.';
    }).catch(()=>extra.textContent='Source details unavailable.');
    box.append(button('Similar items',()=>{dialog.close();databaseQuery(key,id);route('#database');}));
  }
  const palettes={Halloween:['#ff721a','#24102f','#76a134'],Strange:['#b9ff22','#d500ee','#35e3ff'],Monochrome:['#202020','#777777','#dddddd'],Chaos:['#ff3569','#05dfdc','#fff120'],Dark:['#141416','#292933','#44444b'],Streetwear:['#24242c','#e45e37','#e5ddcc'],Luxury:['#1c1714','#b38a54','#fff0cf'],Sportswear:['#152e59','#eb493e','#efeff8'],Vintage:['#754332','#d8b275','#988067'],Winter:['#1a2535','#7896b8','#dedee9'],Summer:['#ff9169','#fff0c3','#427975'],Minimalist:['#e5e4db','#888985','#292922'],Historical:[]};
  const garment=/^(hat|top|bottom|footwear|sock|outfit|outerwear|glasses|bag|belt|watch|necklace|earring|ring|bracelet)(_|$)/;
  const face=/^(eye|nose|ear|beard|brow|mouth|jaw|face|lip|cheek|hair|eyelash)/;
  const savedPresets=read('presets',[]);
  const presets=Array.isArray(savedPresets)?savedPresets:[];
  const personal=installWardrobe(ctx,{head,desc,group,preview,stage,request,day,field,input,select,presets,annotated,allRows});
  let aesthetic='Dark';
  const disabledParts=new Set();
  function lab(box){
    const options=select(Object.fromEntries(Object.keys(palettes).map(k=>[k,k])),'Palette');
    options.value=aesthetic;
    const chips=el('div','swatches');
    const toggles=el('div','checklist');
    const choices=[];
    for(const k of [...allowed].filter(k=>garment.test(k)&&!k.includes('_tone'))){
      const inputBox=input('checkbox',k,k);inputBox.checked=!locked.has(k)&&!disabledParts.has(k);inputBox.disabled=locked.has(k);
      inputBox.onchange=()=>inputBox.checked?disabledParts.delete(k):disabledParts.add(k);
      toggles.append(field(words(k)+(locked.has(k)?' · locked':''),inputBox));choices.push(inputBox);
    }
    const repaint=()=>{
      chips.replaceChildren();
      for(const color of palettes[options.value]){
        const swatch=button(color,()=>copy(color));swatch.style.setProperty('--swatch',color);chips.append(swatch);
      }
    };
    options.onchange=()=>{aesthetic=options.value;repaint();};repaint();
    const toneLocked=k=>locked.has(k)||locked.has(k.split('_tone')[0]);
    const generate=async shuffle=>{
      const generation=revision;
      const palette=palettes[options.value],next=valueMap();
      const categories=choices.filter(c=>c.checked&&!locked.has(c.value)).map(c=>c.value);
      let archive=[];
      if(!palette.length){
        try{archive=(await allRows()).filter(r=>r.archive||r.source==='Archive');}
        catch(e){return tell(e.message);}
        if(generation!==revision||JSON.stringify(next)!==JSON.stringify(valueMap()))return;
      }
      const themed={Halloween:[3000008,3000012,1018794],Winter:[1018548,927623,927624,1018066],Sportswear:[1018550],Luxury:[1018545],Streetwear:[1018554],Strange:[927625,1018794,3000008]};
      const layers=['top','bottom','sock','outerwear','footwear'];
      const onePiece=categories.includes('outfit')&&!layers.some(k=>locked.has(k))&&
        (themed[aesthetic]||!layers.some(k=>categories.includes(k)&&known[k]?.length));
      let pickedLayer=false;
      if(shuffle)for(const key of categories){
        if(key==='outfit'&&!onePiece || layers.includes(key)&&(onePiece||locked.has('outfit')))continue;
        const source=palette.length?(key==='outfit'&&themed[aesthetic]||[...new Set([...(known[key]||[]),...(confirmed[key]||[])])]):archive.filter(r=>r.key===key).map(r=>r.id);
        const ids=source.filter(n=>n>=0&&n!==next[key]);
        if(ids.length){
          next[key]=ids[Math.floor(Math.random()*ids.length)];
          if(layers.includes(key))pickedLayer=true;
        }
      }
      if(pickedLayer&&next.outfit>=0)next.outfit=-1;
      if(shuffle&&onePiece&&next.outfit!==valueMap().outfit){
        for(const key of layers){
          if(current[key]===undefined)delete next[key];else next[key]=current[key];
        }
      }
      let i=0;
      if(palette.length)for(const [key] of colours()){
        const part=key.split('_tone')[0];
        if(!garment.test(key)||toneLocked(key)||choices.some(c=>c.value===part&&!c.checked))continue;
        next[key]=aesthetic==='Chaos'?Math.floor(Math.random()*16777216):parseInt(palette[i%palette.length].slice(1),16);i++;
      }
      if(!shuffle&&!i)return tell('No unlocked garment colours on this avatar.');
      if(!palette.length&&!archive.some(r=>categories.includes(r.key)))return tell('No archived matches for these categories.');
      if(JSON.stringify(next)===JSON.stringify(valueMap()))return tell('No change. Select an unlocked category or another palette.');
      stage(next);render('lab');
    };
    box.append(head('Outfit mixer'),desc('Themes mix colour palettes and available pieces. Some use style 5 costume references. Uncheck Outfit to mix separate layers. Lock pieces in Studio.'),options,chips,toggles,group(button('Generate look',()=>generate(true),'primary'),button('Colours only',()=>generate(false))));
    const slots=el('div','tones');
    const match=select(Object.fromEntries(colours().map(([k])=>[k,words(k)])),'Match from');
    const palette=el('div','paintShelf');
    const pins=read('pins',[]), recent=read('recentColours',[]);
    function refreshShelf(){
      palette.replaceChildren();
      for(const [label,values] of [['Pinned',pins],['Recent',recent]]){
        if(!values.length)continue;
        const row=group(el('span','sub',label));
        for(const colour of values){
          const chip=button('',()=>{
            if(!match.value)return;
            choose(match.value,parseInt(colour.slice(1),16));
            const target=match.value;
            render('lab');
            const next=box.querySelector('[aria-label="Match from"]');
            if(next)next.value=target;
          });
          chip.title='Apply '+colour;
          chip.setAttribute('aria-label',chip.title);
          chip.style.backgroundColor=colour;
          row.append(chip);
        }
        palette.append(row);
      }
    }
    refreshShelf();
    for(const [key,id] of colours()){
      const picker=input('color',hex(id),key),code=input('text',id<0?'Default':hex(id),key+' hex or RGB');
      const row=el('div','tone');
      const pin=button('',()=>{
        const index=pins.indexOf(picker.value);
        if(index>=0)pins.splice(index,1);
        else pins.unshift(picker.value);
        pins.splice(16);
        write('pins',pins);refreshShelf();syncPins();
      });
      pin.title='Pin or unpin '+words(key);
      pin.setAttribute('aria-label',pin.title);
      pin.dataset.pin=key;
      function syncPins(){
        for(const item of slots.querySelectorAll('[data-pin]')){
          const active=pins.includes(item.closest('.tone').querySelector('input[type=color]').value);
          item.textContent=active?'★':'☆';
          item.setAttribute('aria-pressed',String(active));
        }
      }
      pin.textContent=pins.includes(picker.value)?'★':'☆';
      picker.onchange=()=>{
        code.value=picker.value;
        const i=recent.indexOf(picker.value);
        if(i>=0)recent.splice(i,1);
        recent.unshift(picker.value);recent.splice(10);write('recentColours',recent);
        refreshShelf();syncPins();choose(key,parseInt(picker.value.slice(1),16));
      };
      code.onchange=()=>{
        const rgb=code.value.split(',').map(x=>x.trim());
        if(rgb.length===3&&rgb.every(x=>/^\d{1,3}$/.test(x)&&Number(x)<=255))picker.value='#'+rgb.map(x=>Number(x).toString(16).padStart(2,'0')).join('');
        else if(/^#?[a-f0-9]{6}$/i.test(code.value))picker.value='#'+code.value.replace('#','');
        else return tell('Use #112233 or 17,34,51');
        picker.onchange();
      };
      const title=el('span','',words(key));title.append(pin);row.append(title,picker,code,button('Reset',()=>{choose(key,current[key]);render('lab');}));slots.append(row);
    }
    box.append(head('Colour studio'),desc('Pin colours with ☆. Select a slot below to apply a pinned or recent colour. Only the current avatar’s colour slots appear.'));
    if(colours().length)box.append(palette,group(match,button('Coordinate clothing',()=>{
      const values=valueMap(),base=values[match.value];
      if(base<0)return tell('Select a colour first.');
      let n=0;
      for(const [key] of colours())if(garment.test(key)&&!toneLocked(key)){
        const gain=[1,.68,1.23][n++%3];
        values[key]=[16,8,0].reduce((v,shift)=>v+(Math.min(255,Math.round(((base>>shift)&255)*gain))<<shift),0);
      }
      if(!n)return tell('No unlocked garment colour slots.');
      stage(values);render('lab');
    })),slots);
    const from=input('color','#151515','Start shade'),to=input('color','#eeeeee','End shade');
    box.append(head('Layer colours'),desc('Spread a colour transition across unlocked garment slots. Each slot receives one solid colour.'),group(from,to,button('Blend across layers',()=>{
      const keys=colours().map(([k])=>k).filter(k=>garment.test(k)&&!toneLocked(k)&&!disabledParts.has(k.split('_tone')[0]));
      if(keys.length<2)return tell('Two unlocked garment colour slots are needed.');
      const values=valueMap(),blend=lockerGradient(from.value,to.value,keys.length);
      keys.forEach((key,i)=>values[key]=blend[i]);stage(values);render('lab');
    })));
    const detail=el('details');detail.append(el('summary','','Face, hair & properties'));
    for(const [key,id] of entries(valueMap()).sort(([a],[b])=>Number(face.test(b))-Number(face.test(a)))){
      const row=el('div','part');row.append(el('code','',key+' · '+id),button('Copy',()=>copy(id)),button('Reset',()=>{choose(key,current[key]??-1);render('lab');}));
      if([...$('category').options].some(o=>o.value===key))row.append(button('Browse',()=>{route('#picker');$('category').value=key;$('category').dispatchEvent(new Event('change'));}));
      detail.append(row);
    }
    box.append(detail,head('Local presets'));
    const save=button('Save preview',()=>{
      const title=prompt('Name this preset')?.trim().slice(0,40);if(!title)return;
      presets.unshift({title,time:Date.now(),style:styleKey,values:valueMap()});write('presets',presets);render('lab');
    });
    box.append(group(save,button('Organise in Journal',()=>route('#journal')),button('Import preview',()=>jsonFile(r=>stage(r.values,r.style))),button('Export preview',()=>download('look.json',JSON.stringify({style:styleKey,values:valueMap()})))));
    for(const preset of presets.filter(p=>p?.style===styleKey&&p.values)){
      box.append(group(button(preset.title,()=>{stage(preset.values,preset.style);render('lab');}),button('Delete',()=>{presets.splice(presets.indexOf(preset),1);write('presets',presets);render('lab');})));
    }
  }

  let targetItem;
  function databaseQuery(key,id){targetItem={key,id};}
  function database(box,rows){
    const q=input('search','','Search items');q.placeholder='Name, ID, category, brand, colour or tag';
    const categories=[...new Set(rows.map(r=>r.key))].sort();
    const filter=select({all:'Any category',...Object.fromEntries(categories.map(key=>[key,words(key)]))},'Category');
    const state=select({all:'Any status',wishlist:'Wishlist',recent:'Dated discoveries',reference:'Special references',rare:'Archive or missing',worn:'Worn',seen:'Preview loaded',failed:'Preview failed',missing:'Missing',archive:'Historical',import:'Community',cross:'Other styles',shared:'Multiple styles'},'Status');
    const brand=select({all:'All brands & collections'},'Brand or collection');
    const shade=select({all:'All colours'},'Colour');
    const labelOf=r=>annotated[slug(r.key,r.id)]||{};
    const brandOf=r=>labelOf(r).brand||r.collection;
    const colourOf=r=>labelOf(r).colour||r.colour||r.color;
    for(const [control,get] of [[brand,brandOf],[shade,colourOf]]){
      for(const value of [...new Set(rows.map(get).filter(x=>typeof x==='string'&&x))].sort())control.add(new Option(value,value));
    }
    const order=select({latest:'Newest first',name:'Name',id:'Item ID'},'Sort items');
    const result=el('div','tiles'),total=desc(''),more=button('Load next 24',()=>draw(true));
    const looks=el('div','sixChoices'),similar=desc('');
    let matches=[],offset=0,target=null;
    function draw(append=false){
      if(!append){
        const text=q.value.trim().toLowerCase();
        const terms=text.replace('#','').split(/\s+/);
        offset=0;result.replaceChildren();
        matches=rows.filter(r=>{
          if(brand.value!=='all'&&brandOf(r)!==brand.value||shade.value!=='all'&&colourOf(r)!==shade.value)return false;
          if(filter.value!=='all'&&r.key!==filter.value)return false;
          const tag=slug(r.key,r.id),status=results[styleKey+':'+tag]?.status;
          if(state.value!=='all'&&!({reference:!!r.referenceStyle,wishlist:personal.wish.has(tag),recent:r.added||r.first,rare:r.missing||r.archive||r.source==='Archive',worn:r.worn,seen:status==='Preview loaded',failed:status==='Preview failed',missing:r.missing,archive:r.archive||r.source==='Archive',import:r.source==='Import',cross:r.styles&&!r.styles.includes(styleKey),shared:r.styles?.length>1})[state.value])return false;
          const haystack=[tag.replace(':',' '),words(r.key),r.title,r.collection,colourOf(r),searchText(tag)].join(' ').toLowerCase();
          return !text||terms.every(term=>haystack.includes(term));
        });
        matches.sort((a,b)=>order.value==='id'?a.id-b.id:order.value==='name'?(a.title||a.key).localeCompare(b.title||b.key):String(b.added||b.first||'').localeCompare(String(a.added||a.first||'')));
        const ref=target!==null&&matches.find(r=>r.id===target);
        if(ref){
          const score=r=>Number(r===ref)*100+Number(!!r.collection&&r.collection===ref.collection)*10+
            Number(!!r.source&&r.source===ref.source)+Number(r.styles?.some(s=>ref.styles?.includes(s))||false);
          matches.sort((a,b)=>score(b)-score(a));
        }
        total.textContent=matches.length.toLocaleString()+(matches.length===1?' item':' items')+' · style listings do not guarantee compatibility';
        if(!matches.length)result.append(el('p','empty','No items match these filters.'));
      }
      for(const r of matches.slice(offset,offset+24)){
        const tile=button('',()=>inspect(r.key,r.id),'tile');
        tile.append(thumb(r.key,r.id),(r.title||words(r.key))+' #'+r.id,desc(r.worn?'Worn':r.missing?'Missing':r.archive?'Historical':r.source||'Catalogue'));
        bind(tile,r.key,r.id);result.append(tile);
      }
      offset+=24;more.hidden=offset>=matches.length;
    }
    if(targetItem){filter.value=targetItem.key;target=targetItem.id;targetItem=null;similar.textContent='Grouped by category, source and collection. Compare loaded pictures for visual matches.';}
    for(const n of [filter,q,state,brand,shade,order])n.oninput=()=>{target=null;similar.textContent='';draw();};
    const compare=button('Compare visible thumbnails',async()=>{
      const pics=[...result.querySelectorAll('img')].filter(p=>p.complete&&p.naturalWidth).slice(0,24);
      if(pics.length<2)return tell('Wait for two previews to load.');
      const samples=[];
      compare.disabled=true;
      for(const pic of pics){
        try{
          const bitmap=await createImageBitmap(await (await fetch(pic.src,{credentials:'omit',cache:'force-cache'})).blob());
          const canvas=el('canvas');canvas.width=canvas.height=16;
          const c=canvas.getContext('2d');c.drawImage(bitmap,0,0,16,16);bitmap.close();
          const bytes=c.getImageData(0,0,16,16).data;
          samples.push({bytes,name:pic.closest('button').dataset.item});
        }catch{break;}
      }
      compare.disabled=false;
      if(samples.length<2)return similar.textContent='Pixel comparison requires permission from the image provider.';
      const pairs=[];
      samples.forEach((a,i)=>samples.slice(i+1).forEach(b=>{
        let distance=0;
        for(let j=0;j<a.bytes.length;j++)distance+=Math.abs(a.bytes[j]-b.bytes[j]);
        pairs.push({distance,text:a.name+' / '+b.name});
      }));
      similar.textContent='Closest preview pairs · '+pairs.sort((a,b)=>a.distance-b.distance).slice(0,3).map(p=>p.text+(p.distance===0?' (identical sample)':'')).join(' · ');
    });
    looks.append(filter,state,brand,shade,order);
    const shortcut=(text,value)=>button(text,()=>{state.value=value;state.oninput();});
    box.append(q,looks,group(shortcut('Archive & missing','rare'),shortcut('Special items','reference'),shortcut('New arrivals','recent'),shortcut('Wishlist','wishlist'),button('Compare selected',personal.shortlist)),
      desc('Missing means absent from a later listing. Dates and brands appear where recorded. Add personal colour and brand labels in Notes & tags.'),
      total,similar,result,more,compare);draw();
  }
  function backups(box,data){
    box.append(group(button('Visual timeline',()=>route('#timeline')),button('Before & after',()=>route('#compare'))));
    const rows=data.entries;
    const run=async body=>{try{await post(body);render('backups');}catch(e){tell(e.message);}};
    box.append(desc('Automatic snapshots before saves from the studio and Discord. Keep up to 60 recent and 60 pinned looks. Restore always opens a preview.'));
    box.append(group(button('Back up now',()=>run({action:'create'}),'primary'),button('Import',()=>jsonFile(r=>stage(r.values,r.style))),button('Export all',()=>download('locker-snapshots.json',JSON.stringify(rows)))));
    if(!rows.length)return box.append(el('p','empty','No backups yet. Back up the current look to start.'));
    const opts=Object.fromEntries(rows.map((r,i)=>[r.id,(i+1)+' · '+day(r.time)]));
    const left=select(opts,'First snapshot'),right=select({current:'Current preview',...opts},'Second snapshot');
    const diff=el('div','difference');
    const show=()=>{
      const a=rows.find(r=>r.id===left.value),b=rows.find(r=>r.id===right.value)||{style:styleKey,values:valueMap()};
      diff.replaceChildren();
      if(a.style===styleKey&&b.style===styleKey){
        const pair=el('div','pair');for(const entry of [a,b]){const side=el('div');side.append(preview(entry.values));pair.append(side);}diff.append(pair);
      }
      const keys=[...new Set([...Object.keys(a.values),...Object.keys(b.values)])].filter(k=>a.values[k]!==b.values[k]);
      diff.append(desc(keys.length+' changed fields'));
      for(const key of keys)diff.append(el('p','summaryline',key+' · '+(a.values[key]??'–')+' → '+(b.values[key]??'–')));
    };
    left.onchange=right.onchange=show;
    box.append(head('Compare'),group(left,right),diff);show();
    for(const [i,r] of rows.entries()){
      const row=el('article','snapshot');
      if(r.style===styleKey)row.append(preview(r.values));
      const side=el('div');side.append(el('strong','',opts[r.id]),desc(r.source+' · '+r.style),group(button('Restore preview',()=>stage(r.values,r.style)),button(r.pinned?'Unpin':'Pin',()=>run({action:'pin',id:r.id,on:r.pinned?'0':'1'})),button('JSON',()=>download('look-'+(i+1)+'.json',JSON.stringify(r)))));
      row.append(side);box.append(row);
    }
  }
  function activity(box,data,scan){
    const size=Object.values(data.storage).reduce((n,v)=>n+v,0);
    box.append(desc('Tracked data · '+(size/1024).toFixed(1)+' KB · Server up '+Math.floor(data.uptime/60)+' min'));
    const events=data.events.concat(scan.runs.map(r=>({time:r.time,action:r.source+' · '+r.added+' found in '+r.ms+' ms'})));
    const analytics={};
    for(const r of scan.runs)analytics[r.source]=(analytics[r.source]||0)+r.added;
    const latest=Math.max(...data.checkpoints,0);
    box.append(desc(latest?'Latest daily recovery point · '+day(latest)+' · '+data.checkpoints.length+' of 7 local slots':'Daily recovery point pending'));
    box.append(head('Discoveries by source'));
    for(const [source,n] of entries(analytics))box.append(el('p','summaryline',source+' / '+n));
    box.append(head('Recent activity'));
    for(const r of events.sort((a,b)=>b.time-a.time).slice(0,120))box.append(el('p','summaryline',day(r.time)+' · '+r.action));
    if(!events.length)box.append(desc('Activity begins with the next sign-in, scan or save.'));
    box.append(button('Export wardrobe data',async()=>{
      try{
        const collection=await request('/collection?export');
        download('locker-data.json',JSON.stringify({backups:data.entries,collection,notes:annotated,presets}));
      }catch(e){tell(e.message);}
    }));
  }
  function photo(box){
    const canvas=el('canvas','artboard'),c=canvas.getContext('2d');
    const format=select({square:'Profile · 1080 × 1080',story:'Story · 1080 × 1920',banner:'Banner · 1500 × 500',card:'Outfit card',pair:'Before & after',custom:'Custom size'},'Layout');
    const width=input('number',1080,'Width'),height=input('number',1080,'Height');
    const dimensions=group(field('Width',width),field('Height',height));
    const background=input('color','#24252a','Background'),transparent=input('checkbox','','Transparent');
    const gradient=input('checkbox','','Gradient'),endColour=input('color','#825df5','Gradient end');
    const lighting=select({Studio:'Studio',Flat:'Flat',Rim:'Rim light'},'Lighting');
    const zoom=input('range',100,'Scale'),x=input('range',50,'Horizontal'),y=input('range',50,'Vertical'),blur=input('range',0,'Background blur');
    zoom.min=30;zoom.max=250;zoom.value=100;blur.max=40;
    let avatar,original,wall,active=true;
    const upload=input('file','','Upload background');upload.accept='image/png,image/jpeg,image/webp';
    const fallback=input('file','','Local avatar image');fallback.accept=upload.accept;
    const status=desc('Loading preview…');
    async function local(f){
      const file=f.files[0];if(!file||file.size>12000000)throw Error();
      return createImageBitmap(file);
    }
    upload.onchange=async()=>{try{wall=await local(upload);paint();}catch{tell('Choose an image up to 12 MB.');}};
    fallback.onchange=async()=>{try{avatar=await local(fallback);status.textContent='Using your local image.';paint();}catch{tell('Could not open image.');}};
    function paint(){
      const sizes={square:[1080,1080],story:[1080,1920],banner:[1500,500],card:[1080,1350],pair:[1600,1000]};
      dimensions.hidden=format.value!=='custom';
      const clamp=v=>Math.max(128,Math.min(3072,Math.floor(Number(v)||1080)));
      const [w,h]=sizes[format.value]||[clamp(width.value),clamp(height.value)];
      canvas.width=w;canvas.height=h;
      if(!transparent.checked){
        const blend=c.createLinearGradient(0,0,w,h);
        blend.addColorStop(0,background.value);blend.addColorStop(1,endColour.value);
        c.fillStyle=gradient.checked?blend:background.value;c.fillRect(0,0,w,h);
        if(wall){
          const scale=Math.max(w/wall.width,h/wall.height);
          c.save();c.filter='blur('+blur.value+'px)';c.drawImage(wall,(w-wall.width*scale)/2,(h-wall.height*scale)/2,wall.width*scale,wall.height*scale);c.restore();
        }
        if(lighting.value!=='Flat'){
          const g=c.createRadialGradient(w*.5,h*.35,0,w*.5,h*.35,Math.max(w,h)*.72);
          g.addColorStop(0,lighting.value==='Rim'?'#bbd6ff99':'#ffffff40');g.addColorStop(1,'#00000066');c.fillStyle=g;c.fillRect(0,0,w,h);
        }
      }
      const pair=format.value==='pair',card=format.value==='card';
      function draw(pic,offset){
        if(!pic)return;
        const W=pair?w/2:w,H=card?h*.78:h;
        const k=Math.min(W/pic.width,H/pic.height)*Number(zoom.value)/100;
        c.save();c.beginPath();c.rect(offset,0,W,H);c.clip();
        c.drawImage(pic,offset+W*x.value/100-pic.width*k/2,H*y.value/100-pic.height*k/2,pic.width*k,pic.height*k);c.restore();
      }
      if(pair)draw(original,0);draw(avatar,pair?w/2:0);
      if(card||pair){
        c.fillStyle='#0c0c0e';c.fillRect(0,h*(card?.78:.92),w,h*.22);
        c.fillStyle='white';c.font='bold 36px sans-serif';
        if(pair){c.fillText('ORIGINAL',40,h-26);c.fillText('PREVIEW',w/2+40,h-26);}
        else{
          c.fillText('LOCKER  /  FIT',40,h-235);
          c.font='23px monospace';
          entries(valueMap()).filter(([k,id])=>garment.test(k)&&!k.includes('tone')&&id>=0).slice(0,12).forEach(([k,id],i)=>c.fillText(words(k)+' #'+id,40+i%2*510,h-185+Math.floor(i/2)*32,490));
        }
      }
      save.disabled=!avatar||(pair&&!original);
    }
    const save=button('Export PNG',()=>canvas.toBlob(blob=>blob?download('locker-'+format.value+'.png',blob):tell('Export unavailable.')),'primary');
    for(const n of [format,width,height,lighting,background,gradient,endColour,transparent,zoom,x,y,blur])n.oninput=paint;
    const source=el('a','filter','Open source image');source.href=img.src;source.target='_blank';source.rel='noreferrer';
    box.append(canvas,status,group(format,lighting),dimensions,group(field('Background',background),field('Gradient',gradient),field('End colour',endColour),field('Transparent',transparent)),field('Scale',zoom),field('Horizontal',x),field('Vertical',y),field('Local background',upload),field('Background blur',blur),field('Use local avatar image',fallback),group(save,source));
    paint();
    const image=async url=>{const r=await fetch(url,{credentials:'omit',cache:'force-cache'});if(!r.ok)throw Error();return createImageBitmap(await r.blob());};
    const url=img.src;
    image(url).then(async pic=>{
      if(!active){pic.close();return;}
      if(!avatar)avatar=pic;status.textContent='Local editing · PNG export';
      paint();
      try{original=url===saved?pic:await image(saved);paint();}catch{status.textContent='Original unavailable for comparison.';}
    }).catch(()=>{if(!avatar)status.textContent='The renderer did not provide an editable image. Open the source and load a saved image locally.';});
    return ()=>{active=false;avatar?.close();wall?.close();if(original!==avatar)original?.close();};
  }
  let mutation,appearance,cleanup;
  function render(name){
    const seq=++revision;tab=name;cleanup?.();cleanup=null;
    for(const [key] of entries(names))if(key!==name)sections[key].replaceChildren();
    if(!Object.hasOwn(names,name))return;
    const box=sections[name];box.replaceChildren(el('p','tag','Locker / 09'),el('h2','',names[name]));
    if(['home','journal','wishlist'].includes(name))return personal[name](box);
    if(Object.hasOwn(discovery,name)){
      mutation ||= installMutation(ctx);
      cleanup=renderDiscovery(name,box,ctx,{group,head,desc,input,select,preview,stage,day,request,allRows,mutation});
      return;
    }
    if(['mutation','colours','features','experiments'].includes(name)){
      mutation ||= installMutation(ctx);
      const links=el('div','tools appearanceNav');
      for(const [id,title] of Object.entries({mutation:'Mutate',colours:'Colours',features:'Features',experiments:'Tests'})){
        const b=button(title,()=>route('#'+id));
        b.setAttribute('aria-pressed',String(id===name));links.append(b);
      }
      box.append(links);
      if(name==='mutation')cleanup=mutation.render(box);
      else {appearance ||= installAppearance(ctx,mutation);cleanup=appearance.render(name,box);}
      return;
    }
    if(name==='lab')return lab(box);
    if(name==='photo'){cleanup=photo(box);return;}
    const wait=desc('Loading…');box.append(wait);
    const task=name==='database'?allRows():name==='activity'?Promise.all([request('/backups'),request('/collection')]):request('/backups');
    task.then(data=>{
      if(seq!==revision)return;
      wait.remove();
      if(name==='database')database(box,data);
      if(name==='activity')activity(box,...data);
      if(name==='backups')backups(box,data);
    }).catch(e=>{if(seq===revision)box.append(desc(e.message),button('Retry',()=>render(name)));});
  }
  const scene=select({Theme:'Theme',...Object.fromEntries(Object.keys(scenes).map(k=>[k,k]))},'Studio environment');
  scene.value=read('scene','Theme');scene.onchange=()=>backdrop(scene.value);
  scene.className='scene';document.querySelector('.look-head').append(scene);
  const check=desc('');check.className='compat';
  document.querySelector('.look-head').append(check);
  img.addEventListener('load',()=>check.textContent='Preview available');
  img.addEventListener('error',()=>check.textContent='Preview failed');
  function searchText(tag){
    const entry=annotated[tag];
    const r=index.get(tag);
    return [r?.title,r?.collection,r?.colour,entry?.note,entry?.tags,entry?.colour,entry?.brand].join(' ').toLowerCase();
  }
  let mergedPool;
  const itemPool=pool=>{
    if(!index.size)return pool;
    return mergedPool ||= [...new Set([...pool,...[...index.keys()].filter(t=>allowed.has(t.split(':')[0]))])];
  };
  return {personal,itemPool,loadIndex:()=>allRows().catch(()=>{}),render,bind,annotate,searchText,edited(){check.textContent='';mutation?.edited();appearance?.edited();}};
}
