(() => {
  const img = document.getElementById('avatar'), form = document.getElementById('items');
  if (!img || !form) return;
  const FIXED = ['scale', 'gender', 'style', 'rotation'];

  const TURNS = 8;
  let rotation = 0;
  const ID = /^(-1|[0-9]+)$/;
  const saved = img.src, title = document.getElementById('look-title'), hint = document.getElementById('look-hint');

  // What is typed in the form, as { category: id }.
  const typed = () => {
    const pairs = [...form.querySelectorAll('input[type=number]')].map(i => [i.name, i.value.trim()]);
    for (const part of form.elements.other.value.split(/[\s,&]+/)) pairs.push(part.toLowerCase().split('='));
    const direct=form.elements.outfit.value.trim();
    if(ID.test(direct))pairs.push(['outfit',direct]);
    return Object.fromEntries(pairs.filter(([k, v]) => k && !FIXED.includes(k) && ID.test(v ?? '')));
  };
  // Keep decoded thumbnail references across page changes. Never persist preview URLs.
  const economy=Locker.prefs.battery||!!navigator.connection?.saveData||['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType)||navigator.deviceMemory<=2;
  const hotImages=new Map();
  function thumbnail(pic,url){
    pic.decoding='async';
    pic.fetchPriority='low';
    const cached=hotImages.get(url);
    if(cached)hotImages.delete(url);
    const keep=()=>{
      if(!pic.naturalWidth)return;
      const retained=pic.cloneNode(false);
      retained.loading='eager';
      hotImages.set(url,retained);
      if(hotImages.size>(economy?16:72))hotImages.delete(hotImages.keys().next().value);
    };
    if(cached)hotImages.set(url,cached);
    else pic.addEventListener('load',keep,{once:true});
    if(cached)pic.loading='eager';
    pic.src=cached?.src||url;
  }
  img.fetchPriority='high';
  const lookWith = changes => {
    const url = new URL(saved);
    if(economy)url.searchParams.set("scale","1");
    for (const [k, v] of Object.entries(changes)) url.searchParams.set(k, v);
    return url;
  };
  const hop = () => {
    if (Locker.motion.full()) Locker.motion.play(document.getElementById('hop'),
      [{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.04)' }, { transform: 'scale(1.03, .97)' }, { transform: 'none' }],
      240);
  };
  let timer;
  let onEdit=()=>{},previewTimer;
  const update = () => {
    onEdit();
    const changes = typed(), changed = Object.keys(changes).length > 0;
    const target = lookWith(changes);
    target.searchParams.set('rotation', rotation);
    const url = target.href;
    title.textContent = changed ? 'Preview' : 'Your Bitmoji now';
    hint.textContent = changed ? 'Not saved yet.' : '';
    document.getElementById('undo').hidden = !changed;
    if (img.src !== url) {stopSpin();img.classList.add('pending');img.src = url;
      clearTimeout(previewTimer);
      previewTimer=setTimeout(()=>{
        if(img.src!==url||img.complete)return;
        stopSpin();img.classList.remove('pending');hint.textContent='Preview delayed. Tap Retry.';
        retry.hidden=false;
      },12000);
    }
  };
  const retry=Locker.button('Retry',()=>{retry.hidden=true;img.removeAttribute('src');update();},'refRetry');
  retry.hidden=!(img.complete&&!img.naturalWidth);
  for(const event of ['load','error'])img.addEventListener(event,()=>{clearTimeout(previewTimer);retry.hidden=event==='load';});
  form.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(update, 400); });
  for(const event of ['load','error'])img.addEventListener(event,()=>img.classList.remove('pending'));
  img.addEventListener('error', () => { hint.textContent = 'No picture for that combination. Try another ID.'; });
  img.addEventListener('load', () => { if (/^(No picture|Preview delayed)/.test(hint.textContent)) hint.textContent = Object.keys(typed()).length ? 'Not saved yet.' : ''; });

  // Drag, swipe or press the buttons to spin.
  const stage = document.getElementById('stage'), figure = document.getElementById('figure');
  const spin=Locker.button('▶',()=>spinning?stopSpin():startSpin());
  spin.id='spin';spin.title='Rotate once';spin.setAttribute('aria-label','Rotate once');
  document.getElementById('right').before(spin);
  let spinning=false,spinTimer,steps=0;
  function stopSpin(){
    clearTimeout(spinTimer);spinning=false;spin.textContent='▶';
    spin.setAttribute('aria-label','Rotate once');spin.title='Rotate once';
  }
  function advance(){
    if(!spinning||document.hidden||!Locker.motion.full()||steps>=TURNS)return stopSpin();
    steps++;rotation=(rotation+1)%TURNS;
    const target=lookWith(typed());target.searchParams.set('rotation',rotation);
    img.src=target.href;
    spinTimer=setTimeout(stopSpin,6500);
  }
  function startSpin(){
    if(!Locker.motion.full())return Locker.tell('Choose Smooth or Cinematic motion to spin.');
    steps=0;spinning=true;spin.textContent='Ⅱ';spin.title='Stop rotation';spin.setAttribute('aria-label','Stop rotation');advance();
  }
  img.addEventListener('load',()=>{
    if(!spinning)return;
    clearTimeout(spinTimer);spinTimer=setTimeout(advance,320);
  });
  img.addEventListener('error',stopSpin);
  document.addEventListener('visibilitychange',stopSpin);
  document.addEventListener('locker-motion-stop',stopSpin);
  const turn = step => {stopSpin(); rotation = (rotation + step + TURNS) % TURNS; update(); };
  document.querySelector('.turn').hidden = false;
  document.getElementById('left').addEventListener('click', () => turn(-1));
  document.getElementById('right').addEventListener('click', () => turn(1));
  let from = null;
  stage.addEventListener('pointerdown', e => { from = e.clientX; stage.setPointerCapture(e.pointerId); });
  for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, () => { from = null; });
  // The figure leans towards the pointer.
  stage.addEventListener('pointermove', e => {
    if (from !== null && Math.abs(e.clientX - from) > 35) { turn(e.clientX > from ? 1 : -1); from = e.clientX; }
    if (!Locker.motion.full()) return;
    const box = stage.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - .5, y = (e.clientY - box.top) / box.height - .5;
    figure.style.transform = `perspective(700px) rotateY(${x * 16}deg) rotateX(${y * -8}deg)`;
  });
  stage.addEventListener('pointerleave', () => { figure.style.transform = ''; });

  document.getElementById('undo').addEventListener('click', () => {
    form.reset();
    // reset() goes back to what the page loaded with, which may include a draft.
    for (const input of form.querySelectorAll('input:not([type=hidden])')) input.value = '';
    for (const tile of document.querySelectorAll('.tile.on')) tile.classList.remove('on');
    update();
    hop();
  });
  // Enter in the name box saves the look, not the avatar.
  const nameBox = document.getElementById('look-name');
  if (nameBox) nameBox.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); form.requestSubmit(document.getElementById('keep')); }
  });
  if (Object.keys(typed()).length) update();

  const dataTag = document.getElementById('catalog');
  if (!dataTag) return;
  const { known, confirmed, current, discovered = {}, legacyHair, styleKey } = JSON.parse(dataTag.textContent);
  const $ = id => document.getElementById(id);
  const PAGE = 24;
  const HEAD = /^(hair|hat|glasses|beard|brow|eye|ear|nose|mouth|jaw|face|cheek|lipstick|blush|pupil|skin)/;
  const label = k => k[0].toUpperCase() + k.slice(1).replace(/_/g, ' ');
  // One tidy menu. Colour slots such as top_tone2 are not categories of their own.
  const CLOTHES = ['outfit', 'top', 'bottom', 'footwear', 'outerwear', 'sock'];
  const baseCatalog={...known};
  // Keep scanner records intact for research. Never promote an imported ID just because it exists.
  const reviewKey='review-v1-'+styleKey;
  const review=Locker.read(reviewKey,{})||{},failedHere=new Set();
  const wornHere=(k,n)=>current[k]===n||!!confirmed[k]?.includes(n);
  function eligible(k,n){
    const t=k+':'+n;
    if(n===-1)return true;
    if(review[t]==='hide'||failedHere.has(t))return false;
    if(review[t]==='keep'||current[k]===n)return true;
    if(t==='outfit:1018757')return false; // reported placeholder, reversible in review
    return wornHere(k,n)||(!review.strict&&!!baseCatalog[k]?.includes(n));
  }
  function decide(t,state){
    if(state===undefined)delete review[t];else review[t]=state;
    Locker.write(reviewKey,review);
    if(Locker.read(reviewKey,{})[t]===state)location.reload();
    else Locker.tell('Could not save review on this device.');
  }
  for(const [k,ids] of Object.entries(discovered))discovered[k]=ids.filter(n=>eligible(k,n));
  for(const [k,ids] of Object.entries(confirmed))confirmed[k]=ids.filter(n=>eligible(k,n));
  for(const k of new Set([...Object.keys(known),...Object.keys(discovered)])){
    known[k]=[...new Set([...(discovered[k]||[]),...(known[k]||[]),...(confirmed[k]||[])])].filter(n=>eligible(k,n));
  }
  for(const [t,state] of Object.entries(review)){
    if(state!=='keep')continue;
    const [k,id]=t.split(':');
    if(Array.isArray(known[k])&&!known[k].includes(+id))known[k].push(+id);
  }
  const found = $('discoveries');
  let onlyNew = false;
  known.outfit ||= [];
  const listed = Object.keys(known);
  const explore = Object.keys(current).filter(k => !listed.includes(k) && !/_tone[0-9]*$/.test(k));
  const groups = { Clothes: [], 'Hair and accessories': [], Face: [], Body: [], Colours: [] };
  for (const k of [...listed, ...explore]) {
    const group = k.endsWith('_tone') ? 'Colours'
      : CLOTHES.includes(k) || explore.includes(k) ? 'Clothes'
      : /^(hair|hat|glasses|beard)$/.test(k) ? 'Hair and accessories'
      : /^(body|breast|face_proportion)$/.test(k) ? 'Body' : 'Face';
    groups[group].push(k);
  }
  const rank = k => (CLOTHES.indexOf(k) + 1) || 99;
  groups.Clothes.sort((a, b) => rank(a) - rank(b));
  for (const [name, keys] of Object.entries(groups)) {
    if (!keys.length) continue;
    const group = document.createElement('optgroup');
    group.label = name;
    group.append(...keys.map(k => new Option(label(k), k)));
    $('category').append(group);
  }

  // Colour pickers for the chosen piece of clothing.
  const showColours = key => {
    const slots = Object.keys(current).filter(k => k.startsWith(key + '_tone'))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    $('colours').hidden = !slots.length;
    $('wells').replaceChildren(...slots.map((slot, i) => {
      const well = document.createElement('input');
      well.type = 'color';
      well.title = well.ariaLabel = `${label(key)} colour ${i + 1}`;
      const now = Number(typed()[slot] ?? current[slot]);
      well.value = '#' + (now & 0xffffff).toString(16).padStart(6, '0');
      well.addEventListener('change', () => { choose(slot, parseInt(well.value.slice(1), 16)); show(); });
      const palette=el('span','refPalette');
      palette.append(well);
      if(i===0)for(const hex of ['17171a','f3eee3','778da9','c52a53','57836b']){
        const swatch=button('',()=>{choose(slot,parseInt(hex,16));show();});
        swatch.title=label(slot)+' #'+hex;swatch.setAttribute('aria-label',swatch.title);
        swatch.style.background='#'+hex;palette.append(swatch);
      }
      return palette;
    }));
  };
  let page = 0;

  const choose = (key, id, quiet) => {
    if(locked.has(key)||locked.has(key.replace(/_tone\d*$/,''))||
       (locked.has('outfit')&&Number(typed().outfit??current.outfit)>=0&&/^(top|bottom|footwear|outerwear|sock)(_tone\d*)?$/.test(key)))return tell('Unlock the layer first.');
    if(key==='outfit' && Number(id)>=0){
      replace(outfitChanges(typed(),Number(id)));
      if(!quiet)hop();
      return;
    }
    const input = form.querySelector(`input[name="${key}"]`);
    if (input) input.value = id;
    else {
      const rest = form.elements.other.value.split(/[\s,&]+/).filter(p => p && !p.toLowerCase().startsWith(key + '='));
      form.elements.other.value = [...rest, `${key}=${id}`].join(' ');
    }
    update();
    if (!quiet) {
      hop();
    }
  };

  const pageLists=new Map();
  let lastGrid;
  const show = () => {
    if($('picker').hidden)return;
    const key = $('category').value;
    const fresh = discovered[key] || [];
    const list = onlyNew ? fresh : known[key] || [];
    const freshSet = new Set(fresh);
    found.textContent = 'Discoveries ('+fresh.length+')';
    found.setAttribute('aria-pressed',String(onlyNew));
    found.style.borderColor = onlyNew ? 'white' : '';
    const tone = key.endsWith('_tone');
    $('range').hidden = !!list;
    showColours(key);
    markChip();
    const worn = confirmed[key] ?? [];
    const cacheKey=key+onlyNew;
    if(!pageLists.has(cacheKey))pageLists.set(cacheKey,[...new Set([...(onlyNew?[]:worn),...list])]);
    const all=pageLists.get(cacheKey);
    const total=all.length;
    page=Math.min(page,Math.max(0,Math.ceil(total/PAGE)-1));
    const ids=all.slice(page*PAGE,(page+1)*PAGE).filter(n=>eligible(key,n));
    $('prev').disabled = page === 0;
    $('next').disabled = (page + 1) * PAGE >= total;
    const changes=typed();
    const signature=JSON.stringify([key,onlyNew,ids,changes,prefs.hide]);
    if(lastGrid===signature&&$('tiles').childElementCount)return;
    lastGrid=signature;
    let failed = 0;
    const base = !total?'No matching items. See Discover → Rare Archive for unverified IDs.':
      (onlyNew?'Reviewed discoveries':'Wardrobe')+' · ✓ Worn · '+total+' items';
    $('picker-info').textContent = base;
    $('tiles').replaceChildren(...ids.map(id => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      let pic;
      if (tone) {
        pic = document.createElement('span');
        pic.className = 'swatch';
        pic.style.background = id < 0 ? 'transparent' : '#' + (id & 0xffffff).toString(16).padStart(6, '0');
      } else {
        const url = lookWith({ ...changes, [key]: id });
        if (HEAD.test(key)) url.pathname = url.pathname.replace(/body$/, 'head');
        url.searchParams.set('scale', 1);
        pic = document.createElement('img');
        pic.loading = 'lazy';pic.decoding='async';
        pic.alt = '';
        pic.addEventListener('error', () => {
          failedHere.add(key+':'+id);
          if(!tile.isConnected)return;
          tile.closest('.cell')?.remove();
          $('picker-info').textContent = `${base} Hidden ${++failed} with no picture.`;
        });
        thumbnail(pic,url.href);
      }
      tile.append(pic, `${freshSet.has(id) ? '◆ ' : ''}${id === -1 ? 'None' : id}${worn.includes(id) ? ' ✓' : ''}`);
      tile.addEventListener('click', () => {
        choose(key, id);
      });
      return decorate(tile,key,id);
    }));
  };

  const reset = () => {
    page = 0;
    $('tiles').scrollLeft = 0;
    const key = $('category').value;
    if(prefs.portrait!==false && /^(hat|hair|glasses|beard)$/.test(key))portrait();else frame();

    show();
  };
  // Quick buttons for the categories people change most.
  const QUICK = [['hat', 'Hats'], ['hair', 'Hair'], ['top', 'Tops'], ['bottom', 'Bottoms'], ['footwear', 'Shoes'], ['outerwear', 'Coats'], ['glasses', 'Glasses'], ['outfit', 'Outfits']];
  const offered = new Set(Object.values(groups).flat());
  const chips = QUICK.filter(([key]) => offered.has(key)).map(([key, text]) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.textContent = text;
    chip.dataset.key = key;
    chip.addEventListener('click', () => { if(key==='outfit')return route('#outfits'); $('category').value = key; reset(); });
    return chip;
  });
  $('chips').append(...chips);
  const markChip = () => {
    for (const chip of chips) chip.setAttribute('aria-pressed', chip.dataset.key === $('category').value);
  };

  // A random outfit, sometimes with a hat. Hair and face are left alone.
  // Tops, bottoms and shoes have no public ID list, so whole outfits are used.
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const real = key => (known[key] ?? []).filter(id => id >= 0 && eligible(key,id));
  $('surprise').hidden = !real('outfit').length;
  $('surprise').addEventListener('click', () => {
    let changes=typed();
    if(!['outfit','top','bottom','footwear','outerwear','sock'].some(k=>locked.has(k))){
      const alternatives=real('outfit').filter(id=>id!==Number(changes.outfit??current.outfit));
      if(alternatives.length)changes=outfitChanges(changes,pick(alternatives));
    }
    if (!locked.has('hat') && real('hat').length) changes.hat=Math.random() < .5 ? -1 : pick(real('hat'));
    replace(changes);
    hop();
  });

  // One delegated handler for every category in the local finds index.
  $('finds')?.addEventListener('click', e => {
    const button = e.target.closest('button[data-find]');
    if (!button) return;
    choose(button.dataset.find, Number(button.value));
  });

  $('category').addEventListener('change', reset);
  if (offered.has('hat')) $('category').value = 'hat';
  $('start').addEventListener('change', () => { page = 0; show(); });
  $('prev').addEventListener('click', () => { page--; $('tiles').scrollLeft = 0; show(); });
  $('next').addEventListener('click', () => { page++; $('tiles').scrollLeft = 0; show(); });
  found.addEventListener('click', () => { onlyNew = !onlyNew; reset(); });
  const {el,button,read,write,tell,prefs,dialog,open,copy,download}=Locker;
  const look=document.querySelector('.look'), panel=document.querySelector('.bench .panel');
  const favorites=new Set(read('favourites',[]));
  let recent=read('recent',[]), folders=read('folders',[]), mode='all', folder=null;
  const locked=new Set();
  const previous=[],future=[];
  let lastState='{}',restoring=false;
  const words=key=>label(key).replaceAll('_',' ');
  const allowed=new Set([...offered,...Object.keys(current)].filter(k=>/^[a-z][a-z0-9_]*$/.test(k)&&!FIXED.includes(k)));
  function remember(){
    const next=JSON.stringify(typed());
    if(next===lastState)return;
    if(!restoring){previous.push(lastState);previous.splice(0,Math.max(0,previous.length-60));future.length=0;}
    const prior=JSON.parse(lastState);
    if(!restoring){
      const picks=Object.entries(JSON.parse(next)).filter(([k,v])=>v>=0&&v!==prior[k]&&!/_tone\d*$/.test(k)).map(([k,v])=>tag(k,v));
      if(picks.length){recent=[...new Set([...picks,...recent])].slice(0,60);write('recent',recent);}
    }
    lastState=next;
    const values={...current,...typed()};
    for(const tile of document.querySelectorAll('[data-item]')){
      const [key,id]=tile.dataset.item.split(':');
      tile.classList.toggle('on',Number(values[key])===Number(id));
    }
    if(prefs.draft!==false)write('draft',{base:saved.split('?')[1],value:typed()});
    undoBtn.disabled=!previous.length;redoBtn.disabled=!future.length;
    look.classList.toggle('edited',next!=='{}');
  }
  function replace(changes){
    if(!restoring){
      const safe=lockedDraft(changes,typed(),current,locked);
      if(JSON.stringify(safe)!==JSON.stringify(changes))tell('Locked layers kept');
      changes=safe;
    }
    const pairs=Object.entries(changes);
    if(pairs.some(([k,v])=>!allowed.has(k)||!ID.test(String(v))||!Number.isSafeInteger(Number(v))))return tell('This look contains unsupported fields.');
    for(const input of form.querySelectorAll('input:not([type=hidden])'))input.value='';
    const other=[];
    for(const [key,value] of pairs){
      const input=form.querySelector('input[name="'+key+'"]');
      if(input)input.value=value;
      else other.push(key+'='+value);
    }
    form.elements.other.value=other.join(' ');
    update();show();
  }
  function travel(from,to){
    if(!from.length)return;
    to.push(lastState);restoring=true;replace(JSON.parse(from.pop()));restoring=false;
  }
  const undoBtn=button('Undo',()=>travel(previous,future)),redoBtn=button('Redo',()=>travel(future,previous));
  undoBtn.disabled=redoBtn.disabled=true;
  const rack=el('div','rack'), bar=el('div','tools'), grid=el('div','tiles');
  const field=el('input');field.placeholder='Search categories, IDs, notes or tags';field.type='search';field.setAttribute('aria-label',field.placeholder);
  const more=button('Next results',()=>{grid.scrollTop+=grid.clientHeight;});
  const heading=el('h2','','Favourites');
  rack.append(heading,bar,grid,more);rack.hidden=true;
  panel.prepend(rack);
  $('fallback').hidden=true;
  $('picker').querySelector('.intro').replaceWith(field);
  const tag=(k,id)=>k+':'+id;
  const pool=[];
  for(const key of offered){
    if(!allowed.has(key))continue;
    for(const id of new Set([...(known[key]||[]),...(confirmed[key]||[]),current[key]]))
      if(Number.isInteger(id)&&id>=0)pool.push(tag(key,id));
  }
  for(const [id] of outfitGallery)if(eligible('outfit',id)&&!pool.includes(tag('outfit',id)))pool.push(tag('outfit',id));
  function thumb(key,id){
    const pic=el('img');pic.loading='lazy';pic.decoding='async';pic.alt='';pic.draggable=false;
    const url=lookWith({...typed(),[key]:id});
    if(HEAD.test(key))url.pathname=url.pathname.replace(/body$/,'head');
    url.searchParams.set('scale',1);
    thumbnail(pic,url.href);
    pic.onerror=()=>{pic.alt='Preview unavailable';failedHere.add(key+':'+id);pic.closest('.cell')?.remove();};
    return pic;
  }
  function toggle(key,id){
    const t=tag(key,id);
    if(favorites.has(t))favorites.delete(t);else favorites.add(t);
    write('favourites',[...favorites]);tell(favorites.has(t)?'Added to favourites':'Removed from favourites');
    for(const b of document.querySelectorAll('[data-star]'))if(b.dataset.star===t){
      b.setAttribute("aria-pressed",String(favorites.has(t)));b.textContent=favorites.has(t)?'♥':'♡';Locker.motion.play(b,[{scale:1},{scale:1.32},{scale:1}],300);
    }
    if(mode==='stars')renderLibrary();
  }
  function inspect(key,id){
    const box=open(words(key)+' #'+id);
    dialog.classList.remove('refFull');
    const tools=el('div','tools');
    const t=tag(key,id);
    const origin=(discovered[key]||[]).includes(id)?'Discovery':(confirmed[key]||[]).includes(id)?'Previously worn':'Wardrobe';
    studio.annotate(box,key,id);
    const pic=thumb(key,id),focus=button('Full screen',()=>{
      const active=dialog.classList.toggle('refFull');
      focus.textContent=active?'Exit full screen':'Full screen';
      if(active){const u=lookWith({...typed(),[key]:id});pic.src=u.href;}
    });
    dialog.addEventListener('close',()=>dialog.classList.remove('refFull'),{once:true});
    box.append(pic,focus,el('p','sub',origin),tools);
    tools.append(button('Try on',()=>{dialog.close();choose(key,id);}),button('Copy ID',()=>copy(id)),button(favorites.has(t)?'Unfavourite':'Favourite',()=>{toggle(key,id);dialog.close();}));
    if(id>=0){
      const hide=button('Hide item',()=>decide(t,'hide'));
      const keep=button('Approve preview',()=>decide(t,'keep'));
      keep.disabled=true;
      pic.addEventListener('load',()=>keep.disabled=false);
      pic.addEventListener('error',()=>keep.disabled=true);
      tools.append(hide,keep);
      box.append(el('p','sub','Review applies to this style on this device. Changes reload the editor. A preview cannot confirm a save.'));
    }
    studio.personal.actions(box,key,id);
    const add=button('New folder',()=>{
      const name=prompt('Folder name')?.trim().slice(0,36);
      if(name){folders.push({name,ids:[t]});write('folders',folders);inspect(key,id);}
    });
    box.append(el('h3','','Folders'),add);
    for(const f of folders)box.append(button((f.ids.includes(t)?'− ':'+ ')+f.name,()=>{
      if(f.ids.includes(t))f.ids=f.ids.filter(x=>x!==t);else f.ids.push(t);
      write('folders',folders);if(mode==='folder')renderLibrary();inspect(key,id);
    }));
  }
  function decorate(tile,key,id){
    tile.dataset.item=tag(key,id);
    tile.classList.toggle('on',Number(typed()[key]??current[key])===id);
    studio.bind(tile,key,id);
    tile.oncontextmenu=e=>{e.preventDefault();inspect(key,id);};
    tile.ondblclick=()=>inspect(key,id);
    tile.title=words(key)+' #'+id+' · Hold for details';
    const cell=el('div','cell');
    cell.append(tile);
    if(id>=0){
      const star=button(favorites.has(tag(key,id))?'♥':'♡',()=>toggle(key,id),'star');
      star.dataset.star=tag(key,id);star.setAttribute("aria-pressed",String(favorites.has(star.dataset.star)));star.setAttribute('aria-label','Toggle favourite '+key+' '+id);
      const info=button('•••',()=>inspect(key,id),'info');info.setAttribute('aria-label','Inspect '+key+' '+id);
      cell.append(star,info);
    }
    return cell;
  }
  const quality=el('details'),reviewTools=el('div','tools');
  quality.append(el('summary','','Item review · '+(review.strict?'Worn & approved':'Style catalogue')),reviewTools);
  reviewTools.append(button(review.strict?'Use style catalogue':'Only worn & approved',()=>decide('strict',!review.strict)),
    button('Review discoveries',()=>route('#archive')),button('Retry previews',()=>location.reload()));
  quality.append(el('p','sub','Unverified imports stay in the archive. Use ••• to hide a blank item. Filters reload the editor.'));
  for(const t of new Set(['outfit:1018757',...Object.keys(review)])){
    if(t==='strict')continue;
    const [k,n]=t.split(':');
    const row=el('div','tools');
    row.append(button((review[t]==='keep'?'Approved ':'Hidden ')+k+' #'+n,()=>inspect(k,+n)));
    if(review[t])row.append(button('Reset',()=>decide(t,undefined)));
    quality.append(row);
  }
  // Only compare the selected page. A matching image can also mean another layer
  // hides the item, so keep these results temporary and never change saved IDs.
  const auditStatus=el('p','sub');auditStatus.setAttribute('role','status');
  const checkPage=button('Check this page for blank items',async()=>{
    const key=$('category').value,view=lastGrid;
    if(!wearSlot(key))return auditStatus.textContent='Choose clothing or accessories first.';
    const tiles=[...$('tiles').querySelectorAll('.tile[data-item]')];
    const sample=async id=>{
      const url=lookWith({...typed(),[key]:id});
      url.searchParams.set('scale',1);
      return readSample(url.href,AbortSignal.timeout(6000));
    };
    checkPage.disabled=true;
    let checked=0,hidden=0,unknown=0;
    try{
      auditStatus.textContent='Reading comparison preview…';
      const none=await sample(-1);
      if(!none.some((n,i)=>i%4===3&&n))throw Error();
      for(const tile of tiles){
        if(view!==lastGrid||$('picker').hidden||!quality.open)return auditStatus.textContent='Check stopped. Run again on the new page.';
        const id=Number(tile.dataset.item.split(':')[1]);
        if(id<0||wornHere(key,id)||review[tile.dataset.item]==='keep')continue;
        try{
          const bytes=await sample(id);
          if(view!==lastGrid||!tile.isConnected)continue;
          if(!bytes.some((n,i)=>i%4===3&&n)||bytes.every((n,i)=>n===none[i])){
            failedHere.add(tile.dataset.item);tile.closest('.cell')?.remove();hidden++;
          }
          checked++;
        }catch{unknown++;if(unknown>=3)break;}
        auditStatus.textContent=checked+' checked · '+hidden+' hidden';
      }
      auditStatus.textContent=checked+' checked · '+hidden+' blank or unchanged previews hidden until reload. Worn and approved items skipped.'+(unknown?' Some previews could not be read.':'');
    }catch{auditStatus.textContent='Comparison unavailable. No items removed.';}
    finally{checkPage.disabled=false;}
  });
  quality.append(checkPage,auditStatus);
  $('picker-info').after(quality);
  const outfitNames=new Map(outfitGallery.map(([id,name])=>['outfit:'+id,name.toLowerCase()]));
  let indexedPool,searchRows,lastQuery,lastMatches;
  const matchPool=q=>{
    const items=studio.itemPool(pool),query=q.toLowerCase().replace('#','').trim();
    if(indexedPool!==items){
      indexedPool=items;lastQuery=null;
      searchRows=items.map(x=>x.replaceAll('_',' ').replace(':',' ')+' '+studio.searchText(x)+' '+(outfitNames.get(x)||''));
    }
    if(query===lastQuery)return lastMatches;
    const terms=query.split(/\s+/);
    lastQuery=query;
    return lastMatches=items.filter((_,i)=>terms.every(term=>searchRows[i].includes(term)));
  };
  Locker.search=(list,q)=>{
    for(const t of matchPool(q).slice(0,40)){
      const [k,v]=t.split(':');list.append(button(words(k)+' · '+v,()=>inspect(k,Number(v))));
    }
  };
  function renderLibrary(){
    const items=mode==='folder'?folder.ids:mode==='stars'?[...favorites].reverse():mode==='recent'?recent:mode==='worn'?Object.entries(confirmed).flatMap(([k,ids])=>allowed.has(k)?ids.filter(id=>id>=0).map(id=>tag(k,id)):[]):matchPool(field.value);
    grid.replaceChildren();grid.onscroll=null;grid.scrollTop=0;
    const virtual=items.length>36;
    grid.classList.toggle('refViewport',virtual);more.hidden=!virtual;
    const space=el('div','refSpace'),windowGrid=el('div','refWindow');
    if(virtual){space.append(windowGrid);grid.append(space);grid.tabIndex=0;}
    else grid.removeAttribute('tabindex');
    let prior='',queued=false;
    function paint(){
      queued=false;
      if(virtual&&space.parentElement!==grid)return;
      const size=prefs.size==='large'?155:prefs.size==='small'||prefs.compact?89:112;
      const w=tileWindow(items.length,grid.clientWidth,grid.clientHeight,grid.scrollTop,size);
      if(virtual)more.disabled=grid.scrollTop+grid.clientHeight>=w.total-2;
      const signature=w.first+'-'+w.last+'-'+w.columns;
      if(signature===prior)return;prior=signature;
      if(virtual){
        space.style.height=w.total+'px';windowGrid.style.top=w.offset+'px';
        windowGrid.style.gridTemplateColumns='repeat('+w.columns+',minmax(0,1fr))';
        windowGrid.style.gridAutoRows=(w.step-8)+'px';
        windowGrid.replaceChildren();
      }
      for(const t of virtual?items.slice(w.first,w.last):items){
        const [key,v]=t.split(':');if(!allowed.has(key)||!eligible(key,+v))continue;
        const id=Number(v),tile=button('',()=>choose(key,id),'tile');
        tile.append(thumb(key,id),words(key)+' · '+id);(virtual?windowGrid:grid).append(decorate(tile,key,id));
      }
    }
    grid.observer?.disconnect();
    if(virtual){
      grid.onscroll=()=>{if(!queued){queued=true;requestAnimationFrame(paint);}};
      if(typeof ResizeObserver==='function'){grid.observer=new ResizeObserver(paint);grid.observer.observe(grid);}
    }
    paint();
    heading.title=items.length+' items';
    if(!items.length)grid.append(el('p','empty',mode==='stars'?'Tap a heart on any item to save it here.':'No matching items yet.'));
  }
  function library(next,f){
    mode=next;folder=f;
    heading.textContent=f?.name||({stars:'Favourites',recent:'Recently viewed',search:'Search results',worn:'Previously worn'})[mode];
    rack.hidden=false;
    bar.replaceChildren(button('Wardrobe',()=>route('#picker')),button('Stars',()=>library('stars')),button('Recent',()=>library('recent')),button('Worn',()=>library('worn')));
    for(const group of folders)bar.append(button(group.name,()=>library('folder',group)));
    if(f)bar.append(button('Delete folder',()=>{if(confirm('Delete this folder?')){folders=folders.filter(x=>x!==f);write('folders',folders);library('stars');}}));
    if(mode==='search'&&field.parentElement!==rack)rack.insertBefore(field,bar);
    $('picker').hidden=true;renderLibrary();
  }
  const suggestions=el('datalist');suggestions.id='lockerSuggestions';
  field.setAttribute('list',suggestions.id);
  for(const term of new Set([...offered,...outfitNames.values()])){
    const option=el('option');option.value=term.replaceAll('_',' ');suggestions.append(option);
  }
  panel.append(suggestions);
  let searchTimer;
  field.oninput=()=>{
    clearTimeout(searchTimer);
    if(!field.value){route('#picker');field.focus();return;}
    searchTimer=setTimeout(async()=>{
      const q=field.value;
      if(!q||($('picker').hidden&&rack.hidden))return;
      const focused=document.activeElement===field;
      library('search');if(focused)field.focus();
      const initial=indexedPool;
      await studio.loadIndex();
      if(mode!=='search'||studio.itemPool(pool)===initial)return;
      if(field.value!==q||($('picker').hidden&&rack.hidden))return;
      const focus=document.activeElement===field;
      library('search');if(focus)field.focus();
    },140);
  };
  const camera=el('div','camera'), turnBar=document.querySelector('.turn');
  let zoom=1,panX=0,panY=0,pan=false,origin;
  function frame(scale=1,x=0,y=0){
    zoom=Math.max(.7,Math.min(3,scale));panX=x;panY=y;
    img.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')';
    img.style.transformOrigin='50% 10%';
  }
  const portrait=()=>frame(2.25);
  const compare=installCollection({history:()=>previous.slice().reverse(),Locker,saved,lookWith,typed,replace,current,allowed,words});
  async function png(){
    try{
      const res=await fetch(img.src,{credentials:'omit'});
      if(!res.ok)throw Error();
      const blob=await res.blob();
      if(blob.type!=='image/png')throw Error();
      download('locker-look.png',blob);
    }catch{tell('PNG download unavailable. Open the original preview below.');const a=el('a','filter','Open original preview');a.href=img.src;a.target='_blank';a.rel='noreferrer';open('Export').append(a);}
  }
  function cameraMenu(){
    const box=open('Camera'), tools=el('div','tools');box.append(tools);
    for(const [name,fn] of [['Full body',()=>frame()],['Portrait',portrait],['Zoom in',()=>frame(zoom+.25,panX,panY)],['Zoom out',()=>frame(zoom-.25,panX,panY)],[pan?'Rotate on drag':'Move on drag',()=>pan=!pan],['Fullscreen',()=>look.classList.toggle('expanded')],['Compare',compare],['Save PNG',png]])
      tools.append(button(name,()=>{dialog.close();fn();}));
  }
  camera.append(undoBtn,redoBtn,button('Compare',compare),button('Camera',cameraMenu));
  look.insertBefore(camera,turnBar);
  const fingers=new Map();
  let stretch=0,startScale=1;
  const gap=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y);};
  stage.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch')return;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size===2){
      stretch=Math.max(1,gap());startScale=zoom;
      from=origin=null;stage.setPointerCapture(e.pointerId);e.stopImmediatePropagation();
    }
  },true);
  stage.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId))return;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size>=2){e.stopImmediatePropagation();frame(startScale*gap()/stretch,panX,panY);}
  },true);
  for(const t of ['pointercancel','pointerup','lostpointercapture'])stage.addEventListener(t,e=>fingers.delete(e.pointerId));
  stage.addEventListener('pointerdown',e=>{if(pan||zoom>1){origin=[e.clientX-panX,e.clientY-panY];stage.setPointerCapture(e.pointerId);e.stopImmediatePropagation();}},true);
  stage.addEventListener('pointermove',e=>{if(pan||zoom>1){e.stopImmediatePropagation();if(origin)frame(zoom,e.clientX-origin[0],e.clientY-origin[1]);}},true);
  for(const name of ['pointerup','pointercancel'])stage.addEventListener(name,()=>origin=null);
  stage.onwheel=e=>{if(e.ctrlKey)return;if(look.classList.contains('expanded')){e.preventDefault();frame(zoom-Math.sign(e.deltaY)*.1,panX,panY);}};
  const equipped=el('section','equipped');panel.prepend(equipped);
  const removedLayers=new Map();
  function builder(){
    equipped.replaceChildren(el('h2','','Outfit builder'),el('p','sub','Lock items to keep them during shuffle.'));
    const values={...current,...typed()};
    const layers=['outfit','outerwear','top','bottom','sock','footwear','hat','glasses','earring','bag','necklace','watch','bracelet','belt','ring'];
    for(const key of layers){
      if(!allowed.has(key))continue;
      const id=Number(values[key]??-1);
      const row=el('div','sixLayer'),title=el('strong',id<0?'off':'',words(key)+(id<0?' · off':' #'+id));
      row.append(title);
      if(id>=0){
        row.append(button('Details',()=>inspect(key,id)));
        for(const slot of Object.keys(current).filter(k=>k.startsWith(key+'_tone'))){
          const tone=el('input');tone.type='color';tone.title=words(slot);tone.setAttribute('aria-label',tone.title);
          tone.value='#'+(Number(values[slot])&0xffffff).toString(16).padStart(6,'0');
          tone.onchange=()=>choose(slot,parseInt(tone.value.slice(1),16));row.append(tone);
        }
      }
      if(key==='outfit'||[...$('category').options].some(o=>o.value===key))row.append(button('Browse',()=>{
        if(key==='outfit')return route('#outfits');
        route('#picker');$('category').value=key;onlyNew=false;reset();
      }));
      const prior=removedLayers.get(key)??current[key];
      if(id>=0||prior>=0)row.append(button(id>=0?'Hide':'Restore',()=>{
        if(id>=0)removedLayers.set(key,id);
        choose(key,id>=0?-1:prior);
      }));
      row.append(button(locked.has(key)?'Unlock':'Lock',()=>{if(locked.has(key))locked.delete(key);else locked.add(key);builder();}));
      equipped.append(row);
    }
    for(const [key,id] of Object.entries(values)){
      if(layers.includes(key))continue;
      if(!allowed.has(key)||/_tone/.test(key)||Number(id)<0)continue;
      const row=el('div','part');
      row.append(button(words(key)+'  #'+id,()=>{route('#picker');$('category').value=key;reset();}),button('Copy',()=>copy(id)),button(locked.has(key)?'Unlock':'Lock',()=>{if(locked.has(key))locked.delete(key);else locked.add(key);builder();}));
      if(/^(hat|glasses|outerwear|earring|necklace|bag|watch|bracelet|belt|ring|accessory)$/.test(key))row.append(button('Remove',()=>choose(key,-1)));
      equipped.append(row);
    }
  }
  const share=el('div','tools');
  share.append(button('Copy fit code',()=>{
    const entries=Object.entries({...current,...typed()}).filter(([k])=>allowed.has(k));
    copy('L2.'+btoa(JSON.stringify(Object.fromEntries(entries))));
  }),button('Load fit code',()=>{
    try{
      const code=prompt('Paste a LOCKER fit code');if(!code)return;
      if(!code.startsWith('L2.')||code.length>16000)throw Error();
      const values=JSON.parse(atob(code.slice(3)));
      if(!values||Array.isArray(values)||typeof values!=='object'||!Object.keys(values).length)throw Error();
      replace(values);
    }catch{tell('Invalid fit code.');}
  }));
  $('looks').prepend(share);
  const outfits=installOutfits({eligible,known,Locker,typed,replace,current,confirmed,lookWith,route,styleKey});
  panel.prepend(outfits.box);

  const sections={outfits:outfits.box,picker:$('picker'),looks:$('looks'),manual:$('manual'),finds:$('finds'),studio:equipped,stars:rack};
  const studio=installStudio({eligible,undoBtn,redoBtn,Locker,legacyHair,baseCatalog:Object.fromEntries(Object.entries(baseCatalog).map(([k,a])=>[k,a.filter(n=>eligible(k,n))])),form,el,button,read,write,tell,open,dialog,download,copy,allowed,lookWith,words,typed,replace,choose,current,locked,look,img,saved,thumb,panel,sections,route,known,discovered,styleKey,frame,inspect,confirmed});
  function route(hash){
    clearTimeout(searchTimer);
    const name=Object.hasOwn(sections,hash.slice(1))?hash.slice(1):'picker';
    if(!hash.startsWith('#try=')&&location.hash!=='#'+name)history.replaceState(null,'','#'+name);
    for(const [key,node] of Object.entries(sections))if(node)node.hidden=key!==name;
    studio.render(name);
    Locker.motion.play(sections[name],[{opacity:.35,translate:'0 10px'},{opacity:1,translate:'0 0'}],260);
    Locker.active(({
      showroom:'Showroom',creators:'Creators',challenge:'Challenge',compatibility:'Compatibility',
      discover:'Discover',history:'Discover',tracker:'Discover',combos:'Discover',timeline:'Timeline',compare:'Compare',smart:'Discover',
      colours:'Mutate',features:'Mutate',experiments:'Mutate',mutation:'Mutate',home:'Home',wishlist:'Wishlist',journal:'Journal',
      studio:'Studio',looks:'Fits',outfits:'Outfits',stars:'Favourites',lab:'Lab',database:'Database',photo:'Photo',backups:'Backups',activity:'Activity'
    })[name]||'Wardrobe');
    mode='all';field.value='';$('picker').querySelector('.heading').after(field);
    if(name==='manual')$('manual').open=true;
    if(name==='outfits')outfits.show();
    if(name==='studio')builder();
    if(name==='stars')library('stars');
    if(name==='picker'){show();field.placeholder='Search name, ID, brand, colour or tag';}
    window.scrollTo(0,0);
  }
  Locker.route=route;
  const grip=button('Resize wardrobe',()=>{
    if(dragged){dragged=false;return;}
    setHeight((prefs.drawer||38)>37?30:49);
  },'grip');
  panel.prepend(grip);
  let press,touch,consumed=false;
  panel.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch')return;
    clearTimeout(press);consumed=false;
    const target=e.target.closest('[data-item]');
    touch={tiles:!!e.target.closest("#tiles"),x:e.clientX,y:e.clientY,swipe:!e.target.closest('input,select,textarea,.arcReel,.showFloor,.reveal,.nightnav,.showStrip,.grip,.tools,.chips,.tiles')};
    if(target)press=setTimeout(()=>{
      const [k,id]=target.dataset.item.split(':');consumed=true;touch=null;
      inspect(k,Number(id));
    },530);
  });
  panel.addEventListener('pointermove',e=>{
    if(touch&&Math.hypot(touch.x-e.clientX,touch.y-e.clientY)>10)clearTimeout(press);
  });
  panel.addEventListener('pointerup',e=>{
    clearTimeout(press);
    if(touch?.tiles&&Math.abs(e.clientY-touch.y)<35&&Math.abs(e.clientX-touch.x)>75){
      const list=chips.filter(c=>c.dataset.key!=='outfit');
      const idx=list.findIndex(c=>c.dataset.key===$('category').value);
      consumed=true;list[(idx+(e.clientX<touch.x?1:-1)+list.length)%list.length]?.click();
    }
    if(touch?.swipe&&Math.abs(e.clientY-touch.y)<35&&Math.abs(e.clientX-touch.x)>90){
      consumed=true;(e.clientX>touch.x?undoBtn:redoBtn).click();
    }
    touch=null;
  });
  panel.addEventListener('pointercancel',()=>{clearTimeout(press);touch=null;});
  panel.addEventListener('contextmenu',e=>{clearTimeout(press);if(consumed){e.stopImmediatePropagation();e.preventDefault();}},true);
  panel.addEventListener('click',e=>{if(consumed&&e.detail){consumed=false;e.stopImmediatePropagation();e.preventDefault();}},true);
  const expand=button('Wide mode',()=>{
    const state=document.body.classList.toggle('arcWide');
    expand.textContent=state?'Split view':'Wide mode';
  },'arcExpand');
  camera.append(expand);
  let startY,dragged=false,initialHeight;
  function setHeight(n){
    prefs.drawer=Math.max(28,Math.min(51,n));document.body.style.setProperty('--height',prefs.drawer+'dvh');write('options',prefs);
  }
  if(prefs.drawer)setHeight(prefs.drawer);
  grip.onpointerdown=e=>{dragged=false;initialHeight=look.offsetHeight;startY=e.clientY;grip.setPointerCapture(e.pointerId);};
  grip.onpointermove=e=>{
    if(!grip.hasPointerCapture(e.pointerId)||Math.abs(e.clientY-startY)<5)return;
    dragged=true;document.body.style.setProperty('--height',(initialHeight+e.clientY-startY)+'px');
  };
  grip.onpointerup=()=>{if(dragged)setHeight(Math.round(look.offsetHeight/innerHeight*100));};
  grip.onpointercancel=()=>setHeight(prefs.drawer||38);
  document.addEventListener('keydown',e=>{
    if(dialog.open||e.target.matches('input,textarea,select,[contenteditable]'))return;
    if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat){
      const shortcut={m:'mutation',h:'home',w:'picker',g:'lab',d:'database',j:'journal'}[e.key.toLowerCase()];
      if(shortcut){e.preventDefault();route('#'+shortcut);return;}
    }
    if(e.key==='/'&&!e.metaKey&&!e.ctrlKey){e.preventDefault();route('#picker');field.focus();return;}
    if(e.key==='Escape'){look.classList.remove('expanded','cinema');document.body.classList.remove('arcWide');expand.textContent='Wide mode';}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')turn(e.key==='ArrowLeft'?-1:1);
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();(e.shiftKey?redoBtn:undoBtn).click();}
  });
  installRefinement({Locker,stage,img,saved,frame,scale:()=>zoom,previous,lookWith,replace,route,inspect,recent:()=>recent,allowed,current,styleKey});
  document.querySelector('.refBar').append(retry);
  let signingOut=false;
  form.addEventListener('submit',e=>{
    if(e.submitter?.hasAttribute('formaction'))return;
    const value=typed(),keys=Object.keys(value);
    if(navigator.onLine===false){e.preventDefault();tell('Offline. Reconnect before saving.');return;}
    const unverified=keys.filter(k=>Number(value[k])>=0&&known[k]?.length&&!known[k].includes(Number(value[k]))&&!confirmed[k]?.includes(Number(value[k])));
    const warning=unverified.length?'Unverified IDs in '+unverified.join(', ')+'. ':!img.naturalWidth?'Preview unavailable. ':'';
    if((warning||keys.length>=5||value.outfit!==undefined)&&!confirm(warning+'Apply '+keys.length+' changes to Bitmoji?')){e.preventDefault();return;}
    if(prefs.draft!==false){
      write('saveDraft',{style:styleKey,time:Date.now(),value});
      write('priorLook',{style:styleKey,value:Object.fromEntries(Object.entries(current).filter(([k])=>allowed.has(k)))});
      remember();
    }
  });
  document.querySelector('form[action="/logout"]')?.addEventListener('submit',()=>{signingOut=true;clearTimeout(timer);for(const k of ['draft','saveDraft','priorLook'])write(k,null);});
  window.addEventListener?.('pagehide',()=>{if(!signingOut && timer && prefs.draft!==false)remember();});
  const message=document.querySelector('main>.msg');
  const success=message?.textContent.trim().startsWith('Bitmoji confirms');
  if(success){write('draft',null);Locker.motion.play(message,[{opacity:.3,scale:.97},{opacity:1,scale:1}],380);}
  if(location.pathname==='/save'&&message){
    if(!success&&prefs.draft!==false){
      const missed=recoverChanges(read('saveDraft',null),styleKey,current,Date.now());
      if(Object.keys(missed).length){replace(missed);tell('Restored unapplied changes');}
    }
    write('saveDraft',null);
  }
  const draft=read('draft',null);
  if(prefs.draft!==false && !location.hash.startsWith('#try=') && draft?.base===saved.split('?')[1] && Object.keys(draft.value||{}).length && !Object.keys(typed()).length && !success){
    replace(draft.value);tell('Draft restored · Reset to discard');
  }
  onEdit=()=>{remember();if(!outfits.box.hidden)outfits.refresh();studio.edited();if(!equipped.hidden)builder();};
  remember();
  route(location.hash || '#'+(prefs.start||'home'));

  const match = /^#try=([a-z][a-z0-9_]*):(\d+)$/.exec(location.hash);
  if (match && Object.hasOwn(discovered,match[1]) && discovered[match[1]].includes(Number(match[2]))) {
    const [,key,value] = match;
    $('category').value = key;
    onlyNew = true;
    page = Math.floor(discovered[key].indexOf(Number(value))/PAGE);
    show();
    choose(key,Number(value));
    history.replaceState(null,'',location.pathname);
  }
})();
