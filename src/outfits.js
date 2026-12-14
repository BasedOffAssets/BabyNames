// Public style 5 references. A rendered thumbnail alone cannot prove ownership.
const outfitGallery = [
  // Molnsc/Nylonv3, bitmojis/*.json
  [927623,'Santa'],[927624,'Elf'],[927625,'Christmas tree'],
  [1018066,'Snowman'],[1018794,'Robot'],[3000008,'Devil'],[3000012,'Angel'],
  // gabrielhcamacho/waymeet, src/utils/avatarConfig.ts
  [1018544,'Casual'],[1018545,'Formal'],[1018548,'Winter'],[1018549,'Basic'],
  [1018550,'Sports'],[1018552,'Relaxed'],[1018553,'Urban'],[1018554,'Streetwear']
];

function outfitChanges(values, id) {
  const next={...values};
  if(id>=0){
    for(const key of Object.keys(next)){
      if(/^(top|bottom|footwear|outerwear|sock)(_tone\d*)?$/.test(key))delete next[key];
    }
  }
  next.outfit=id;
  return next;
}

function installOutfits({eligible,known,Locker,typed,replace,current,confirmed,lookWith,route,styleKey}){
  const {el,button}=Locker;
  const box=el('section','outfitGallery');
  const choices=el('div','tools'), gallery=el('div','tiles');
  const input=el('input');
  input.type='number';input.min='1';input.step='1';input.required=true;
  input.placeholder='Outfit ID';input.setAttribute('aria-label','Preview outfit ID');
  const tryID=()=>{
    if(!input.reportValidity())return;
    const id=input.valueAsNumber;
    if(!Number.isSafeInteger(id))return Locker.tell('Enter a whole outfit ID.');
    replace(outfitChanges(typed(),id));
  };
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();tryID();}};
  const row=el('div','name-row');
  row.append(input,button('Preview',tryID,'primary'));
  const status=el('p','sub intro');
  status.setAttribute('role','status');
  const whole=button('Full outfits',()=>mode(true,true));
  const parts=button('Individual pieces',()=>mode(false));
  const pieces=el('div','tools');
  for(const key of ['top','bottom','outerwear','footwear','sock']){
    const category=Locker.$('category');
    if(![...category.options].some(o=>o.value===key))continue;
    pieces.append(button(key[0].toUpperCase()+key.slice(1),()=>{
      route('#picker');category.value=key;category.dispatchEvent(new Event('change'));
    }));
  }
  pieces.append(button('Exact IDs',()=>route('#manual')));
  let previousID=null;
  function mode(full, restore=false){
    const id=Number(typed().outfit??current.outfit??-1);
    if(!full && id>=0){
      previousID=id;
      replace(outfitChanges(typed(),-1));
    }
    gallery.hidden=row.hidden=!full;
    pieces.hidden=full;
    whole.setAttribute('aria-pressed',String(full));
    parts.setAttribute('aria-pressed',String(!full));
    if(full && previousID!==null && id<0){
      input.value=previousID;
      if(restore)replace(outfitChanges(typed(),previousID));
    }
    refresh();
  }
  choices.append(whole,parts);
  box.append(el('h2','','Outfits'),choices,row,status,pieces,gallery);
  const worn=new Set(confirmed.outfit||[]);
  const cards=[];
  function refresh(){
    const values=typed(), active=Number(values.outfit??current.outfit??-1);
    if(active>=0 && document.activeElement!==input)input.value=active;
    const label=active<0?'Individual pieces':'Outfit #'+active;
    status.textContent=(values.outfit===undefined?'Current · ':'Preview · ')+label+'. '+
      (gallery.hidden?'Choose a piece below.':'Choosing a full look replaces pending clothing edits. Showing up to 24 matching outfits. Browse all under Items. A picture does not guarantee a save.');
    if(gallery.hidden)return;
    if(!cards.length){
      const labels=new Map(outfitGallery);
      for(const id of [...new Set([...worn,...known.outfit])].filter(n=>n>0&&eligible('outfit',n)).slice(0,24)){
        const name=labels.get(id)||'Outfit';
        const tile=button('',()=>{input.value=id;replace(outfitChanges(typed(),id));},'tile');
        const pic=el('img'), note=el('span','sub');
        pic.alt='';pic.loading='lazy';pic.decoding='async';
        pic.onload=()=>{note.textContent='Preview loaded';};
        pic.onerror=()=>{tile.hidden=true;};
        const source=current.outfit===id?'Equipped':worn.has(id)?'Worn before':
          'Catalogue';
        tile.append(pic,el('strong','',name),el('span','','#'+id),el('span','sub',source),note);
        cards.push({id,tile,pic,note});gallery.append(tile);
      }
    }
    for(const {id,tile,pic,note} of cards){
      const url=lookWith(outfitChanges(values,id));url.searchParams.set('scale',1);
      if(pic.src!==url.href){
        tile.hidden=false;pic.hidden=false;note.textContent='Awaiting preview';pic.src=url.href;
      }
      tile.classList.toggle('on',active===id);
      tile.setAttribute('aria-pressed',String(active===id));
    }
  }
  return {box,refresh,show:()=>mode(true)};
}
