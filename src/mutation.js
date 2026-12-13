// Style-specific catalogue values only. No guessed feature IDs or account writes.
const mutationGroups={
  Face:['face_proportion','jaw','nose','mouth','ear','face_lines','cheek_details','skin_tone','blush_tone','lipstick_tone'],
  Eyes:['eye','eye_size','eye_spacing','pupil','pupil_tone','eyelash','eye_details','eyeshadow_tone','brow','brow_tone'],
  Hair:['hair','hair_tone','hair_treatment_tone','beard','beard_tone'],
  Body:['body'],
  Accessories:['glasses','earring']
};
// Skin, hair, eyes and highlight targets. Each is mapped to its own listed palette.
const mutationLooks={
  Void:['18131d','08080b','100e16','221d29'],
  Ghost:['ffeeee','fafafa','cdd7e0','fffaff'],
  Alien:['159d3e','342156','f4ff1f','90ed47'],
  Ice:['91a6f7','eefaff','287bff','c1fbff'],
  Golden:['f7d03c','c88221','f6bc24','ffdd72'],
  Zombie:['528347','354535','dd3019','756549'],
  Mannequin:['e8cda8','c8aca3','936f57','dfc183'],
  Shadow:['201929','171329','39c9ff','513886'],
  Robot:['bdbdbd','4b4b50','ff2020','eeeeee'],
  Inverted:['6f4787','e8ff50','22fbdb','ff2198']
};
function mutationEngine(catalogue,locked){
  const choices={};
  for(const key of Object.values(mutationGroups).flat()){
    const ids=[...new Set(catalogue[key]||[])].filter(n=>Number.isSafeInteger(n)&&n>=-1&&(!key.endsWith('_tone')||n<=0xffffff));
    if(ids.length)choices[key]=ids;
  }
  const keys=Object.keys(choices);
  const isTone=k=>k.endsWith('_tone');
  const held=k=>locked.has(k)||isTone(k)&&locked.has(k.replace(/(_treatment)?_tone$/,''));
  function nearest(key,hex){
    const target=parseInt(hex,16);
    let best,distance=Infinity;
    for(const id of choices[key]||[]){
      if(id<0)continue;
      const d=[16,8,0].reduce((v,s)=>v+(((target>>s)&255)-((id>>s)&255))**2,0);
      if(d<distance){distance=d;best=id;}
    }
    return best;
  }
  function valid(values){
    return Object.fromEntries(keys.filter(k=>!held(k)&&choices[k].includes(values[k])).map(k=>[k,values[k]]));
  }
  function preset(name){
    const [skin,hair,eyes,accent]=mutationLooks[name];
    const result={};
    for(const key of keys.filter(isTone)){
      const hex=key==='skin_tone'?skin:key==='pupil_tone'?eyes:['hair_tone','beard_tone','brow_tone'].includes(key)?hair:accent;
      result[key]=nearest(key,hex);
    }
    if(['Alien','Ghost','Robot'].includes(name))result.eye_size=2;
    if(name==='Alien')result.eye_spacing=2;
    if(name==='Zombie'){
      for(const k of ['face_lines','cheek_details','eye_details'])result[k]=choices[k]?.find(id=>id>=0);
    }
    if(['Mannequin','Void','Ghost'].includes(name)){
      for(const k of ['face_lines','cheek_details','eye_details','eyelash','blush_tone','eyeshadow_tone','lipstick_tone'])result[k]=-1;
    }
    return valid(result);
  }
  function randomise(base,groups,intensity){
    const pool=groups.flatMap(g=>mutationGroups[g]||[]).filter(k=>!held(k)&&choices[k]?.some(id=>id!==Number(base[k])));
    const result={},count=Math.ceil(pool.length*intensity/100);
    for(let i=0;i<count&&pool.length;i++){
      const [k]=pool.splice(Math.floor(Math.random()*pool.length),1);
      const options=choices[k].filter(id=>id!==Number(base[k]));
      result[k]=options[Math.floor(Math.random()*options.length)];
    }
    return result;
  }
  return {keys,choices,held,nearest,isTone,valid,preset,randomise};
}

