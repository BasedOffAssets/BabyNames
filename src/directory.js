const lockerSections={
  Home:['home'],
  Customise:'picker outfits studio manual roulette mix god dna inspector room photo mutation colours features experiments lab compare labPlus'.split(' '),
  Discover:'archive discover match signals compatibility research database tracker history smart combos scan results finds'.split(' '),
  Collection:'vault stars wishlist looks battle secrets binder showroom creators challenge museum cards book journal timeline evolution past bedroom'.split(' '),
  Profile:'profile plus debug app backups activity'.split(' ')
};
// Shared page index. Only page keys are persisted here.
function pageMatches(pages,query,group,hidden=[]){
  const terms=query.trim().toLowerCase().split(/\s+/);
  return pages.filter(p=>(!group||p.group===group)&&(!hidden.includes(p.key)||query.trim())&&
    terms.every(term=>[p.key,p.name,p.group,p.alias].join(' ').toLowerCase().includes(term)));
}
function pageTrail(list,key,limit=6){
  return [key,...(Array.isArray(list)?list:[]).filter(x=>x!==key)].slice(0,limit);
}
function installDirectory(api){
  const {el,button,prefs,read,write,dialog,open}=api;
  const groups=Object.keys(lockerSections);
  const aliases={studio:'builder equipped lock layers',home:'dashboard overview',manual:'exact ids custom',picker:'clothes wardrobe accessories hair',colours:'colors palette',looks:'saved outfits fits',discover:'rarity lookup',stars:'favorites hearts',debug:'diagnostics performance',journal:'presets',results:'catalogue vault',archive:'rare items',smart:'search',backups:'restore'};
  const pages=[],byKey=new Map();
  let pins=read('pagePins',[]),recent=read('pageVisits',[]),active;
  if(!Array.isArray(pins))pins=[];
  if(!Array.isArray(recent))recent=[];
  function configure(labels){
    pages.length=0;byKey.clear();
    for(const [key,name] of Object.entries(labels)){
      const group=groups.find(g=>lockerSections[g].includes(key))||'Profile';
      const p={key,name,group,alias:aliases[key]||''};pages.push(p);byKey.set(key,p);
    }
    pages.sort((a,b)=>groups.indexOf(a.group)-groups.indexOf(b.group)||a.name.localeCompare(b.name));
  }
  function visit(k){
    if(dialog.open)dialog.close();
    if(k==='results'||k==='scan')return location.assign(k==='scan'?'/scanner':'/results');
    if(api.route)api.route('#'+k);else location.assign('/#'+k);
  }
  function pin(p,onChange){
    const selected=pins.includes(p.key);
    const b=button(selected?'★':'☆',()=>{
      pins=selected?pins.filter(x=>x!==p.key):pageTrail(pins,p.key,pages.length);
      write('pagePins',pins);onChange();
    },'pagePin');
    b.title=(selected?'Unpin ':'Pin ')+p.name;b.setAttribute('aria-label',b.title);
    b.setAttribute('aria-pressed',String(selected));return b;
  }
  function show(group=''){
    const box=open('All pages'),field=el('input'),filters=el('div','pageFilters'),list=el('div','pageList');
    field.type='search';field.placeholder=api.search?'Find a page, category or ID':'Find a page';
    field.setAttribute('aria-label',field.placeholder);
    const status=el('p','sub');status.setAttribute('role','status');
    box.append(field,filters,status,list);
    function draw(){
      const q=field.value.trim();filters.replaceChildren();list.replaceChildren();
      for(const g of ['',...groups]){
        const b=button(g||'All',()=>{group=g;draw();});
        b.setAttribute('aria-pressed',String(group===g));filters.append(b);
      }
      const matches=pageMatches(pages,q,group,prefs.hiddenTools);
      const seen=new Set();
      function section(title,rows){
        const items=rows.filter(p=>matches.includes(p)&&!seen.has(p));
        if(!items.length)return;
        const grid=el('div','pageGrid');
        list.append(el('h3','',title),grid);
        for(const p of items){
          seen.add(p);
          const row=el('div','pageRow'),link=button(p.name,()=>visit(p.key));
          if(p.key===active)link.setAttribute('aria-current','page');
          row.append(link,pin(p,()=>{draw();api.refreshPin?.();}));grid.append(row);
        }
      }
      if(!q&&!group){
        section('Pinned',pins.map(k=>byKey.get(k)));
        section('Recently opened',recent.map(k=>byKey.get(k)));
      }
      for(const g of groups)section(g,matches.filter(p=>p.group===g));
      const items=el('div','commands');
      if(q&&!group&&api.search)api.search(items,q);
      if(items.childElementCount)list.append(el('h3','','Items'),items);
      status.textContent=matches.length||items.childElementCount?
        matches.length+' pages'+(items.childElementCount?' · '+items.childElementCount+' item suggestions':''):'No matches. Try another name or clear the filter.';
    }
    field.oninput=draw;
    field.onkeydown=e=>{
      if(e.key==='Enter'){e.preventDefault();list.querySelector('button')?.click();}
      if(e.key==='ArrowDown'){e.preventDefault();list.querySelector('button')?.focus();}
    };
    list.onkeydown=e=>{
      if(!['ArrowDown','ArrowUp'].includes(e.key))return;
      e.preventDefault();
      const links=[...list.querySelectorAll('button:not(.pagePin)')];
      (links[links.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)]||field).focus();
    };
    draw();field.focus();
  }
  function mount(nav,key){
    const p=byKey.get(key);if(!p)return;
    document.body.dataset.page=key;
    active=key;
    if(recent[0]!==key){recent=pageTrail(recent,key);write('pageVisits',recent);}
    document.title=p.name+' · Locker';
    document.body.dataset.area=p.group;
    const home=button('⚙',()=>api.settings(),'dirHome');
    home.title='Settings';home.setAttribute('aria-label','Settings');
    const trail=button((key==='home'?'Your locker':p.name)+'  ▾',()=>show(p.group),'dirTrail');
    trail.title='Browse '+p.group;
    const all=button('All pages',()=>show(),'dirAll');
    api.refreshPin=()=>nav.replaceChildren(home,trail,pin(p,api.refreshPin),all);
    api.refreshPin();return p.group;
  }
  return {configure,show,mount};
}
