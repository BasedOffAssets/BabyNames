// Saved looks belong to the wardrobe. Selection and filters last only for this page.
function installCollection({history,Locker, saved, lookWith, typed, replace, current, allowed, words}) {
  const {el, button, open, $, dialog} = Locker;
  const list = document.querySelector('#looks .looks');
  const cards = [...list.querySelectorAll('.wear')];
  function image(src, name) {
    const pic = el('img');
    pic.src = src;
    pic.alt = name;
    return pic;
  }
  function compare() {
    const box = open('Before & after');
    const frame = el('div', 'reveal');
    const next = lookWith(typed()).href;
    frame.append(image(saved,'Original'), image(next,'Preview'));
    const slider = el('input');
    slider.type = 'range';
    slider.value = 50;
    slider.setAttribute('aria-label','Original visible percentage');
    slider.oninput = () => frame.style.setProperty('--cut',slider.value+'%');
    const labels = el('div','ends');
    labels.append(el('span','','Original'),el('span','','Preview'));
    box.append(frame,labels,slider);
    if(history?.().length){
      const log=el('details');log.append(el('summary','','Edit history'));
      let later=typed();
      for(const state of history()){
        const prior=JSON.parse(state);
        const keys=[...new Set([...Object.keys(prior),...Object.keys(later)])];
        const changes=keys.filter(k=>String(prior[k]??current[k])!==String(later[k]??current[k]));
        if(changes.length)log.append(button('Restore · '+changes.map(k=>words(k)+' '+(prior[k]??current[k]??'–')).join(', '),()=>{dialog.close();replace(prior);},'sixRestore'));
        later=prior;
      }
      box.append(log);
    }
    const changes = Object.entries(typed()).filter(([k,v])=>Number(v)!==current[k]);
    if (!changes.length) box.append(el('p','sub','Select an item to see a difference.'));
    for (const [key,value] of changes) {
      const row = el('div','ends');
      row.append(el('span','',words(key)+' · '+(current[key]??'–')+' → '+value),
        button('Reset',()=>{
          const rest = typed();
          delete rest[key];
          replace(rest);
          compare();
        }));
      box.append(row);
    }
  }
  if (!cards.length) return compare;
  const filters = el('div','fitFilters'), query = el('input'), folders = el('select');
  query.type='search';
  query.placeholder='Find a look or tag';
  query.setAttribute('aria-label',query.placeholder);
  folders.setAttribute('aria-label','Outfit folder');
  folders.add(new Option('All folders',''));
  for (const name of new Set(cards.map(c=>c.dataset.folder).filter(Boolean))) folders.add(new Option(name,name));
  const selected = new Set();
  const compareFits = button('Compare',()=>{
    const box=open('Lineup'), lineup=el('div','lineup');
    for (const card of selected) {
      const name=card.querySelector('span').textContent, side=el('div');
      side.append(image(card.querySelector('img').src,name),button(name,()=>{dialog.close();card.click();}));
      lineup.append(side);
    }
    box.append(lineup,el('p','sub','Select a name to preview that look.'));
  });
  compareFits.disabled=true;
  const empty=el('p','sub','No matching looks.');
  empty.hidden=true;
  function filter(){
    for(const card of cards){
      const text=[card.textContent,card.dataset.folder,card.dataset.tags].join(' ').toLowerCase();
      card.closest('li').hidden=(folders.value && card.dataset.folder!==folders.value)||!text.includes(query.value.trim().toLowerCase());
    }
    empty.hidden=cards.some(card=>!card.closest('li').hidden);
  }
  query.oninput=folders.onchange=filter;
  const order=el('select');order.setAttribute('aria-label','Sort saved looks');
  for(const [key,title] of [['default','Original order'],['reverse','Reverse order'],['name','Name A–Z'],['folder','Folder A–Z']]){
    const option=el('option','',title);option.value=key;order.append(option);
  }
  order.onchange=()=>{
    const rows=[...cards];
    if(order.value==='reverse')rows.reverse();
    if(['name','folder'].includes(order.value)){
      const label=c=>order.value==='folder'?c.dataset.folder:c.querySelector('span').textContent;
      rows.sort((a,b)=>label(a).localeCompare(label(b),undefined,{numeric:true,sensitivity:'base'}));
    }
    for(const card of rows)list.append(card.closest('li'));
  };
  filters.append(query,folders,compareFits,order,button('Clear filters',()=>{folders.value='';query.value='';filter();}));
  list.before(filters,empty);
  for(const card of cards){
    const li=card.closest('li'), data=card.dataset;
    const name=card.querySelector('span').textContent;
    card.onclick=()=>{
      const changes=Object.entries(JSON.parse(data.look)).filter(([key,id])=>allowed.has(key)&&current[key]!==id);
      replace(Object.fromEntries(changes));
    };
    const pick=button('Select',()=>{
      if(selected.has(card))selected.delete(card);
      else if(selected.size<4)selected.add(card);
      else return Locker.tell('Choose up to four looks.');
      pick.setAttribute('aria-pressed',String(selected.has(card)));
      pick.textContent=selected.has(card)?'Selected':'Select';
      compareFits.disabled=selected.size<2;
      compareFits.textContent='Compare ('+selected.size+')';
    });
    const edit=button('Edit',()=>{
      const box=open('Organise look'), form=el('form','organise');
      form.method='post';
      form.action='/looks/edit';
      for (const key of ['id','_csrf']) form.append(li.querySelector('input[name="'+key+'"]').cloneNode());
      for(const [key,title,value,max] of [['name','Look name',name,40],['folder','Folder',data.folder,40],['tags','Tags, separated by commas',data.tags,120]]){
        const label=el('label','',title), input=el('input');
        input.name=key;input.value=value;input.maxLength=max;input.required=key==='name';
        label.append(input);form.append(label);
      }
      for(const [action,title] of [['update','Save changes'],['duplicate','Save as copy']]){
        const submit=el('button',action==='update'?'primary':'',title);
        submit.name='action';submit.value=action;form.append(submit);
      }
      box.append(form);
    });
    const tools=el('div','fitActions');
    tools.append(pick,edit);
    card.after(el('p','sub',[data.folder,data.tags].filter(Boolean).join(' · ')),tools);
  }
  return compare;
}