function installMutation(ctx){
  const {Locker,el,button,read,write,tell,typed,replace,current,styleKey,locked,lookWith,words,baseCatalog,img,confirmed={}}=ctx;
  const engine=mutationEngine(baseCatalog,locked);
  const {keys,choices,held,nearest,isTone,valid,preset,randomise}=engine;
  const hex=id=>'#'+id.toString(16).padStart(6,'0');
  const available=Object.keys(mutationGroups).filter(g=>mutationGroups[g].some(k=>choices[k]));
  const scope=new Set(available.filter(g=>['Face','Eyes','Hair'].includes(g)));
  const log=read('mutations',[]);
  let records=Array.isArray(log)?log.filter(r=>r&&r.values&&typeof r.name==='string'&&Number.isFinite(r.time)):[];
  let intensity=45,selected=available[0],colour='#91a6f7',activeBox,refresh,updating=false;
  const snapshot=()=>({...current,...typed()});
  const line=(...nodes)=>{const row=el('div','tools');row.append(...nodes);return row;};
  const note=s=>el('p','sub',s);
  const heading=s=>el('h3','subhead',s);
  function change(name,values){
    const before=snapshot(),next=valid(values);
    if(!Object.keys(next).some(k=>Number(before[k])!==next[k]))return tell('No change. Check feature locks or choose another look.');
    const draft=typed();
    for(const [key,id] of Object.entries(next)){
      if(Number(current[key])===id)delete draft[key];else draft[key]=id;
    }
    updating=true;
    try{replace(draft);}finally{updating=false;}
    const after=snapshot();
    const state=Object.fromEntries(keys.map(k=>[k,Number(after[k])]).filter(([k,id])=>choices[k].includes(id)));
    records.unshift({style:styleKey,name,time:Date.now(),values:state});
    records=records.slice(0,40);
    write('mutations',records);
    refresh?.();
  }
  function render(box){
    activeBox=box;
    if(!keys.length){box.append(note('No reference features for this style. Your existing look is unchanged.'));return;}
    const status=note(''),summary=note('');
    status.setAttribute('role','status');
    box.append(note('Preview only until you choose Save to Bitmoji. A loaded picture can still omit unsupported features.'),status);
    const range=el('input'),amount=el('label','mutationRange');
    range.type='range';range.min=1;range.max=100;range.value=intensity;
    range.setAttribute('aria-label','Mutation intensity');
    amount.append('Intensity',range,summary);
    const groups=el('div','tools');
    function updateAmount(){
      const state=snapshot();
      const count=[...scope].flatMap(g=>mutationGroups[g]).filter(k=>choices[k]&&!held(k)&&choices[k].some(n=>n!==Number(state[k]))).length;
      summary.textContent=intensity+'% · '+Math.ceil(intensity*count/100)+' of '+count+' features';
      for(const b of groups.children)b.setAttribute('aria-pressed',String(scope.has(b.textContent)));
    }
    range.oninput=()=>{intensity=Number(range.value);updateAmount();};
    for(const g of available)groups.append(button(g,()=>{
      if(scope.has(g))scope.delete(g);else scope.add(g);updateAmount();
    }));
    const roll=(label,parts)=>change(label,randomise(snapshot(),parts,intensity));
    box.append(heading('Random mutation'),groups,amount,line(
      button('Mutate',()=>roll('Random mutation',[...scope]),'primary'),
      button('Face only',()=>roll('Face only',['Face','Eyes'])),
      button('Reset features',()=>{
        const draft=typed();
        for(const k of keys)if(!held(k))delete draft[k];
        replace(draft);
      })
    ));
    const gallery=el('div','mutationGallery');
    box.append(heading('Ten looks'),note('Presets use the closest listed shades for each feature. Locks apply to presets, random changes and history.'),gallery);
    const cards=[];
    for(const [name,palette] of Object.entries(mutationLooks)){
      const b=button('',()=>change(name,preset(name)),'mutationCard');
      const swatches=el('div','mutationDots'),label=el('span','sub','Waiting');
      for(const code of palette){const dot=el('i');dot.style.background='#'+code;swatches.append(dot);}
      const frame=el('div','mutationPortrait');
      b.append(frame,swatches,el('strong','',name),label);gallery.append(b);
      cards.push({name,frame,label});
    }
    const picker=el('input');picker.type='color';picker.value=colour;picker.setAttribute('aria-label','Colour to match');
    picker.oninput=()=>colour=picker.value;
    const sync=parts=>change('Colour sync',Object.fromEntries(keys.filter(k=>isTone(k)&&parts.some(g=>mutationGroups[g].includes(k))).map(k=>[k,nearest(k,colour.slice(1))])));
    box.append(heading('Colour sync'),note('Match a target across separate palettes. Hair treatments depend on the hairstyle.'),
      line(picker,button('Hair, brows & beard',()=>change('Hair sync',Object.fromEntries(['hair_tone','brow_tone','beard_tone'].map(k=>[k,nearest(k,colour.slice(1))])))),
        button('All face colours',()=>sync(['Face','Eyes','Hair']))));
    const tabs=el('div','tools'),editor=el('div');
    for(const g of available)tabs.append(button(g,()=>{selected=g;drawEditor();}));
    box.append(heading('Feature controls'),tabs,editor);
    function drawEditor(){
      const values=snapshot();
      editor.replaceChildren();
      for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.textContent===selected));
      for(const k of mutationGroups[selected].filter(k=>choices[k])){
        const row=el('div','mutationRow'),title=words(k),id=Number(values[k]);
        const lock=button(locked.has(k)?'Unlock':'Lock',()=>{
          if(locked.has(k))locked.delete(k);else locked.add(k);
          refresh();
        });
        lock.setAttribute('aria-label',lock.textContent+' '+title);
        lock.disabled=held(k)&&!locked.has(k);
        if(lock.disabled)lock.textContent='Parent locked';
        const menu=el('select');menu.setAttribute('aria-label',title);
        if(!choices[k].includes(id))menu.add(new Option('Current',''));
        for(const n of choices[k])menu.add(new Option(n===-1?'None':isTone(k)?hex(n):'#'+n,String(n)));
        menu.value=choices[k].includes(id)?String(id):'';menu.disabled=held(k);
        menu.onchange=()=>{if(menu.value!=='')change(title,{[k]:Number(menu.value)});};
        const label=el('strong','',title);
        const evidence=current[k]===id?'Equipped':(confirmed[k]||[]).includes(id)?'Worn before':choices[k].includes(id)?'Catalogue':'Unlisted';
        label.append(el('small','sub',evidence));
        row.append(label,menu,lock);
        if(!isTone(k)){
          const browse=button('See options',()=>{
            const modal=Locker.open(title);
            const list=el('div','mutationGallery');
            modal.append(note('Images may omit a feature. Choose one to preview it in the studio.'),list);
            for(const option of choices[k]){
              const b=button('',()=>{Locker.dialog.close();change(title,{[k]:option});},'mutationCard');
              b.disabled=held(k);
              const frame=el('div','mutationPortrait'),pic=el('img');
              const url=lookWith({...typed(),[k]:option});
              if(k!=='body')url.pathname=url.pathname.replace(/body$/,'head');
              url.searchParams.set('scale',1);
              pic.alt='';pic.loading='lazy';pic.decoding='async';
              const info=note((confirmed[k]||[]).includes(option)?'Worn before':'Catalogue');
              pic.onerror=()=>{pic.hidden=true;info.textContent='No preview';};
              frame.append(pic);pic.src=url.href;
              b.append(frame,option===-1?'None':'#'+option,info);list.append(b);
            }
          },'mutationBrowse');
          browse.setAttribute('aria-label','See '+title+' options');
          row.append(browse);
        }
        if(isTone(k)){
          const shades=el('div','mutationShades');
          for(const n of choices[k].filter(n=>n>=0)){
            const b=button('',()=>change(title,{[k]:n}));b.title=hex(n);
            b.setAttribute('aria-label',title+' '+hex(n));b.setAttribute('aria-pressed',String(n===id));
            b.style.background=hex(n);b.disabled=held(k);shades.append(b);
          }
          row.append(shades);
        }
        editor.append(row);
      }
    }
    const limits=el('details');limits.append(el('summary','','Style compatibility'),
      note('Style '+styleKey+' · '+keys.length+' listed feature groups. This catalogue does not offer separate left and right eyes or a headless option. None appears only where a removal value exists.'),
      note('Look for legacy styles in the database. Some archived features can no longer be applied.'),
      button('Browse database',()=>ctx.route('#database')));
    box.append(limits);
    const history=el('div');
    box.append(heading('Mutation history'),note('Up to 40 experiments in this browser. Restoring keeps your clothing and locked features.'),history);
    function drawHistory(){
      history.replaceChildren();
      const mine=records.filter(r=>r.style===styleKey);
      if(!mine.length)history.append(note('Your first experiment will appear here.'));
      for(const r of mine)history.append(button(r.name+' · '+new Date(r.time).toLocaleString(),()=>change('Restored look',r.values),'sixRestore'));
      if(mine.length)history.append(button('Clear this style’s history',()=>{
        if(!confirm('Clear this style’s mutation history on this device?'))return;
        records=records.filter(r=>r.style!==styleKey);write('mutations',records);drawHistory();
      }));
    }
    function showStatus(){
      if(!img.complete)status.textContent='Loading preview…';
      else status.textContent=img.naturalWidth?'Image loaded · save compatibility unknown':'Preview unavailable · undo or try another look';
    }
    refresh=()=>{
      const draft=typed();
      updateAmount();drawEditor();drawHistory();
      for(const card of cards){
        const url=lookWith({...draft,...preset(card.name)});
        url.pathname=url.pathname.replace(/body$/,'head');url.searchParams.set('scale',1);
        if(card.frame.firstChild?.src===url.href)continue;
        const pic=el('img');pic.alt='';pic.loading='lazy';pic.decoding='async';
        card.label.textContent='Waiting';
        pic.onload=()=>{if(pic.parentNode===card.frame)card.label.textContent='Image loaded';};
        pic.onerror=()=>{if(pic.parentNode===card.frame){card.label.textContent='No preview';pic.hidden=true;}};
        card.frame.replaceChildren(pic);pic.src=url.href;
      }
      queueMicrotask(showStatus);
    };
    img.addEventListener('load',showStatus);img.addEventListener('error',showStatus);
    refresh();
    return ()=>{activeBox=null;refresh=null;img.removeEventListener('load',showStatus);img.removeEventListener('error',showStatus);};
  }
  return {engine,change,render,edited(){if(activeBox&&!updating)refresh?.();}};
}
