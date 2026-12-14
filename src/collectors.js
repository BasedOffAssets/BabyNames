function lookStats(records){
  const colors={},pieces={},fits={};
  let longest=0,last='',run=0,champ='';
  for(const {values} of records){
    const parts=[];
    for(const [key,n] of Object.entries(values)){
      if(n<0)continue;
      if(wearSlot(key)){
        const tag=key+':'+n;
        if(key==='outfit'||outfitPart(key))parts.push(tag);
        else pieces[tag]=(pieces[tag]||0)+1;
      }
      if(/_tone\d*$/.test(key)&&n<=0xffffff){
        const hex=colourHex(n);colors[hex]=(colors[hex]||0)+1;
      }
    }
    const fit=parts.sort().join(' · ');
    if(!fit){last='';run=0;continue;}
    fits[fit]=(fits[fit]||0)+1;
    run=last===fit?run+1:1;last=fit;
    if(run>longest){champ=fit;longest=run;}
  }
  const rank=obj=>Object.entries(obj).sort((a,b)=>b[1]-a[1]);
  return {colors:rank(colors),pieces:rank(pieces),longest,champ,count:Object.keys(fits).length};
}
function battleVote(scores,a,b){
  const next={...scores};
  const left=scores[a]||{points:1000,wins:0,played:0},right=scores[b]||{points:1000,wins:0,played:0};
  const delta=Math.max(1,Math.round(32/(1+10**((left.points-right.points)/400))));
  next[a]={points:left.points+delta,wins:left.wins+1,played:left.played+1};
  next[b]={points:right.points-delta,wins:right.wins,played:right.played+1};
  return next;
}
async function collectorPage(name,box,api,rows,live){
  const {el,button,read,put,local,group,head,desc,select,input,field,preview,stage,serial,looksList,request,allowed,styleKey,array,record,day,route,tell,go,pick,Locker,locked,valueMap,download,inspect,lookWith}=api;
  const versions=array('versions'),cards=read('plusCards',[]).filter(p=>p.style===styleKey&&p.values);
  const saved=[...looksList().slice(2),...versions],looks=[...looksList().slice(0,2),...saved];
  const unique=[...new Map(looks.map(p=>[serial(p.values),p])).values()];
  const grid=()=>el('div','findGrid');
  const menu=(list,title)=>select(Object.fromEntries(list.map((p,i)=>[i,p.name])),title);
  const tile=(p,title=p.name)=>{
    const node=button('',()=>stage(p.values,styleKey),'findCard');
    node.append(preview(p.values),el('strong','',title));return node;
  };
  const metric=(label,value)=>{const n=el('div','arcMetric');n.append(el('strong','',String(value)),label);return n;};
  function stats(target,records){
    const s=lookStats(records);
    const chips=group();
    for(const [hex,n] of s.colors.slice(0,6)){
      const dot=el('span','paintMatch'),i=el('i');i.style.background=hex;dot.append(i,hex+' × '+n);chips.append(dot);
    }
    const signature=[...JSON.stringify(s.colors)].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261).toString(16).toUpperCase().padStart(8,'0');
    target.append(head('Colour DNA'+(s.colors.length?' · '+signature:'')),chips,desc(s.pieces.slice(0,5).map(([k,n])=>k+' × '+n).join(' · ')||'No accessories recorded yet.'));
    return s;
  }
  if(name==='battle'){
    if(unique.length<2){box.append(desc('Save two different looks or change your draft to start.'),go('Build a fit','roulette'));return;}
    let scores=local('scores'),likes=local('likes'),previous='';
    const duel=el('div','arcDuel'),ranking=el('div'),round=desc('');
    const id=p=>serial(p.values);
    const shuffled=()=>unique.map(p=>({p,order:(scores[id(p)]?.played||0)+Math.random()*1.7})).sort((a,b)=>a.order-b.order).map(s=>s.p);
    function play(){
      const list=shuffled(),a=list[0];
      const pair=p=>[id(a),id(p)].sort().join('-');
      const b=list.slice(1).find(p=>pair(p)!==previous)||list[1];
      previous=pair(b);
      duel.replaceChildren();ranking.replaceChildren();
      const rounds=Object.values(scores).reduce((sum,row)=>sum+row.wins,0);
      round.textContent='Round '+(rounds+1)+' · Tap the better look';
      for(const [p,q] of [[a,b],[b,a]]){
        const card=tile(p);card.onclick=()=>{
          scores=battleVote(scores,id(p),id(q));put('scores',scores);
          for(const [k,v] of Object.entries(p.values))if(wearSlot(k)&&v>=0)likes[k+':'+v]=(likes[k+':'+v]||0)+1;
          put('likes',likes);play();
        };duel.append(card);
      }
      const ranked=unique.filter(p=>scores[id(p)]).sort((a,b)=>scores[id(b)].points-scores[id(a)].points);
      if(ranked.length){
        ranking.append(head('Champion · '+ranked[0].name),button('Try champion',()=>stage(ranked[0].values,styleKey)),head('Top 10'));
        ranked.slice(0,10).forEach((p,i)=>{const s=scores[id(p)];ranking.append(desc((i+1)+' · '+p.name+' · '+s.points+' pts · '+s.wins+' wins / '+s.played));});
        const wins=ranked.flatMap(p=>Array(Math.min(100,scores[id(p)].wins)).fill(p));
        stats(ranking,wins);
      }
    }
    box.append(desc('Your votes stay on this device and influence Smart Stylist suggestions.'),round,duel,group(button('Skip',play),go('Try recommendations','roulette'),button('Reset votes',()=>{
      if(confirm('Clear all local votes and recommendations for this style?')){scores={};likes={};put('scores',scores);put('likes',likes);play();}
    })),ranking);play();return;
  }
  if(name==='evolution'){
    const versionsBox=el('div'),title=input('text','','Version name');title.placeholder='Name this version';title.maxLength=50;
    function list(){
      versionsBox.replaceChildren();
      for(const v of array('versions'))versionsBox.append(group(button(v.name,()=>stage(v.values,styleKey)),desc(day(v.time)),button('Remove',()=>{
        if(confirm('Remove this version?')){put('versions',array('versions').filter(r=>r.time!==v.time));route('#evolution');}
      })));
    }
    box.append(group(title,button('Save draft version',()=>{if(!title.value.trim())return tell('Name this version first.');record(title.value.trim(),valueMap());route('#evolution');},'primary'),go('Compare','compare')),versionsBox);list();
    let report=[],events=[];
    try{const log=await request('/backups');events=log.events||[];report=log.entries.filter(p=>p.style===styleKey);}catch{box.append(desc('Backups unavailable. Using local observations.'));}
    if(!live())return;
    const dates=read('plusDays'+styleKey,[]).map(p=>({time:Date.parse(p.date),values:p.values}));
    const history=[...report,...dates,...read('presets',[]).filter(p=>p.style===styleKey&&p.values&&Number.isFinite(p.time)).map(p=>({...p,source:p.title})),...versions.map(v=>({...v,source:v.name})),{time:Date.now(),values:api.current,source:'Current avatar'}].filter(p=>Number.isFinite(p.time)).sort((a,b)=>a.time-b.time);
    const periods=new Set();
    for(const p of history){p.month=new Date(p.time).toISOString().slice(0,7);periods.add(p.month);periods.add(p.month.slice(0,4));}
    const filter=select({all:'Full history',...Object.fromEntries([...periods].sort().reverse().map(k=>[k,k.length===4?'Fit Wrapped '+k:k]))},'Recap period');filter.value='all';
    const recap=el('div');let timer;
    function show(){
      clearInterval(timer);timer=null;recap.replaceChildren();
      const items=history.filter(p=>filter.value==='all'||p.month.startsWith(filter.value));
      const activity=el('details');activity.append(el('summary','','Activity in this period'));
      for(const e of events.filter(e=>Number.isFinite(e.time)).filter(e=>filter.value==='all'||new Date(e.time).toISOString().startsWith(filter.value)).slice(0,40))activity.append(desc(day(e.time)+' · '+e.action));
      recap.append(activity);
      recap.append(head(items.length+' recorded appearances'));
      const s=stats(recap,items);
      recap.append(desc(s.count+' distinct outfits · Longest observed run '+s.longest+' consecutive snapshots · '+s.champ),desc('Counts use recorded snapshots, including daily records where enabled. Gaps in wear history are unknown.'));
      const slides=items.map(p=>({...p,name:day(p.time)+' · '+(p.source||'Daily look')}));
      const feed=grid(),more=button('Earlier looks',append);let cursor=slides.length;
      function append(){
        for(const p of slides.slice(Math.max(0,cursor-8),cursor).reverse())feed.append(tile(p));
        cursor=Math.max(0,cursor-8);more.hidden=!cursor;
      }
      append();recap.append(feed,more);
      const left=menu(slides,'Before'),right=menu(slides,'After'),comparison=grid();
      right.value=String(slides.length-1);
      const compare=()=>comparison.replaceChildren(tile(slides[+left.value]),tile(slides[+right.value]));
      left.onchange=right.onchange=compare;
      const pair=el('details');pair.append(el('summary','','Compare two dates'),group(left,right),comparison);
      pair.ontoggle=()=>{if(pair.open)compare();};recap.append(pair);
      const frame=el('div','arcFilm');let step=0;
      const draw=()=>{
        const p=slides[step++%slides.length];frame.replaceChildren(tile(p));
        Locker.motion.play(frame,[{opacity:.25,scale:'.96'},{opacity:1,scale:'1'}],500);
      };
      const play=button('Play',()=>{
        if(timer){clearInterval(timer);timer=null;play.textContent='Play';return;}
        if(!Locker.motion.full())return tell('Enable Smooth motion for autoplay.');
        timer=setInterval(()=>{if(document.hidden||!Locker.motion.full()){clearInterval(timer);timer=null;play.textContent='Play';return;}draw();},2000);play.textContent='Pause';
      });
      recap.append(frame,group(play,button('Next look',draw),button('Create recap video',()=>{
        const frames=slides.length<=12?slides:Array.from({length:12},(_,i)=>slides[Math.round(i*(slides.length-1)/11)]);
        lockerFilm(frames.map(p=>lookWith(p.values).href),'EVOLUTION',filter.value,download,tell);
      })));draw();
    }
    box.append(group(go('Daily capture','past'),go('Journal','journal'),go('Activity','activity'),go('Backups','backups')),head('Monthly recap & Fit Wrapped'),filter,recap);filter.onchange=show;show();return ()=>clearInterval(timer);
  }
  const collections=groupRecords(rows,r=>r.brand);
  if(name==='vault'){
    const config=local('vault'),board=el('div','arcVault');
    const fit=menu(looks,'Featured fit'),fav=menu(cards,'Featured card');
    const rare=rows.filter(r=>r.tags.includes('Archived')&&allowed.has(r.key)&&!outfitPart(r.key)&&r.key!=='outfit');
    const accessory=select(Object.fromEntries(rare.map(r=>[itemTag(r),r.title||itemTag(r)])),'Archive piece');
    const bg=input('color',config.bg||'#322453','Vault background');
    for(const [list,node,k] of [[looks,fit,'fit'],[cards,fav,'card']]){
      const i=list.findIndex(p=>serial(p.values)===config[k]);if(i>=0)node.value=String(i);
    }
    if(rare.some(r=>itemTag(r)===config.item))accessory.value=config.item;
    function show(){
      const f=looks[+fit.value],c=cards[+fav.value],r=rare.find(r=>itemTag(r)===accessory.value);
      board.style.setProperty('--scene',bg.value);
      board.replaceChildren(tile(f,'Featured · '+f.name));
      if(c){
        const card=tile(c,c.finish+' · '+c.name);
        card.onclick=()=>{api.write('openCard',c);route('#cards');};board.append(card);
      }
      if(r){const b=button('',()=>inspect(r.key,r.id),'findCard');b.append(api.thumb(r.key,r.id),r.title||itemTag(r));board.append(b);}
      put('vault',{...local('vault'),bg:bg.value,fit:serial(f.values),card:c&&serial(c.values),item:accessory.value});
    }
    const owned=rows.filter(r=>r.worn).length;
    const complete=[...collections.values()].filter(list=>list.every(r=>r.worn)).length;
    const metrics=el('div','arcMetrics');
    const counts={'Discoveries':rows.filter(r=>r.added||r.first).length,'Archived':rows.filter(r=>r.tags.includes('Archived')).length,'Worn':owned,'Saved fits':document.querySelectorAll('#looks .wear').length,'Complete groups':complete,'Cards':cards.length,'Coverage':(100*owned/Math.max(1,rows.length)).toFixed(1)+'%'};
    for(const [k,n] of Object.entries(counts))metrics.append(metric(k,n));
    const awards=group();
    for(const [label,n,target] of [['Collector',owned,25],['Archivist',counts.Discoveries,100],['Stylist',counts['Saved fits'],5],['Curator',cards.length,3],['Completionist',complete,1]]){
      awards.append(el('span',n>=target?'arcWon':'proof',(n>=target?'★ ':'')+label+' · '+n+'/'+target));
    }
    const goal=input('number',config.goal||100,'Personal wear target');goal.min=1;goal.max=100000;
    const progress=el('progress');progress.setAttribute('aria-label','Personal wear target');progress.value=0;
    goal.oninput=()=>{progress.max=Math.max(1,+goal.value);progress.value=owned;put('vault',{...local('vault'),goal:progress.max});};
    box.append(board,group(field('Featured outfit',fit),...(cards.length?[field('Favourite card',fav)]:[]),...(rare.length?[field('Archive piece',accessory)]:[]),field('Backdrop',bg)),metrics,desc('Coverage is recorded wear across indexed clothing and accessories. Complete groups have every listed piece worn.'),head('Trophy cabinet'),awards,field('Personal wear target',goal),progress,group(go('Binder','binder'),go('Fit battles','battle'),go('Extras','secrets')));
    for(const n of [fit,fav,accessory,bg])n.oninput=show;show();goal.oninput();return;
  }
  const history=await request('/collection?editions').catch(()=>({editions:[]}));
  if(!live())return;
  const years=groupRecords(rows.filter(r=>r.archive),r=>r.archive.slice(0,4));
  for(const e of history.editions||[]){
    const y=e.date.slice(0,4),list=years.get(y)||[];
    for(const [k,ids] of Object.entries(e.groups))if(allowed.has(k)&&wearSlot(k))for(const id of ids)list.push({key:k,id});
    years.set(y,list);
  }
  const year=select(Object.fromEntries([...years.keys()].map(k=>[k,k])),'Catalogue year');
  const out=grid(),options=rows.filter(r=>allowed.has(r.key)&&!r.missing&&!r.tags.includes('Unavailable')&&(!r.referenceStyle||styleKey.endsWith('-'+r.referenceStyle)));
  const favorites=new Set(read('favourites',[]));
  const candidates=[...looks].sort((a,b)=>Number(favorites.has('outfit:'+b.values.outfit))-Number(favorites.has('outfit:'+a.values.outfit)));
  const origin=menu(candidates,'First look'),partner=menu(candidates,'Second look');if(candidates.length>1)partner.value='1';
  const pair=()=>[candidates[+origin.value],candidates[+partner.value]];
  function draw(list){out.replaceChildren(...list.map(p=>tile(p)));Locker.motion.play(out,[{opacity:0,scale:'.9'},{opacity:1,scale:'1'}],650);}
  const season=['Winter','Spring','Summer','Autumn'][Math.floor((new Date().getMonth()+1)%12/3)];
  box.append(group(year,button('Time Capsule',()=>{
    const matches=(years.get(year.value)||[]).filter(r=>allowed.has(r.key)&&!locked.has(r.key));
    if(!matches.length)return tell('No dated snapshots available yet.');
    const picks=[...groupRecords(matches,r=>r.key).values()].map(pick);
    draw([{name:year.value+' · recorded pieces over your draft',values:wardrobeMix(valueMap(),picks,locked)}]);
  }),button('One Item Challenge',()=>{
    const r=pick(options.filter(r=>!outfitPart(r.key)&&r.key!=='outfit'&&!locked.has(r.key)));
    if(r)api.focus(r);else tell('No unlocked accessory available.');
  }),button('Surprise Vault',()=>{
    const revealed=new Set(array('revealed'));
    const r=pick(options.filter(r=>!r.worn&&!locked.has(r.key)&&!revealed.has(itemTag(r))));
    if(!r)return tell('No unseen items in this index.');
    put('revealed',[...array('revealed'),itemTag(r)]);
    draw([{name:r.title||itemTag(r),values:wardrobeMix(valueMap(),[r],locked)}]);Locker.motion.celebrate();
  })),group(origin,partner,button('Twin mode',()=>{
    const outfit=pick(options.filter(r=>r.key==='outfit'));
    const palette=pick(Object.values(archiveStyles));
    const shared=outfit||pick(options);
    if(!shared)return tell('No matching catalogue items.');
    draw(pair().map(p=>({name:p.name,values:wardrobeMix(p.values,[shared],locked,palette)})));
  }),button(season+' editions',()=>{
    const styles={Winter:'Winter Luxury',Spring:'Clean Minimalist',Summer:'Football Casual',Autumn:'Old Money'};
    const palette=archiveStyles[styles[season]],pool=options.filter(r=>new RegExp(palette[2],'i').test(r.title+' '+r.brand));
    draw(pair().map(p=>({name:season+' · '+p.name,values:wardrobeMix(p.values,[pick(pool.length?pool:options)||{key:''}],locked,palette)})));
  }),button('Export outfit recipe',()=>download('outfit-recipe.html',recipeDocument(valueMap(),serial(valueMap())))),go('Colour DNA & Wrapped','evolution')),out,head('Collection map'));
  const brands=select(Object.fromEntries([...collections.keys()].sort().map(k=>[k,k])),'Brand'),tree=el('div','arcMap');
  brands.onchange=()=>{
    tree.replaceChildren();
    const items=collections.get(brands.value)||[];
    for(const [date,list] of groupRecords(items,r=>r.first||r.archive||'Undated').entries()){
      const branch=el('details');branch.append(el('summary','',date+' · '+list.length+' pieces'));
      for(const r of list)branch.append(button(r.title||itemTag(r),()=>inspect(r.key,r.id)));tree.append(branch);
    }
    if(!items.length)tree.append(desc('No collection metadata yet.'));
  };
  box.append(desc('Select a brand and expand each first observation date to inspect pieces.'),brands,tree);brands.onchange();
}
function recipeDocument(values,id){
  const parts=Object.entries(values).filter(([k,v])=>/^[a-z][a-z0-9_]*$/.test(k)&&Number.isInteger(v)&&v>=0).sort();
  return '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Locker recipe</title><style>body{max-width:720px;margin:8vh auto;padding:28px;background:#111019;color:#f1ebe6;font:16px system-ui}h1{font-size:54px;letter-spacing:-3px}small{letter-spacing:3px;color:#afa2f9}p{padding:12px;border-bottom:1px solid #bebebe44;text-transform:capitalize}b{float:right;font-family:monospace}i{display:inline-block;width:16px;height:16px;border-radius:50%;margin-right:8px}</style><small>LOCKER / '+id+'</small><h1>Outfit recipe</h1>'+parts.map(([k,v])=>'<p><b>#'+v+'</b>'+(/_tone/.test(k)?'<i style="background:'+colourHex(v)+'"></i>':'')+k.replaceAll('_',' ')+'</p>').join('');
}
