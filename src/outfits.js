// Public style 5 references. A rendered thumbnail alone cannot prove ownership.
const outfitGallery = [
  // Molnsc/Nylonv3, bitmojis/*.json
  [927623,'Santa'],[927624,'Elf'],[927625,'Christmas tree'],
  [1018066,'Snowman'],[1018794,'Robot'],[3000008,'Devil'],[3000012,'Angel'],
  // gabrielhcamacho/waymeet, src/utils/avatarConfig.ts
  [1018544,'Casual'],[1018545,'Formal'],[1018548,'Winter'],[1018549,'Basic'],
  [1018550,'Sports'],[1018552,'Relaxed'],[1018553,'Urban'],[1018554,'Streetwear']
];

const garmentNames={top:'Shirts',outerwear:'Jackets',bottom:'Bottoms',footwear:'Shoes',sock:'Socks'};
// Style 5 preview references, checked on a sample avatar. No ownership claims.
// Molnsc/Nylonv3 bitmojis/elf.json, a0ax/GarmntFrontend list and wardrobe examples.
const garmentRefs={
  top:{61:'T-shirt',179:'Tank top',304:'Sweatshirt'},
  outerwear:{531:'Overshirt'},
  bottom:{114:'Cropped trousers',116:'Loose trousers',134:'Joggers',362:'Straight trousers',683:'Cargo trousers'},
  footwear:{468:'Slides',745:'Trainers'},
  sock:{295:'Classic socks',1036:'Ribbed socks'}
};
const starterPieces={top:61,bottom:134,footwear:745};
const garmentPaths={
  top:'M8 3 2 7l3 5 2-1v10h10V11l2 1 3-5-6-4a4 4 0 0 1-8 0Z',
  outerwear:'M8 3 4 6 2 18l4 1 1-7v9h10v-9l1 7 4-1-2-12-4-3H8Zm0 0 4 6 4-6m-4 6v12',
  bottom:'M6 3h12l2 18h-6L12 9l-2 12H4L6 3Zm0 4h12',
  footwear:'M3 8v10h18v-3q0-2-5-3l-5-6-3 3Z M3 15h18m-8-6-2 2m4 0-2 2',
  sock:'M9 3h9v12q0 3-3 4l-7 2a3 3 0 0 1-3-5l4-4V3Zm0 4h9m-4 11q0-4 4-4'
};
function itemDraft(values,current,key,id){
  if(key==='outfit')return outfitChanges(values,id);
  const next={...values,[key]:id};
  if(Object.hasOwn(garmentNames,key.replace(/_tone\d*$/,''))){
    if(Number(values.outfit??current.outfit)>=0)next.outfit=-1;
    next.clothing_type=1;
    // Full outfits can omit the underlying essentials. Only fill absent slots.
    for(const [k,fallback] of Object.entries(starterPieces)){
      if(next[k]===undefined&&!(current[k]>=0))next[k]=fallback;
    }
  }
  return next;
}

function outfitChanges(values, id) {
  const next={...values};
  if(id>=0){
    delete next.clothing_type;
    for(const key of Object.keys(next)){
      if(/^(top|bottom|footwear|outerwear|sock)(_tone\d*)?$/.test(key))delete next[key];
    }
  }
  next.outfit=id;
  return next;
}

function installOutfits({Locker,typed,replace,current,confirmed,lookWith,route,styleKey,browsePiece}){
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
  const whole=button('Full outfits',()=>mode(true));
  const parts=button('Individual pieces',()=>mode(false));
  const pieces=el('div','tools');
  for(const [key,name] of Object.entries(garmentNames)){
    pieces.append(button(name,()=>browsePiece(key)));
  }
  pieces.append(button('Exact IDs',()=>route('#manual')));
  function mode(full){
    gallery.hidden=row.hidden=!full;
    pieces.hidden=full;
    whole.setAttribute('aria-pressed',String(full));
    parts.setAttribute('aria-pressed',String(!full));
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
      (gallery.hidden?'Choose a category. Trying a piece switches your preview out of a full outfit.':'Choosing a full look replaces pending clothing edits. These are style 5 references. A picture does not guarantee a save.');
    if(gallery.hidden)return;
    if(!cards.length){
      for(const [id,name] of outfitGallery){
        const tile=button('',()=>{input.value=id;replace(outfitChanges(typed(),id));},'tile');
        const pic=el('img'), note=el('span','sub');
        pic.alt='';pic.loading='lazy';pic.decoding='async';
        pic.onload=()=>{note.textContent='Preview loaded';};
        pic.onerror=()=>{note.textContent='Preview unavailable';pic.hidden=true;};
        const source=current.outfit===id?'Equipped':worn.has(id)?'Worn before':
          styleKey.endsWith('-5')?'Unverified':'Different style';
        tile.append(pic,el('strong','',name),el('span','','#'+id),el('span','sub',source),note);
        cards.push({id,tile,pic,note});gallery.append(tile);
      }
    }
    for(const {id,tile,pic,note} of cards){
      const url=lookWith(outfitChanges(values,id));url.searchParams.set('scale',1);
      if(pic.src!==url.href){
        pic.hidden=false;note.textContent='Awaiting preview';pic.src=url.href;
      }
      tile.classList.toggle('on',active===id);
      tile.setAttribute('aria-pressed',String(active===id));
    }
  }
  return {box,refresh,show:()=>mode(true)};
}

if(typeof module!=='undefined'&&module.exports)module.exports={garmentRefs};
