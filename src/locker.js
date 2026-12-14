// Shared presentation and browser-local preferences. No credentials in local storage.
const Locker = (() => {
  const $ = id => document.getElementById(id);
  const el = (tag, cls='', text='') => {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = text;
    return node;
  };
  function button(text, click, cls='') {
    const b=el('button',cls,text);
    b.type='button';
    b.onclick=click;
    return b;
  }
  const toast=el('div','notice');
  toast.setAttribute('role','status');
  toast.hidden=true;
  document.body.append(toast);
  let timer,motion;
  function tell(text){
    toast.textContent=text;
    toast.hidden=false;
    clearTimeout(timer);
    motion?.notify(false);
    timer=setTimeout(()=>{if(motion)motion.notify(true);else toast.hidden=true;},3800);
  }
  function read(key,alt){
    try{return JSON.parse(localStorage.getItem('locker2.'+key))??alt;}catch{return alt;}
  }
  function write(key,value){
    try{localStorage.setItem('locker2.'+key,JSON.stringify(value));}catch{tell('Local storage unavailable. Changes last for this page only.');}
  }
  const palettes={
    Obsidian:['#0b0b0d','#1b1b1e','#f9f9fa'],
    Frost:['#f3f4f7','#e2e5eb','#17223c'],
    Midnight:['#090e19','#152036','#99baff'],
    Crimson:['#140c10','#28181f','#ff8291'],
    Carbon:['#151515','#292929','#ffab65'],
    Forest:['#0b1511','#192820','#f1e6b8'],
    Amethyst:['#120f1b','#221d33','#c9acff'],
    Custom:['#0b0b0d','#202024','#baf6e1']
  };
  const prefs=read('options',{});
  const root=document.documentElement;
  function apply(){
    const name=Object.hasOwn(palettes,prefs.theme)?prefs.theme:'Obsidian';
    const [ink,panel,accent]=palettes[name];
    root.dataset.theme=name;
    const a=name==='Custom' && /^#[a-f0-9]{6}$/i.test(prefs.accent)?prefs.accent:accent;
    const [r,g,b]=a.slice(1).match(/../g).map(x=>parseInt(x,16));
    for(const [key,value] of Object.entries({ink,panel,accent:a,contrast:r*.299+g*.587+b*.114>140?'#09090b':'white',paper:name==='Frost'?'#17181b':'#f4f4f6',muted:name==='Frost'?'#525566':'#b2b3ba',line:name==='Frost'?'#c4c6cf':'#ffffff24'}))root.style.setProperty('--'+key,value);
    root.classList.toggle('compact',!!prefs.compact);
    winterTheme(prefs);
    motion?.sync();
    root.style.setProperty('--studio',prefs.customBg && /^#[a-f0-9]{6}$/i.test(prefs.bg)?prefs.bg:panel);
  }
  apply();
  const dialog=el('dialog','sheet');
  document.body.append(dialog);
  function open(title){
    dialog.replaceChildren();
    const top=el('div','heading');
    top.append(el('h2','',title),button('Close',()=>dialog.close()));
    dialog.append(top);
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    return dialog;
  }
  dialog.addEventListener('close',()=>{if(!dialog.open)dialog.replaceChildren();});
  function download(name,content){
    const link=el('a');
    link.href=URL.createObjectURL(content instanceof Blob?content:new Blob([content],{type:'text/plain'}));
    link.download=name;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  async function copy(value){
    try{await navigator.clipboard.writeText(String(value));tell('Copied');}
    catch{prompt('Copy this value',value);}
  }
  function settings(){
    const box=open('Settings');
    const swatches=el('div','themes');
    function refresh(){
      apply();write('options',prefs);
      for(const b of swatches.children)b.setAttribute('aria-pressed',String(b.textContent===root.dataset.theme));
    }
    for(const [name,colors] of Object.entries(palettes)){
      const b=button(name,()=>{prefs.theme=name;refresh();});
      b.style.setProperty('--sample',colors[2]);
      swatches.append(b);
    }
    const rowLights=el('label','setting','Christmas lights'),lights=el('select');
    for(const [value,title] of [['classic','Classic multicolour'],['warm','Warm white'],['off','Off']])lights.add(new Option(title,value));
    lights.value=prefs.festive||'off';
    lights.onchange=()=>{prefs.festive=lights.value;refresh();};
    rowLights.append(lights);
    const twinkle=el('input'),twinkleRow=el('label','setting','Gentle twinkle');
    twinkle.type='checkbox';twinkle.checked=prefs.twinkle!==false;
    twinkle.onchange=()=>{prefs.twinkle=twinkle.checked;refresh();};twinkleRow.append(twinkle);
    const effects=el('details'),editing=el('details'),regionPanel=el('details');
    effects.append(el('summary','','Colours & effects'),rowLights,twinkleRow);
    editing.append(el('summary','','Editing & alerts'));
    regionPanel.append(el('summary','','Language & region'));
    box.append(el('h3','','Appearance'),swatches);
    const level=el('select');level.name='motion';
    for(const [key,title] of Object.entries({minimal:'Minimal',smooth:'Smooth',cinematic:'Cinematic',off:'Off'}))level.add(new Option(title,key));
    level.value=motionLevel(prefs,false);
    level.onchange=()=>{prefs.motion=level.value;prefs.still=false;refresh();};
    const row=el('label','setting','Motion');row.append(level);box.append(row,el('p','sub','Device reduced motion overrides this setting. Low-powered devices start with Minimal. Smooth and Cinematic include ambient movement.'));
    refresh();
    box.append(editing,effects);
    api.preferences?.(box,refresh);api.advanced?.(box);
    box.append(regionPanel);
    for(const [key,title] of Object.entries({accent:'Custom accent',bg:'Studio colour',customBg:'Use studio colour',portrait:'Automatic head zoom',compact:'Compact grid',trail:'Cursor trail',sound:'Interface sounds',hover:'Hover to preview',hide:'Hide failed previews',draft:'Remember unfinished looks',alerts:'Discovery alerts while open'})){
      const row=el('label','setting',title), input=el('input');
      input.type=['accent','bg'].includes(key)?'color':'checkbox';
      if(input.type==='color')input.value=prefs[key]|| (key==='bg'?'#313236':'#baf6e1');
      else input.checked=prefs[key]??['draft','alerts','portrait'].includes(key);
      input.oninput=()=>{
        prefs[key]=input.type==='color'?input.value:input.checked;
        if(key==='accent')prefs.theme='Custom';
        if(key==='bg'){prefs.customBg=true;box.querySelector('[name=customBg]').checked=true;}
        if(key==='draft'&&!input.checked)for(const k of ['draft','priorLook','saveDraft'])write(k,null);
        refresh();
      };
      input.name=key;row.append(input);(['accent','bg','customBg','trail','sound'].includes(key)?effects:editing).append(row);
    }
    const lang=el('select');
    for(const [code,name] of Object.entries({en:'English',fr:'Français',es:'Español'}))lang.add(new Option(name,code));
    lang.value=prefs.lang||'en';
    lang.onchange=()=>{prefs.lang=lang.value;refresh();location.reload();};
    const language=el('label','setting','Navigation language');language.append(lang);regionPanel.append(language);
    const locale=el('select');
    for(const code of ['en-GB','en-US','fr-FR','de-DE','es-ES','ar'])locale.add(new Option(code,code));
    locale.value=prefs.locale||'en-GB';
    locale.onchange=()=>{prefs.locale=locale.value;refresh();};
    const region=el('label','setting','Date and number format');region.append(locale);
    regionPanel.append(region);
    box.append(el('h3','','Privacy & storage'),el('p','sub','Preferences, favourites, wishlist, presets, folders and drafts stay in this browser. Backups exclude drafts and credentials.'));
    const keys=['options','favourites','folders','recent','collections','annotations','presets','wishlist'];
    const file=el('input');file.type='file';file.accept='.json';file.hidden=true;
    file.onchange=async()=>{
      try{
        if(file.files[0].size>10000000)throw Error();
        const data=JSON.parse(await file.files[0].text());
        if(data.version!==2||!data.options||typeof data.options!=='object'||!Array.isArray(data.folders))throw Error();
        if(Array.isArray(data.options)){
          if(data.options.length)throw Error();
          data.options={};
        }
        for(const k of ['links','hiddenTools','order']){
          const list=data.options[k];
          if(list!==undefined&&(!Array.isArray(list)||list.some(v=>typeof v!=='string')))throw Error();
        }
        if(data.wishlist===undefined)data.wishlist=read('wishlist',[]);
        if(data.presets!==undefined&&(!Array.isArray(data.presets)||data.presets.some(p=>!p||typeof p.title!=='string'||typeof p.style!=='string'||!p.values||typeof p.values!=='object'||Array.isArray(p.values))))throw Error();
        for(const key of ['recent','favourites','wishlist',...data.folders.map(f=>f.ids)]){
          const list=typeof key==='string'?data[key]:key;
          if(!Array.isArray(list)||list.some(id=>!/^([a-z][a-z0-9_]*):-?\d+$/.test(id)))throw Error();
        }
        if(data.folders.some(f=>typeof f.name!=='string'||!Array.isArray(f.ids)))throw Error();
        if(confirm('Replace local preferences and collections with this backup?')){
          for(const key of keys)write(key,data[key]??(key==='presets'?[]:{}));location.reload();
        }
      }catch{tell('Could not import this backup.');}
    };
    const actions=el('div','tools');
    actions.append(file,button('Back up',()=>download('locker.json',JSON.stringify({version:2,...Object.fromEntries(keys.map(k=>[k,read(k,['options','collections','annotations'].includes(k)?{}:[])]))}))),button('Restore',()=>file.click()),button('Clear local data',()=>{
      if(confirm('Clear this browser’s Locker preferences, collections and draft?')){
        for(const key of [...keys,'draft','priorLook','saveDraft','count','previews','scene','wardrobeCache','mutations','colourSets','showroom','pins','recentColours','slim'])localStorage.removeItem('locker2.'+key);
        for(const key of Object.keys(localStorage))if(/^locker2[.]arc[12]-[145]/.test(key))localStorage.removeItem(key);
        location.reload();
      }
    }));
    const securityLink=el('a','filter','Security & two-factor sign-in');
    securityLink.href='/security';actions.append(securityLink);
    const account=accountNode;
    if(account)actions.append(button('Account',()=>{
      open('Account').append(account,accountHistory);
      account.open=true;
    }));
    box.append(actions);
  }
  if(!document.querySelector('.top-in'))return {};
  const api={$,el,button,read,write,tell,prefs,dialog,open,settings,copy,download};
  api.motion=motion=installMotion(api,toast);
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
  const head=document.querySelector('.top-in');
  const erase=$('erase-local');
  if(erase){erase.checked=read('eraseOnExit',false);erase.onchange=()=>write('eraseOnExit',erase.checked);}
  document.addEventListener('submit',event=>{
    if(!['/logout','/security/end'].includes(event.target.getAttribute('action'))||!read('eraseOnExit',false))return;
    try{for(const key of Object.keys(localStorage))if(key.startsWith('locker2.')&&key!=='locker2.eraseOnExit')localStorage.removeItem(key);}catch{tell('Browser storage unavailable');}
  });
  if(!document.querySelector('.top-in a'))return api;
  const account=$('account');
  const accountNode=account, accountHistory=document.querySelector('.history')?.closest('section');
  if(account && $('avatar')){
    const history=accountHistory;
    const stash=el('div');stash.hidden=true;document.body.append(stash);stash.append(account,history);
    dialog.addEventListener('close',()=>stash.append(account,history));
  }
  const rail=el('aside','rail');
  const paths={Studio:'M12 2 22 12 12 22 2 12Z M12 8v8M8 12h8',Wardrobe:'M8 3 2 6v6l4-1v10h12V11l4 1V6l-6-3a4 4 0 0 1-8 0Z',Vault:'M3 4h18v16H3z M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',Scanner:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6M2 12h20',Fits:'M5 3h14v18l-7-5-7 5z',Favourites:'M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z',Settings:'M3 6h18M3 12h18M3 18h18M7 3v6m9 0v6m-8 0v6'};
  const routes={Studio:'/#studio',Wardrobe:'/#picker',Vault:'/results',Scanner:'/scanner',Fits:'/#looks',Favourites:'/#stars',Settings:'#settings'};
  Object.assign(paths,{
    Lab:'M9 3h6M10 3v7L4 20h16l-6-10V3M8 14h8',
    Database:'M4 5q8-5 16 0v14q-8 5-16 0zM4 5q8 6 16 0M4 12q8 6 16 0',
    Photo:'M3 7h5l2-3h4l2 3h5v13H3zM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
    Backups:'M3 5v5h5M3 10a9 9 0 1 1 1 7M12 7v6l4 2',
    Activity:'M2 12h5l3-8 4 16 3-8h5'
  });
  Object.assign(routes,{Lab:'/#lab',Database:'/#database',Photo:'/#photo',Backups:'/#backups',Activity:'/#activity'});
  Object.assign(paths,{
    Home:'M3 11 12 3l9 8v10h-6v-7H9v7H3z',
    Wishlist:'M12 21 3 12Q-2 3 7 3q3 0 5 4 2-4 5-4 9 0 4 9z',
    Mutate:'M5 3c0 9 14 9 14 18M19 3C19 12 5 12 5 21M6 6h12M6 18h12M9 10h6M9 14h6',
    Journal:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2'
  });
  paths.Showroom='M3 5h18v14H3zM8 5v14M16 5v14M3 15h18';
  routes.Showroom='/#showroom';
  paths.Discover='M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-3 5-5 3 3-5z';
  Object.assign(routes,{Discover:'/#discover',Mutate:'/#mutation',Home:'/#home',Wishlist:'/#wishlist',Journal:'/#journal'});
  function navigate(name){
    if(name==='Settings')return settings();
    if(location.pathname==='/' && $('avatar') && routes[name].startsWith('/#')){
      const hash=routes[name].slice(1);
      history.replaceState(null,'',hash);
      api.route?.(hash);
    }else location.assign(routes[name]);
  }
  const groups={
    Wardrobe:['Wardrobe','Home','Outfits','Favourites','Wishlist'],
    Discover:['Discover','Database','Compatibility','Scanner','Vault'],
    Studio:['Studio','Mutate','Lab','Photo','Compare'],
    Collection:['Showroom','Fits','Creators','Challenge','Journal','Timeline','Backups','Activity']
  };
  Object.assign(routes,{Outfits:'/#outfits',Compatibility:'/#compatibility',Creators:'/#creators',Challenge:'/#challenge',Compare:'/#compare',Timeline:'/#timeline'});
  Object.assign(routes,{'Rare Archive':'/#archive',Roulette:'/#roulette','My vault':'/#vault',Evolution:'/#evolution','Fit battles':'/#battle',Extras:'/#secrets','Visual search':'/#match',Binder:'/#binder'});
  paths.Collection=paths.Fits;
  const labels={fr:['Tenues','Découvrir','Studio','Collection','Options'],es:['Armario','Descubrir','Estudio','Colección','Ajustes']};
  for(const name of [...Object.keys(groups),'Settings']){
    const path=paths[name];
    const b=button(labels[prefs.lang]?.[rail.children.length]||name,()=>navigate(groups[name]?.[0]||name));
    b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="'+path+'"/></svg>');
    b.title=name;b.dataset.name=name;rail.append(b);
  }
  api.active=name=>{
    const section=Object.hasOwn(groups,name)?name:Object.keys(groups).find(k=>groups[k].includes(name))||'Wardrobe';
    for(const b of rail.children){
      b.setAttribute('aria-current',String(b.dataset.name===section));
      if(b.dataset.name===section)rail.style.setProperty('--dock',String([...rail.children].indexOf(b)));
    }
  };
  api.active($('avatar')?'Wardrobe':location.pathname==='/scanner'?'Scanner':'Vault');
  head.querySelector('a').remove();
  document.body.append(rail);document.body.classList.add('inside');
  const collapse=button('☰',()=>setSlim(!document.body.classList.contains('slim')),'collapse');
  function setSlim(value){
    document.body.classList.toggle('slim',value);
    collapse.setAttribute('aria-expanded',String(!value));
    collapse.title=value?'Expand sidebar':'Collapse sidebar';
    collapse.setAttribute('aria-label',collapse.title);
    write('slim',value);
  }
  head.prepend(collapse);
  setSlim(read('slim',false));
  function commands(){
    const box=open('Jump to'), search=el('input');
    search.placeholder='Find tools, items or IDs';search.type='search';search.setAttribute('aria-label',search.placeholder);box.append(search);
    const list=el('div','commands');box.append(list);
    search.oninput=()=>{
      const q=search.value.toLowerCase().trim();list.replaceChildren();
      if(api.toolGroups&&api.route){
        list.className='toolDirectory';
        const seen=new Set();
        for(const [group,tools] of Object.entries(api.toolGroups)){
          let first=true;
          for(const [key,label] of Object.entries(tools)){
            if(seen.has(key)||(!q&&prefs.hiddenTools?.includes(key)))continue;
            if(q&&!(group+' '+label+' '+key).toLowerCase().includes(q))continue;
            seen.add(key);
            if(first){list.append(el('h3','subhead',group));first=false;}
            list.append(button(label,()=>{
              dialog.close();
              if(key==='scan'||key==='results')location.assign(key==='scan'?'/scanner':'/results');
              else api.route('#'+key);
            }));
          }
        }
        if(!q||'settings'.includes(q))list.append(button('Settings',()=>settings()));
      }else for(const name of Object.keys(routes))if(name.toLowerCase().includes(q))list.append(button(name,()=>{dialog.close();navigate(name);}));
      if(api.search && q)api.search(list,q);
      if(!list.childElementCount)list.append(el('p','sub','No matching tools or items.'));
    };
    search.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click();};
    search.oninput();search.focus();
  }
  api.commands=commands;
  const jump=button('Search   ⌘ / Ctrl K',commands,'jump');head.querySelector('.brand').after(jump);
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();commands();}
  });
  const msg=document.querySelector('main>.msg.good');
  if(msg){tell(msg.textContent);msg.hidden=true;}
  const vault=document.querySelector('form[action="/results"]');
  if(vault){
    const tools=el('div','tools');
    const cards=Array.from(document.querySelectorAll('li.tile'));
    const groups=read('collections',{});
    for(const name of ['All on page','Seasonal','Brands']){
      tools.append(button(name,()=>{
        let visible=0;
        for(const card of cards){
          const tag=card.querySelector('a').hash.slice(5);
          card.hidden=name!=='All on page' && groups[tag]!==name;
          if(!card.hidden)visible++;
        }
        tell(visible+' matching items on this page');
      }));
    }
    vault.after(tools);
    for(const card of cards){
      const link=card.querySelector('a'),tag=link.hash.slice(5);
      const inspect=()=>{
        const box=open('Item details');
        const copyCard=card.cloneNode(true);
        copyCard.querySelector('button')?.remove();
        box.append(copyCard);
        const label=el('label','','Personal collection');
        const select=el('select');
        for(const name of ['Unsorted','Seasonal','Brands'])select.add(new Option(name,name));
        select.value=groups[tag]||'Unsorted';
        select.onchange=()=>{groups[tag]=select.value;write('collections',groups);};
        label.append(select);box.append(label,button('Copy ID',()=>copy(tag.split(':')[1])));
      };
      card.append(button('Details',inspect));card.ondblclick=inspect;
      card.oncontextmenu=e=>{e.preventDefault();inspect();};
    }
  }
  const form=document.querySelector('form[action="/scanner"]');
  if(form)form.onsubmit=()=>{
    const b=form.querySelector('.primary');b.disabled=true;b.textContent='Checking catalogue…';
    const prog=el('progress');prog.setAttribute('aria-label','Scan in progress');form.append(prog);
  };
  async function stats(){
    if(document.hidden)return;
    try{
      const response=await fetch('/collection');
      if(!response.ok)throw Error();
      const data=await response.json();
      const previous=read('count',data.count);
      if(data.count>previous && prefs.alerts!==false){tell((data.count-previous)+' discoveries · Reload the wardrobe to view');motion.celebrate();}
      write('count',data.count);
      const panel=$('metrics');
      if(!panel||panel.childElementCount)return;
      const last=data.runs[0];
      const stats=el('div','stats');
      for(const [name,value] of [['Saved',data.count],['Last added',last?.added],['Duplicates',last?.duplicates]]){
        const cell=el('div','',name);
        const num=el('strong');cell.append(num);stats.append(cell);
        const start=performance.now();
        function draw(now){
          const p=!motion.full()?1:Math.min(1,(now-start)/380);
          num.textContent=value==null?'—':Math.round(p*value).toLocaleString(prefs.locale||'en-GB');
          if(p<1)requestAnimationFrame(draw);
        }
        requestAnimationFrame(draw);
      }
      const runs=el('details');runs.append(el('summary','','Scan history'));
      for(const r of data.runs)runs.append(el('p','summaryline',new Date(r.time).toLocaleString(prefs.locale||'en-GB')+' · '+r.source+' · '+r.ms+' ms · '+r.duplicates+' duplicates · '+Object.entries(r.counts).map(([k,v])=>k+' +'+v).join(', ')));
      if(!data.runs.length)runs.append(el('p','sub','Detailed history starts with your next scan. Previous runs are in the debug log.'));
      const counts=Object.entries(last?.counts||{}).sort((a,b)=>b[1]-a[1]);
      const chart=el('div','barchart');
      if(counts.length){
        chart.append(el('h3','','Last discoveries'));
        for(const [name,n] of counts){
          const row=el('div','barrow');
          const meter=el('meter');meter.min=0;meter.max=counts[0][1];meter.value=n;
          meter.setAttribute('aria-label',name);
          row.append(el('span','',name),meter,el('strong','',n));chart.append(row);
        }
      }
      const controls=el('form','tools');controls.method='post';controls.action='/monitor';
      const pause=el('button','',data.paused?'Resume checks':'Pause checks');
      const csrf=el('input');csrf.type='hidden';csrf.name='_csrf';
      csrf.value=document.querySelector('meta[name="csrf"]').content;controls.append(csrf);
      pause.name='paused';pause.value=data.paused?'0':'1';controls.append(pause);
      for(const format of ['CSV','JSON'])controls.append(button(format,async()=>{
        try{
          const {rows}=await (await fetch('/collection?export')).json();
          download('vault.'+format.toLowerCase(),format==='CSV'?['category,id',...rows.map(r=>r.key+','+r.id)].join('\n'):JSON.stringify(rows.map(({key,...r})=>({category:key,...r}))));
        }catch{tell('Export failed. Check your session.');}
      }));
      const feed=el('div','newfeed');
      for(const r of data.latest||[]){
        const a=el('a','filter',r.key+' #'+r.id);a.href='/#try='+r.key+':'+r.id;feed.append(a);
      }
      panel.append(stats,chart,controls,runs,el('h3','','Latest finds'),feed);
      const vault=el('a','filter','View latest previews ↗');vault.href='/results';panel.append(vault);
      for(const source of ['Public','Archive']){
        const line=data.logs.find(l=>l.includes(' · '+source));
        panel.append(el('p','sub',source+' · '+(!line?'No recent check':line.includes('monitor')?'Check failed · see log':'Last success '+line.slice(0,10))));
      }
    }catch{if($('metrics'))tell('Scan statistics unavailable.');}
  }
  stats();setInterval(stats,120000);
  return api;
})();
