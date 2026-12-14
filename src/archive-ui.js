const archiveNames={archive:'Discovery Engine',roulette:'Smart Stylist',evolution:'Timeline',vault:'Your collection',battle:'Fit Battles',secrets:'Extras'};
const archiveStyles={
 'Old Money':['e1cda9','332f2a','formal|polo|classic'],
 'UK Streetwear':['282931','a5cdff','street|urban|hood'],
 Y2K:['ff74bc','87eaff','denim|retro|crop'],
 'Football Casual':['edf4ff','235bc8','football|soccer|sport'],
 'Winter Luxury':['ebdece','423748','winter|coat|snow'],
 'All Black':['101010','171717','black'],
 'Vintage Sportswear':['9b2924','f1dbab','vintage|sport|track'],
 Designer:['2c252a','c19a55','formal|designer'],
 Cyberpunk:['172035','41ffd2','future|neon|robot'],
 'Clean Minimalist':['f7f6ee','adacaa','basic|minimal|casual']
};
const wearSlot=k=>/^(outfit|top|bottom|outerwear|footwear|sock|hat|glasses|necklace|earring|bracelet|bag|watch|ring|belt|accessory|headwear)$/.test(k);
const outfitPart=k=>/^(top|bottom|outerwear|footwear|sock)$/.test(k);
const itemTag=r=>r.key+':'+r.id;
function groupRecords(rows,key){
  const out=new Map();
  for(const r of rows){const k=key(r);if(!k)continue;if(!out.has(k))out.set(k,[]);out.get(k).push(r);}
  return out;
}
function evidenceFor(r,now=Date.now()){
  const tags=[];
  if(r.worn)tags.push('Confirmed');
  if(r.live&&!r.missing)tags.push('Standard');
  if(r.archive||r.source==='Archive'||r.missing&&r.live)tags.push('Archived');
  if(r.limitedSource)tags.push('Limited');
  if(r.unavailableSource&&r.checked&&now-Date.parse(r.checked)<=30*86400000&&Date.parse(r.checked)<=now&&!(r.live>=r.checked)&&!r.equipped)tags.push('Unavailable');
  return tags.length?tags:['Unknown'];
}
function archiveFamily(r){
  if(!r.title)return '';
  const name=r.title.toLowerCase().replace(/\b(red|gold|green|pink|yellow|orange|purple|white|black|navy|grey|gray|brown|silver|blue|teal|beige|variant|v\d+)\b/g,'').replace(/[^a-z0-9]/g,'');
  return name?r.key+' / '+(r.brand||'')+' / '+name:'';
}
function wardrobeMix(base,picks,locked,palette){
  let draft={...base};
  const full=picks.some(r=>r.key==='outfit'&&!locked.has('outfit'))&&![...locked].some(k=>outfitPart(k.split('_tone')[0]));
  for(const {key,id} of picks){
    if(locked.has(key)||!wearSlot(key))continue;
    if(key==='outfit'){if(full)draft=outfitChanges(draft,id);continue;}
    if(outfitPart(key)){
      if(full||locked.has('outfit')&&Number(base.outfit)>=0)continue;
      if(Number(draft.outfit)>=0)draft.outfit=-1;
    }
    draft[key]=id;
  }
  if(palette)for(const k of Object.keys(draft)){
    const root=k.split('_tone')[0];
    if((outfitPart(root)&&draft.outfit>=0)||!wearSlot(root)||root===k||locked.has(root)||locked.has(k)||!/_tone\d*$/.test(k))continue;
    draft[k]=parseInt(palette[/2$/.test(k)||['bottom','footwear','glasses'].includes(root)?1:0],16);
  }
  return draft;
}
function mountArchive(ctx,ui){
  const {el,button,read,write,styleKey,allowed,locked,words,tell,route,inspect,replace,choose,thumb,Locker}=ctx;
  const {input,field,select,desc,head,preview,group,stage,valueMap,allRows,annotated,historic,request,serial}=ui;
  const local=k=>read('arc'+styleKey+k,{});
  const put=(k,v)=>write('arc'+styleKey+k,v);
  const go=(text,k)=>button(text,()=>route('#'+k));
  const pick=arr=>arr[Math.floor(Math.random()*arr.length)];
  const array=k=>{const a=local(k);return Array.isArray(a)?a:[];};
  const record=(name,values)=>{const v={name,values,time:Date.now()};put('versions',[v,...array('versions')].slice(0,120));return v;};
  const excluded=new Set(array('quarantine'));
  let anchor,active=0,teardown;
  const api={...ui,...ctx,local,put,go,pick,array,record,focus:r=>{anchor=r;route('#roulette');}};
  async function catalogue(){
    const data=await allRows(),refs=new Map(historic.map(r=>['outfit:'+r.id,r])),m=new Map();
    for(const r of data){
      if(!wearSlot(r.key))continue;
      const tag=itemTag(r),a=annotated[tag]||{},ref=refs.get(tag);
      m.set(tag,{...r,title:r.title||ref?.title||'',brand:a.brand||r.collection||ref?.collection||'',colour:a.colour||r.colour||r.color||'',source:r.source||(ref?'JoshCheek / bitmoji.json':r.live?'Public':r.archive?'Archive':'Reference')});
    }
    for(const [tag,r] of refs)if(!m.has(tag))m.set(tag,{key:'outfit',id:r.id,brand:r.collection,title:r.title,source:'JoshCheek / bitmoji.json',referenceStyle:'5'});
    return [...m.values()].map(r=>({...r,tags:evidenceFor(r)}));
  }
  function archive(box,rows,token){
    const brands=groupRecords(rows,r=>r.brand),families=groupRecords(rows,archiveFamily);
    const summary=desc('Checking catalogue updates…');
    box.append(summary,group(button('Update settings',()=>location.assign('/scanner')),button('Saved results',()=>location.assign('/results'))));
    request('/collection').then(d=>{
      const last=d.runs?.[0];
      summary.textContent=(d.paused?'Updates paused':'Daily public checks · weekly archive rotation')+(last?' · '+day(last.time)+' · '+last.added+' new · '+last.duplicates+' duplicates skipped':' · No completed run yet');
    }).catch(()=>summary.textContent='Update history unavailable.');
    const query=input('search','','Search archive');query.placeholder='Brand, category, name, colour or ID';
    const brand=select({'':'All collections',...Object.fromEntries([...brands.keys()].sort().map(k=>[k,k]))},'Collection');
    const mode=select({all:'All items',quarantine:'Quarantine',returned:'Returned',retired:'Retired candidates',drop:'Recent catalogue changes',missing:'Missing from my history',variants:'Possible variants',queue:'Verification queue',...Object.fromEntries(['Confirmed','Standard','Archived','Limited','Unavailable','Unknown'].map(k=>[k,k]))},'Evidence');
    const key=select({'':'All categories',...Object.fromEntries([...new Set(rows.map(r=>r.key))].map(k=>[k,words(k)]))},'Category');
    const stats=desc(''),grid=el('div','findGrid'),more=button('Show more',()=>draw(true)),visual=el('div');
    let found=[],cursor=0,job=0;
    const daysAgo=d=>d&&Date.now()-Date.parse(d)<30*86400000;
    function tile(r){
      const card=el('article','findCard');
      if(allowed.has(r.key))card.append(thumb(r.key,r.id));
      card.append(el('strong','',(r.title||words(r.key))+' #'+r.id),desc([r.brand,r.colour,r.source].filter(Boolean).join(' · ')));
      for(const t of r.tags)card.append(el('span','proof '+t,t));
      card.append(desc([r.first&&'First '+r.first,r.firstLive&&'First public '+r.firstLive,r.last&&'Last '+r.last,r.missing&&'Missing '+r.missing,r.returned&&'Returned '+r.returned,r.sourceURL,r.limitedSource,r.unavailableSource].filter(Boolean).join(' · ')));
      if(r.sourceURL||r.limitedSource||r.unavailableSource){
        card.append(desc('Citation supplied with dataset. Check the original source.'));
      }
      const tag=itemTag(r),hidden=excluded.has(tag);
      card.append(desc(r.worn?'Worn before':r.missing?'Absent from latest list':r.live?'Listed · untested':'Reference only'));
      if(allowed.has(r.key)){
        card.append(button('Inspect',()=>inspect(r.key,r.id)));
        if(!hidden)card.append(button('Build around',()=>{anchor=r;route('#roulette');}));
      }
      card.append(button(hidden?'Restore':'Quarantine',()=>{
        if(hidden)excluded.delete(tag);else excluded.add(tag);
        put('quarantine',[...excluded]);draw();tell(hidden?'Restored to Discovery':'Hidden from Discovery and Stylist on this device');
      }));
      return card;
    }
    function draw(append=false){
      if(!append){
        cursor=0;job++;grid.replaceChildren();visual.replaceChildren();
        const q=query.value.toLowerCase().trim().replace(/^#/,'');
        found=rows.filter(r=>{
          if(excluded.has(itemTag(r))!==(mode.value==='quarantine'))return false;
          if(brand.value&&brand.value!==r.brand||key.value&&key.value!==r.key)return false;
          if(q&&![r.key,r.id,r.title,r.brand,r.colour].join(' ').toLowerCase().includes(q))return false;
          switch(mode.value){
            case 'all':case 'quarantine':return true;
            case 'returned':return !!r.returned&&!r.missing;
            case 'retired':return r.missing&&(r.live||r.archive);
            case 'missing':return !r.worn;
            case 'queue':return !r.worn&&(!r.live||r.missing);
            case 'variants':return families.get(archiveFamily(r))?.length>1;
            case 'drop':return [r.firstLive,r.missing,r.returned].some(daysAgo);
            default:return r.tags.includes(mode.value);
          }
        });
        if(mode.value==='variants')found.sort((a,b)=>archiveFamily(a).localeCompare(archiveFamily(b)));
        stats.textContent=found.length+' matches · '+found.filter(r=>r.worn).length+' worn';
      }
      const frag=document.createDocumentFragment();
      for(const r of found.slice(cursor,cursor+18))frag.append(tile(r));
      grid.append(frag);cursor+=18;more.hidden=cursor>=found.length;
    }
    const duplicates=button('Group identical previews',async()=>{
      const run=++job,items=found.filter(r=>allowed.has(r.key)).slice(0,24),groups=new Map();
      const status=desc('Comparing the first 24 matching previews…');visual.replaceChildren(status);
      let checked=0;
      for(const r of items){
        if(active!==token||run!==job)return;
        try{
          const url=ctx.lookWith({...ctx.typed(),[r.key]:r.id});url.searchParams.set('scale',1);
          const bytes=await readSample(url.href,AbortSignal.timeout(6500));
          if(!bytes.some((n,i)=>i%4===3&&n))continue;
          const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
          const hash=r.key+digest.join('.');
          if(!groups.has(hash))groups.set(hash,[]);
          groups.get(hash).push(r);checked++;
        }catch{}
      }
      if(active!==token||run!==job)return;
      const matches=[...groups.values()].filter(list=>list.length>1);
      status.textContent=checked?matches.length+' groups in '+checked+' readable previews. Identical thumbnails may also mean the renderer omitted an item.':'No readable images. Try possible variants by name.';
      for(const list of matches){
        const family=el('details');family.append(el('summary','',list.length+' identical '+words(list[0].key)+' previews'),group(...list.map(r=>button(itemTag(r),()=>inspect(r.key,r.id)))));
        visual.append(family);
      }
    });
    query.oninput=brand.onchange=mode.onchange=key.onchange=()=>draw();
    const guide=el('details');guide.append(el('summary','','How evidence works'),desc('Confirmed uses wear history. Standard uses the last public listing. Retired candidates are missing from a later check. Limited and Unavailable require cited evidence. Drop changes cover 30 days. Quarantine only affects Discovery and Smart Stylist on this device.'));box.append(guide,query,group(brand,key,mode),group(go('Visual search','match'),go('Read IDs','signals'),go('Compare dates','history'),button('Import catalogue',()=>location.assign('/scanner')),duplicates),visual,stats,grid,more);draw();
  }
  function roulette(box,rows){
    const preset=select({any:'Any style',...Object.fromEntries(Object.keys(archiveStyles).map(k=>[k,k]))},'Style');
    const brand=select({'':'All collections',...Object.fromEntries([...new Set(rows.map(r=>r.brand).filter(Boolean))].sort().map(k=>[k,k]))},'Collection');
    const colour=input('search','','Filter by colour');colour.placeholder='Colour name or hex';
    const auto=input('checkbox','','Coordinate tones');auto.checked=true;
    const layers=select({full:'Complete outfits',parts:'Separate layers'},'Outfit mode');
    const status=desc(''),deck=el('div'),frozen=new Set(),scores=local('likes');
    const valid=rows.filter(r=>!excluded.has(itemTag(r))&&allowed.has(r.key)&&(!r.referenceStyle||styleKey.endsWith('-'+r.referenceStyle))&&!r.missing&&!r.tags.includes('Unavailable')&&(!r.styles?.length||r.styles.includes(styleKey)||r.live||r.worn));
    if(!valid.some(r=>r.key==='outfit'))layers.value='parts';
    let pin=anchor;anchor=null;
    const votes=local('votes'),stars=new Set(read('favourites',[])),gallery=el('div','findGrid');
    if(pin&&excluded.has(itemTag(pin)))pin=null;
    if(pin&&(locked.has(pin.key)||pin.key==='outfit'&&[...locked].some(outfitPart)||outfitPart(pin.key)&&locked.has('outfit'))){tell('Unlock the corresponding Studio layer to anchor that piece.');pin=null;}
    let draft=valueMap(),pools;
    if(pin){layers.value=outfitPart(pin.key)?'parts':pin.key==='outfit'?'full':layers.value;layers.disabled=outfitPart(pin.key)||pin.key==='outfit';draft=wardrobeMix(draft,[pin],locked);frozen.add(pin.key);}
    function update(){
      gallery.replaceChildren();
      const style=archiveStyles[preset.value],q=colour.value.trim().toLowerCase();
      const items=valid.filter(r=>(!brand.value||r.brand===brand.value)&&(!q||(r.colour+' '+r.title).toLowerCase().includes(q))&&(layers.value==='full'?!outfitPart(r.key):r.key!=='outfit'));
      pools=groupRecords(items,r=>r.key);
      if(pin&&frozen.has(pin.key)&&!pools.has(pin.key))pools.set(pin.key,[pin]);
      for(const [key,options] of pools)if(style){
        const test=new RegExp(style[2],'i');
        const matches=options.filter(r=>test.test(r.title+' '+r.brand+' '+r.colour));
        if(matches.length)pools.set(key,matches);
      }
      status.textContent=items.length+' candidates · Style uses matching names where available and coordinates editable tones.';
      paint();
    }
    function mix(list){
      draft=wardrobeMix(draft,list,new Set([...locked,...frozen]),auto.checked?(archiveStyles[preset.value]||['232634','bdc8e0']):null);
      paint();
    }
    function paint(){
      deck.replaceChildren();
      for(const [k,options] of pools){
        const id=draft[k],i=options.findIndex(r=>r.id===id),held=locked.has(k)||frozen.has(k);
        const row=el('div','arcReel'),step=d=>{if(!held)mix([options[i<0?0:(i+d+options.length)%options.length]]);};
        const tile=button('',()=>{if(!skip&&id>=0)inspect(k,id);});
        if(id>=0)tile.append(thumb(k,id));
        tile.append(words(k)+' '+(id>=0?'#'+id:'—'));
        let start,timer,skip=false;
        tile.onpointerdown=e=>{skip=false;start=e.clientX;timer=setTimeout(()=>{skip=true;if(id>=0&&tile.isConnected)inspect(k,id);start=null;},550);};
        tile.onpointermove=e=>{if(start!=null&&Math.abs(e.clientX-start)>10)clearTimeout(timer);};
        tile.onpointerup=e=>{clearTimeout(timer);if(start!=null&&Math.abs(e.clientX-start)>35){skip=true;step(e.clientX<start?1:-1);}start=null;};
        tile.onpointercancel=()=>{clearTimeout(timer);start=null;};
        const hold=button(locked.has(k)?'Studio lock':held?'Unlock':'Lock',()=>{if(held)frozen.delete(k);else frozen.add(k);paint();});
        hold.disabled=locked.has(k);
        row.append(button('‹',()=>step(-1)),tile,button('›',()=>step(1)),hold);deck.append(row);
      }
      canvas.src=ctx.lookWith(draft).href;
    }
    const canvas=el('img','arcHero');canvas.alt='Outfit preview';
    const accent=input('color','#516da3','Main colour');
    const harmony=select({style:'Style palette',pair:'Complementary',tonal:'Tonal'},'Colour harmony');
    function palettePair(){
      if(harmony.value==='style')return archiveStyles[preset.value]||['232634','bdc8e0'];
      const hex=accent.value.slice(1),rgb=parseInt(hex,16);
      const opposite=harmony.value==='pair'?0xffffff-rgb:(rgb&0xfefefe)>>1;
      return [hex,opposite.toString(16).padStart(6,'0')];
    }
    function generate(){
      gallery.replaceChildren();
      const seen=new Set(),held=new Set([...locked,...frozen]);
      const weights=[...pools].filter(([k])=>!held.has(k)).map(([k,a])=>{
        const eligible=a.filter(r=>!(votes[itemTag(r)]<0));
        return eligible.map(r=>{
          const t=itemTag(r);
          return [r,1+(r.worn?2:0)+(stars.has(t)?6:0)+Math.min(8,scores[t]||0)+(votes[t]>0?12:0)+(pin?.brand&&pin.brand===r.brand?6:0)];
        });
      }).filter(a=>a.length);
      const weighted=a=>{
        let x=Math.random()*a.reduce((n,p)=>n+p[1],0);
        return (a.find(p=>(x-=p[1])<=0)||a[0])[0];
      };
      for(let i=0;i<36&&seen.size<6;i++){
        const parts=weights.map(weighted);
        const v=wardrobeMix(draft,parts,held,auto.checked?palettePair():null);
        const id=serial(v);if(seen.has(id))continue;
        seen.add(id);
        const card=el('article','findCard'),use=button('Try '+seen.size,()=>{draft=v;paint();stage(v,styleKey);});
        use.prepend(preview(v));
        const rate=n=>{
          for(const r of parts)if(v[r.key]===r.id)votes[itemTag(r)]=n;
          put('votes',votes);tell(n>0?'Similar pieces favoured':'Skipped in future suggestions');
          card.dataset.vote=String(n);if(n<0)card.remove();
        };
        card.append(use,group(button('Like',()=>rate(1)),button('Skip',()=>rate(-1))));gallery.append(card);
      }
      status.textContent=seen.size+' combinations · Based on favourites, votes, catalogue details and editable colours. Preview before saving.';
    }
    preset.onchange=brand.onchange=layers.onchange=colour.oninput=update;
    harmony.onchange=accent.onchange=auto.onchange=generate;
    const advanced=el('details');advanced.append(el('summary','','Adjust individual layers'),canvas,deck,group(button('Try adjustments',()=>stage(draft,styleKey)),button('Save version',()=>{record(preset.value+' mix',draft);tell('Saved in Timeline.');})));
    if(pin)box.append(head('Built around '+words(pin.key)+' #'+pin.id));
    box.append(group(preset,layers),group(brand,colour),group(field('Coordinate colours',auto),harmony,accent),
      group(button('Style six looks',generate,'primary'),go('Find a piece','archive'),button('Clear votes',()=>{for(const k of Object.keys(votes))delete votes[k];put('votes',{});generate();})),status,gallery,advanced);
    update();generate();
  }
  return {render(name,box){
    const token=++active;
    const pending=desc('Opening…');box.append(pending);
    const run=async()=>{
      const rows=['archive','roulette','vault','secrets'].includes(name)?await catalogue():[];
      if(token!==active)return;
      pending.remove();
      if(name==='archive')archive(box,rows,token);
      else if(name==='roulette')roulette(box,rows);
      else teardown=await collectorPage(name,box,api,rows,()=>token===active);
    };
    run().catch(e=>{if(token===active)box.append(desc(e.message),button('Retry',()=>route('#'+name)));});
    return ()=>{active++;teardown?.();teardown=null;};
  },focus(r){anchor=r;route('#roulette');}};
}
