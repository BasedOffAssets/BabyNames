function catalogueViews(rows,editions){
  const views=new Map(),counts=new Map(),coverage=new Map();
  function get(date,source){
    const key=date+' · '+source;
    if(!views.has(key))views.set(key,{date,source,key,items:new Set(),groups:new Set(),partial:true});
    return views.get(key);
  }
  for(const {date,source,groups} of editions){
    const view=get(date,source);
    view.partial=false;
    for(const [k,ids] of Object.entries(groups)){
      view.groups.add(k);coverage.set(k,(coverage.get(k)||0)+1);
      for(const id of ids){
        const tag=k+':'+id;
        view.items.add(tag);counts.set(tag,(counts.get(tag)||0)+1);
      }
    }
  }
  for(const r of rows){
    const tag=r.key+':'+r.id;
    for(const [date,source] of [[r.archive,'Archive'],[r.live,'Public'],[r.firstLive,'Public']]){
      if(!date)continue;
      const v=get(date,source);
      if(v.partial){v.items.add(tag);v.groups.add(r.key);}
    }
    r.frequency=counts.get(tag)||0;r.coverage=coverage.get(r.key)||0;
    r.uncommon=r.coverage>=5&&r.frequency>0&&r.frequency/r.coverage<=.2;
    r.label=r.missing?'Missing':r.live?'Listed':r.archive?'Archived':'Unverified';
  }
  return [...views.values()].sort((a,b)=>b.key.localeCompare(a.key));
}
function editionChange(view,other,tag){
  if(!other||view.partial||other.partial)return '';
  const key=tag.split(':')[0];
  if(!view.groups.has(key)||!other.groups.has(key))return '';
  return view.items.has(tag)?other.items.has(tag)?'Both':'Only selected':other.items.has(tag)?'Only comparison':'';
}
function smartDraft(text,engine){
  const terms=text.toLowerCase().match(/[a-z]+|#[a-f0-9]{6}/g)||[];
  const theme=Object.keys(mutationLooks).find(k=>terms.includes(k.toLowerCase()));
  const changes=theme?engine.preset(theme):{};
  const colours={green:'36b64d',blue:'2865ef',pink:'ff67b3',red:'e02520',white:'ffffff',black:'000000',purple:'8834dc',yellow:'ffda16',orange:'ff8214',brown:'774928',grey:'808080',gray:'808080',gold:'e9b22a',blonde:'efce82'};
  const parts={skin:'skin',face:'skin',hair:'hair',eyes:'pupil',brows:'brow',eyebrows:'brow',beard:'beard',lips:'lipstick',highlights:'hair_treatment'};
  for(const [i,word] of terms.entries()){
    const colour=word.startsWith('#')?word.slice(1):colours[word];
    if(Object.hasOwn(colours,word)||word.startsWith('#')){
      const part=parts[terms[i+1]]||parts[terms[i-1]]||'skin';
      const key=part+'_tone';
      changes[key]=engine.nearest(key,colour);
    }
    if(terms[i+1]==='eyes'){
      if(['huge','big','large','tiny','small'].includes(word))changes.eye_size=['small','tiny'].includes(word)?0:2;
      if(['wide','close'].includes(word))changes.eye_spacing=word==='wide'?2:0;
    }
    if(word==='creepy'||word==='spooky'){
      changes.eye_size=2;changes.eye_spacing=0;
      for(const k of ['eye_details','face_lines'])changes[k]=engine.choices[k]?.find(n=>n>=0);
    }
    if(word==='no'&&['beard','glasses','hair'].includes(terms[i+1]))changes[terms[i+1]]=-1;
  }
  return engine.valid(changes);
}
function renderDiscovery(name,box,ctx,ui){
  const {el,button,typed,current,styleKey,route,inspect,words,allowed,locked,choose}=ctx;
  const {group,head,desc,input,select,preview,stage,day,request,allRows,mutation}=ui;
  const {engine,change}=mutation;
  const nav=group();nav.classList.add('appearanceNav');
  for(const [key,title] of Object.entries({discover:'Rarity',history:'Time machine',tracker:'New & back',combos:'Combinations',timeline:'Timeline',compare:'Compare',smart:'Smart search'})){
    const b=button(title,()=>route('#'+key));b.setAttribute('aria-pressed',String(name===key));nav.append(b);
  }
  box.append(nav);
  let active=true;
  const area=el('div'),search=input('search','','Search by name, category or ID');
  if(['discover','history','tracker'].includes(name)){
    search.placeholder='Search names, categories or IDs';
    search.addEventListener('lookup',e=>{search.value=e.detail;search.oninput?.();});
    box.append(search);
  }
  box.append(area);
  const grid=()=>el('div','findGrid');
  const tile=(values,title,caption)=>{
    const card=el('article','findCard'),pic=preview(values);
    pic.alt='Preview of '+title;pic.onerror=()=>{pic.alt='Preview unavailable';};
    card.append(pic,el('strong','',title),desc(caption));return card;
  };
  function generate(){
    const smart=name==='smart',out=grid();
    const scope=select({all:'Face, eyes & hair',Face:'Facial features',Hair:'Hair & beard',Eyes:'Eyes',Accessories:'Accessories'},'Combination focus');
    const prompt=input('search','','Describe a look');
    prompt.placeholder='Try a creepy green alien with purple hair';
    const run=()=>{
      out.replaceChildren();
      const base={...current,...typed()},seen=new Set();
      for(let i=0;i<(smart?1:48)&&seen.size<6;i++){
        const draft=smart?smartDraft(prompt.value,engine):engine.randomise(base,scope.value==='all'?['Hair','Face','Eyes']:[scope.value],55);
        const keys=Object.keys(draft).filter(k=>Number(base[k])!==draft[k]).sort();
        const summary=keys.map(k=>words(k)+' '+(engine.isTone(k)&&draft[k]>=0?colourHex(draft[k]):draft[k])).join(' · ');
        if(!keys.length||seen.has(summary))continue;
        seen.add(summary);
        const title=smart?'Search result':'Mix '+seen.size;
        const card=tile({...typed(),...draft},title,summary);
        card.append(button('Try in preview',()=>change(title,draft)));out.append(card);
      }
      if(!seen.size)out.append(desc('No new matches. Check locked features or try another '+(smart?'description.':'group.')));
    };
    if(smart){
      prompt.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();run();}};
      area.append(desc('Describe colours, eyes and a theme. Local keyword matching uses the nearest catalogue shades. Themes include '+Object.keys(mutationLooks).join(', ')+'.'),group(prompt,button('Preview',run,'primary')),
        group(...['Creepy green alien','Robot with red eyes','Ghost with blue hair','Purple skin and tiny eyes'].map(t=>button(t,()=>{prompt.value=t;run();}))));
    }else{
      scope.onchange=run;
      area.append(desc('Mix unlocked features from your style. Lock your favourites in the editor and shuffle the rest.'),group(scope,button('Shuffle',run,'primary')));run();
    }
    area.append(out);
  }
  function looks(entries){
    const rows=entries.filter(r=>r.style===styleKey).sort((a,b)=>b.time-a.time);
    if(name==='timeline'){
      area.append(desc('Newest first · '+rows.length+' backups matching this avatar style. Restoring replaces the draft only.'),button('Manage backups',()=>route('#backups')));
      const out=grid();
      for(const r of rows){
        const card=tile(r.values,day(r.time),r.source+(r.pinned?' · Pinned':''));
        card.append(button('Restore preview',()=>stage(r.values,r.style)));out.append(card);
      }
      if(!rows.length)area.append(desc('No matching backups yet. Create one in Backups to start your timeline.'));
      area.append(out);return;
    }
    const options={saved:'Saved avatar',draft:'Current draft'};
    rows.forEach((r,i)=>options['row'+i]=day(r.time)+' · '+r.source);
    const left=select(options,'Before'),right=select(options,'After');
    right.value='draft';
    if(rows.length&&!Object.keys(typed()).length)left.value='row0';
    const frame=el('div','reveal'),range=input('range','50','Before and after split'),summary=desc('');
    range.min='0';range.max='100';
    const move=()=>frame.style.setProperty('--split',range.value+'%');
    range.oninput=move;move();
    const slide=e=>{
      const rect=frame.getBoundingClientRect();
      range.value=String(Math.round(100*(e.clientX-rect.left)/rect.width));move();
    };
    frame.onpointerdown=e=>{frame.setPointerCapture(e.pointerId);slide(e);};
    frame.onpointermove=e=>{if(frame.hasPointerCapture(e.pointerId))slide(e);};
    const pick=v=>v==='draft'?{...current,...typed()}:v==='saved'?current:rows[Number(v.slice(3))].values;
    const draw=()=>{
      const a=pick(left.value),b=pick(right.value);
      const before=preview(a),after=preview(b);before.draggable=after.draggable=false;
      before.alt='Before';after.alt='After';
      frame.replaceChildren(after,before,el('i'));
      const diff=[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>String(a[k])!==String(b[k]));
      summary.textContent=diff.length?diff.length+' changed · '+diff.map(words).join(', '):'Identical settings. Select another backup or edit your draft.';
    };
    left.onchange=right.onchange=draw;
    const reveal=button('Play reveal',()=>{
      if(!ctx.Locker.motion.full()){range.value=range.value>50?'0':'100';move();return;}
      const divider=frame.querySelector('i'),image=frame.querySelector('img:nth-child(2)');
      if(!divider||!image)return;
      range.value='100';move();
      ctx.Locker.motion.play(image,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],1200);
      ctx.Locker.motion.play(divider,[{left:'0%'},{left:'100%'}],1200);
    });
    area.append(group(left,right,reveal),frame,range,summary);draw();
  }
  function catalogue(data,report){
    const rows=data.filter(r=>!r.key.includes('_tone')).map(r=>({...r,tag:r.key+':'+r.id}));
    const views=catalogueViews(rows,report.editions||[]);
    const history=name==='history',tracker=name==='tracker';
    const choices=Object.fromEntries(views.map(v=>[v.key,v.key+(v.partial?' · partial':'')]));
    const left=select(choices,'Selected snapshot'),right=select({'':'No comparison',...choices},'Comparison snapshot');
    const mode=select(history?{all:'Selected snapshot',diff:'Differences',left:'Only selected',right:'Only comparison'}:tracker?{all:'All sightings',new:'First seen',back:'Returned'}:{all:'All evidence',Listed:'Listed',Archived:'Archived only',Missing:'Missing',Uncommon:'Uncommon',Unverified:'Unverified'},'Filter');
    const period=select({7:'Past week',30:'Past month',90:'Past 90 days',all:'All dates'},'Tracker period');period.value='30';
    const category=select({'':'Every category',...Object.fromEntries([...new Set(rows.map(r=>r.key))].sort().map(k=>[k,words(k)]))},'Category');
    if(history){
      area.append(desc('Up to 12 dates per source. Partial dates contain surviving observations only. Differences compare categories recorded on both dates.'));
      if(!views.length){area.append(desc('No public or archived observations yet. Check again after a catalogue update.'));return;}
      area.append(group(left,right));
    }else if(tracker)area.append(desc('Last public check · '+(report.checked||'pending')+'. First sightings are not release dates. Returns require a recorded absence followed by a listing.'),group(period));
    else area.append(desc('Uncommon means seen in at most 20% of five or more retained snapshots covering this category. Missing listings do not confirm discontinuation. Wearability and ownership rates are unknown.'));
    const summary=desc(''),out=grid(),prev=button('Back',()=>{page--;draw();}),next=button('Next',()=>{page++;draw();});
    let page=0;
    area.append(group(category,mode),summary,out,group(prev,next));
    function draw(){
      const a=views.find(v=>v.key===left.value),b=views.find(v=>v.key===right.value);
      const q=search.value.toLowerCase().trim().replace(/^#/,'');
      const since=period.value==='all'?'':new Date(Date.now()-(Number(period.value)-1)*86400000).toISOString().slice(0,10);
      const matches=[];
      out.replaceChildren();
      if(history&&mode.value!=='all'&&(!b||a.partial||b.partial||a===b)){
        summary.textContent='Choose two different complete snapshots to compare.';prev.disabled=next.disabled=true;return;
      }
      for(const r of rows){
        if(category.value&&category.value!==r.key)continue;
        if(q&&!(q.includes(':')?r.tag===q:[r.tag,r.title,r.collection,r.brand,words(r.key)].join(' ').toLowerCase().includes(q)))continue;
        let badge=r.label,date='';
        if(history){
          const status=editionChange(a,b,r.tag);
          if(mode.value==='all'?!a.items.has(r.tag):mode.value==='diff'?!status.startsWith('Only'):status!==(mode.value==='left'?'Only selected':'Only comparison'))continue;
          badge=status||a.date;
        }else if(tracker){
          const back=mode.value!=='new'&&r.returned;
          date=back|| (mode.value!=='back'&&r.first);
          if(!date||date<since)continue;
          badge=(back?'Returned ':'First seen ')+date;
        }else if(mode.value==='Uncommon'?!r.uncommon:mode.value!=='all'&&r.label!==mode.value)continue;
        matches.push({r,badge,date});
      }
      if(tracker)matches.sort((a,b)=>b.date.localeCompare(a.date));
      summary.textContent=matches.length?(page*12+1)+'–'+Math.min(page*12+12,matches.length)+' of '+matches.length:'No matches for these filters.';
      prev.disabled=!page;next.disabled=(page+1)*12>=matches.length;
      for(const {r,badge} of matches.slice(page*12,page*12+12)){
        const detail=[badge,r.uncommon&&'Uncommon',r.collection,r.archive&&'Archive '+r.archive,r.live&&'Listed '+r.live,r.missing&&'Missing since '+r.missing,r.coverage&&r.frequency+' / '+r.coverage+' snapshots'].filter(Boolean).join(' · ');
        const card=tile({...typed(),[r.key]:r.id},(r.title||words(r.key))+' #'+r.id,detail);
        if(r.uncommon){card.classList.add('fxRare');card.prepend(el('span','fxBadge','✦ Uncommon'));}
        card.append(button('Details',()=>inspect(r.key,r.id)));
        if(allowed.has(r.key)&&!locked.has(r.key))card.append(button('Try',()=>choose(r.key,r.id)));
        out.append(card);
      }
    }
    if(history)out.classList.add('fxHistory');
    search.oninput=category.onchange=mode.onchange=left.onchange=right.onchange=period.onchange=e=>{
      page=0;draw();
      if(history&&[left,right].includes(e?.target))ctx.Locker.motion?.play(out,[{opacity:.2,translate:'22px 0'},{opacity:1,translate:'0 0'}],420);
    };
    draw();
  }
  async function start(){
    if(['smart','combos'].includes(name))return generate();
    area.replaceChildren(desc('Loading…'));
    try{
      if(['timeline','compare'].includes(name)){
        const report=await request('/backups');
        if(active){area.replaceChildren();looks(report.entries);}
      }else{
        const data=await Promise.all([allRows(),request('/collection?editions')]);
        if(active){area.replaceChildren();catalogue(...data);}
      }
    }catch(e){if(active)area.replaceChildren(desc(e.message),button('Retry',start));}
  }
  start();return ()=>{active=false;};
}
