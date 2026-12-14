// All draft changes go through Mutation Lab's style validation and feature locks.
function colourHex(n){return '#'+n.toString(16).padStart(6,'0');}
function rotateColour(n,turns){
  const rgb=[16,8,0].map(s=>(n>>s)&255);
  const high=Math.max(...rgb),low=Math.min(...rgb),delta=high-low;
  if(!delta)return n;
  const [r,g,b]=rgb;
  const hue=high===r?(g-b)/delta:high===g?(b-r)/delta+2:(r-g)/delta+4;
  const t=((hue+6*turns)%6+6)%6;
  const x=Math.round(low+delta*(1-Math.abs(t%2-1)));
  const result=[[high,x,low],[x,high,low],[low,high,x],[low,x,high],[x,low,high],[high,low,x]][Math.floor(t)];
  return result.reduce((v,c)=>v*256+c,0);
}
function dominantColours(pixels){
  const buckets=new Map();
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<128)continue;
    const [r,g,b]=[pixels[i],pixels[i+1],pixels[i+2]];
    const key=(r>>5)*64+(g>>5)*8+(b>>5);
    const bin=buckets.get(key)||[0,0,0,0];
    bin[0]++;bin[1]+=r;bin[2]+=g;bin[3]+=b;buckets.set(key,bin);
  }
  const best=[];
  for(const bin of [...buckets.values()].sort((a,b)=>b[0]-a[0])){
    const rgb=bin.slice(1).map(c=>Math.round(c/bin[0]));
    if(best.every(other=>Math.hypot(...rgb.map((v,i)=>v-other[i]))>43))best.push(rgb);
    if(best.length===6)break;
  }
  return best.map(rgb=>rgb.reduce((v,c)=>v*256+c,0));
}
function parsePalette(code){
  if(!/^LC1\.[a-f\d]{6}(?:\.[a-f\d]{6}){0,5}$/i.test(code.trim()))return null;
  return code.trim().split('.').slice(1).map(c=>parseInt(c,16));
}
function pixelDistance(a,b){
  if(!a.length||a.length!==b.length)throw Error('Mismatched images');
  let sum=0;
  for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i]);
  return sum/a.length;
}
function experimentVariants(engine,values){
  const {choices,held,nearest}=engine;
  const rows=[];
  const match=(key,src)=>values[src]>=0?nearest(key,colourHex(Number(values[src])).slice(1)):undefined;
  function offer(name,changes){
    const fields=Object.keys(changes);
    const missing=fields.some(k=>!choices[k]?.includes(changes[k]));
    const reason=missing?'Unavailable for this style':fields.some(held)?'Feature locked':
      fields.every(k=>Number(values[k])===changes[k])?'Already selected':'';
    rows.push({name,changes,reason});
  }
  offer('Skin-matched brows',{brow_tone:match('brow_tone','skin_tone')});
  offer('Skin-matched pupils',{pupil_tone:match('pupil_tone','skin_tone')});
  const hair=Number(values.hair_tone);
  offer('Contrast treatment',{hair_treatment_tone:hair>=0?nearest('hair_treatment_tone',colourHex(0xffffff^hair).slice(1)):undefined});
  const details={};
  for(const key of ['cheek_details','eye_details','face_lines']){
    const options=choices[key]?.filter(n=>n>=0)||[];
    details[key]=options.find(n=>n!==Number(values[key]))??options[0];
  }
  offer('Layered facial details',details);
  for(const size of [0,2])for(const spacing of [0,2]){
    offer('Eye size '+size+' · spacing '+spacing,{eye_size:size,eye_spacing:spacing});
  }
  return rows;
}
function installAppearance(ctx,mutation){
  const {el,button,tell,words,read,write,copy,styleKey,typed,current,lookWith,legacyHair={},route}=ctx;
  const {engine,change}=mutation;
  const {keys,choices,isTone,held,nearest}=engine;
  const tones=keys.filter(isTone);
  const values=()=>({...current,...typed()});
  const note=text=>el('p','sub',text);
  const heading=text=>el('h3','subhead',text);
  const group=(...children)=>{const row=el('div','tools');row.append(...children);return row;};
  const label=(n,name)=>{n.setAttribute('aria-label',name);return n;};
  const menu=(name,pairs)=>{
    const n=label(el('select'),name);
    for(const [k,v] of pairs)n.add(new Option(v,k));
    return n;
  };
  const previewURL=(changes={},legacy='')=>{
    const url=lookWith({...typed(),...changes});
    url.pathname=url.pathname.replace(/body$/,'head');
    if(legacy){
      url.search='';
      url.searchParams.set('gender',styleKey.split('-')[0]);
      url.searchParams.set('style',legacy);
      url.searchParams.set('hair',changes.hair);
    }
    url.searchParams.set('scale','1');url.searchParams.set('rotation','0');
    return url.href;
  };
  function picture(url,title){
    const pic=el('img');pic.alt=title;pic.loading='lazy';pic.decoding='async';pic.src=url;
    return pic;
  }
  const sample=readSample;
  let colours=[0x91a6f7,0x292145,0x9ef0d7,0xf7d03c],active=0,feature='face_proportion',epoch=0;
  const stored=read('colourSets',[]);
  const saved=Array.isArray(stored)?stored.filter(s=>s&&typeof s.name==='string'&&typeof s.code==='string'&&parsePalette(s.code)):[];
  function lab(box){
    if(!tones.length)return box.append(note('No colour sets listed for this avatar style.'));
    const strip=el('div','paintStrip'),picker=label(el('input'),'Selected colour'),code=el('code');
    picker.type='color';
    const target=menu('Colour target',[['all','All facial colours'],['hairGroup','Hair, brows & beard'],...tones.map(k=>[k,words(k)])]);
    const mapping=el('div','paintMapping'),shelf=el('div'),status=note('');
    status.setAttribute('role','status');
    function mapped(mode){
      const result={};
      for(const [i,k] of tones.entries()){
        if(held(k))continue;
        if(target.value==='hairGroup'&&!['hair_tone','hair_treatment_tone','beard_tone','brow_tone'].includes(k))continue;
        if(!['all','hairGroup',k].includes(target.value))continue;
        const original=Number(values()[k]);
        if(mode==='invert'&&!(original>=0))continue;
        const n=mode==='invert'?0xffffff^original:mode==='spread'?colours[i%colours.length]:colours[active];
        const match=nearest(k,colourHex(n).slice(1));
        if(match!==undefined)result[k]=match;
      }
      return result;
    }
    const method=menu('Mapping mode',[['sync','Synchronise selected colour'],['spread','Distribute palette'],['invert','Invert existing colours']]);
    function paint(){
      picker.value=colourHex(colours[active]);code.textContent=picker.value.toUpperCase();
      strip.replaceChildren();
      colours.forEach((n,i)=>{
        const chip=button('',()=>{active=i;paint();});
        chip.style.background=colourHex(n);chip.title=colourHex(n);
        chip.setAttribute('aria-pressed',String(active===i));strip.append(label(chip,chip.title));
      });
      mapping.replaceChildren();
      for(const [k,v] of Object.entries(mapped(method.value))){
        const row=el('span','paintMatch'),dot=el('i');dot.style.background=colourHex(v);
        row.append(dot,words(k)+' '+colourHex(v));mapping.append(row);
      }
      if(!mapping.children.length)mapping.append(note('No unlocked colour slots match.'));
    }
    function set(next){colours=next;active=0;method.value='sync';paint();}
    function share(){return 'LC1.'+colours.map(n=>colourHex(n).slice(1)).join('.');}
    method.onchange=target.onchange=paint;
    picker.oninput=()=>{colours[active]=parseInt(picker.value.slice(1),16);paint();};
    const file=label(el('input'),'Extract colours from image');file.type='file';file.accept='image/jpeg,image/png,image/webp';
    let ticket=0;
    file.onchange=async()=>{
      const image=file.files[0],id=++ticket;if(!image)return;
      try{
        if(image.size>12000000||!['image/jpeg','image/png','image/webp'].includes(image.type))throw Error();
        const bitmap=await createImageBitmap(image);
        try{
          if(id!==ticket||!file.isConnected)return;
          const canvas=el('canvas');canvas.width=canvas.height=96;
          const pen=canvas.getContext('2d');pen.drawImage(bitmap,0,0,96,96);
          const palette=dominantColours(pen.getImageData(0,0,96,96).data);
          if(!palette.length)throw Error();
          set(palette);status.textContent='Extracted '+palette.length+' colours on this device.';
        }finally{bitmap.close();}
      }catch{status.textContent='Choose a visible PNG, JPEG or WebP image under 12 MB.';}
    };
    function drawShelf(){
      shelf.replaceChildren();
      for(const item of saved){
        const sample=button(item.name,()=>set(parsePalette(item.code)));
        sample.classList.add('paletteName');
        for(const n of parsePalette(item.code)){const dot=el('i');dot.style.background=colourHex(n);sample.append(dot);}
        shelf.append(group(sample,button('Copy code',()=>copy(item.code)),button('Delete',()=>{
          if(!confirm('Remove this saved palette?'))return;
          saved.splice(saved.indexOf(item),1);write('colourSets',saved);drawShelf();
        })));
      }
    }
    box.append(note('Choose a swatch to edit. The matches below use your style’s closest listed shades.'),strip,group(picker,code,
      button('Invert swatch',()=>{colours[active]^=0xffffff;paint();}),
      button('Complement',()=>{const n=colours[active];set([n,rotateColour(n,.5)]);}),
      button('Random harmony',()=>{
        const n=rotateColour(0xec4875,Math.random());
        const offsets=Math.random()<.5?[0,1/3,2/3]:[0,1/12,-1/12,.5];
        set(offsets.map(t=>rotateColour(n,t)));
      })),heading('Extract from a picture'),note('Processed locally. Only colour values are used.'),file,status,
      heading('Preview colours'),group(target,method),mapping,button('Apply to preview',()=>change('Colour lab',mapped(method.value)),'primary'),
      heading('My palettes'),group(button('Save palette',()=>{
        const name=prompt('Palette name')?.trim().slice(0,48);if(!name)return;
        saved.unshift({name,code:share()});write('colourSets',saved);drawShelf();
      }),button('Copy palette code',()=>copy(share())),button('Import code',()=>{
        const text=prompt('Paste an LC1 palette code');if(!text)return;
        const next=parsePalette(text);if(!next)return tell('Invalid palette code.');
        set(next);
      })),shelf);
    paint();drawShelf();
    return paint;
  }
  function explorer(box){
    const list=keys.filter(k=>k!=='body').map(k=>[k,words(k)]);
    for(const style of Object.keys(legacyHair))list.push(['legacy'+style,'Historical hair · style '+style]);
    if(!list.length)return box.append(note('No features listed.'));
    const select=menu('Feature',list),area=el('div'),pins=new Set();
    if(list.some(([k])=>k===feature))select.value=feature;
    let page=0;
    select.onchange=()=>{page=0;pins.clear();draw();};
    function draw(){
      const token=++epoch;
      feature=select.value;
      const legacy=feature.startsWith('legacy')?feature.slice(6):'';
      const ids=legacy?legacyHair[legacy]:choices[feature];
      const url=id=>previewURL({[legacy?'hair':feature]:id},legacy);
      const grid=el('div','faceGrid'),tray=el('div','faceGrid compareFaces'),status=note('');
      const visible=ids.slice(page*18,page*18+18);
      const picked=Number(values()[feature]);
      function card(id,pinned){
        const name='#'+id+(!legacy&&Number(current[feature])===id?' · Equipped':'')+(!legacy&&picked===id?' · Preview':'');
        const item=el('div','faceTile'),pic=picture(url(id),name);
        pic.onerror=()=>{pic.alt='Preview unavailable';};
        item.append(pic,el('strong','',name));
        if(!legacy){
          const use=button(held(feature)?'Locked':'Try',()=>change(words(feature),{[feature]:id}));
          use.disabled=held(feature)||picked===id;item.append(use);
        }
        item.append(button(pins.has(id)?'Unpin':'Compare',()=>{
          if(pins.has(id))pins.delete(id);
          else if(pins.size<4)pins.add(id);
          else return tell('Unpin a feature first.');
          draw();
        }));
        return item;
      }
      for(const id of pins)tray.append(card(id,true));
      for(const id of visible)grid.append(card(id,false));
      const prev=button('Back',()=>{page--;draw();}),next=button('Next',()=>{page++;draw();});
      prev.disabled=!page;next.disabled=(page+1)*18>=ids.length;
      const similar=button('Find similar on page',async()=>{
        const ref=[...pins][0]??picked;
        similar.disabled=true;status.textContent='Comparing previews…';
        try{
          const base=await sample(url(ref));
          const scores=[];
          for(const id of visible){
            if(token!==epoch)return;
            if(id===ref)continue;
            try{scores.push([id,pixelDistance(base,await sample(url(id)))]);}catch{}
          }
          if(!scores.length)throw Error();
          if(token!==epoch)return;
          scores.sort((a,b)=>a[1]-b[1]);
          grid.replaceChildren(...scores.map(([id])=>card(id,false)));
          status.textContent='Closest to #'+ref+' first · '+scores.length+' readable previews compared by pixel difference.';
        }catch{status.textContent='Could not read matching previews. Use Compare to check them side by side.';}
        finally{similar.disabled=false;}
      });
      similar.disabled=!pins.size&&(!!legacy||!ids.includes(picked));
      area.replaceChildren(note(legacy?'Archive previews only. Retired styles may no longer render.':'Compare up to four. Similarity uses the first pin or your preview.'),tray,group(prev,note((page+1)+' / '+Math.ceil(ids.length)),next,similar),status,grid);
    }
    box.append(select,area);draw();return draw;
  }
  function experiments(box){
    const area=el('div');
    box.append(note('Compare your draft with each variation. A visible change does not guarantee it will save.'),area);
    function draw(){
      const token=++epoch;
      area.replaceChildren();
      for(const {name,changes,reason} of experimentVariants(engine,values())){
        const row=el('div','testRow'),status=note(reason);
        status.setAttribute('role','status');
        row.append(heading(name),status);area.append(row);
        if(reason)continue;
        const apply=button('Try in preview',()=>change(name,changes),'primary');
        apply.disabled=true;
        const run=button('Test',async()=>{
          run.disabled=true;status.textContent='Checking previews…';
          const urls=[previewURL(),previewURL(changes)],pair=el('div','faceGrid compareFaces');
          const pics=urls.map((url,i)=>{
            const title=i?'After':'Before',pic=picture(url,title),frame=el('div','faceTile');
            pic.loading='eager';frame.append(pic,title);pair.append(frame);return pic;
          });
          row.append(pair);
          try{await Promise.all(pics.map(p=>p.decode()));}
          catch{status.textContent='Preview unavailable. Reopen Tests to retry.';return;}
          if(token!==epoch)return;
          try{
            const pixels=await Promise.all(urls.map(sample));
            if(token!==epoch)return;
            const diff=pixelDistance(...pixels);
            status.textContent=diff?'Image change detected. Check the result below.':'No change detected at preview resolution.';
            apply.disabled=!diff;
          }catch{
            if(token!==epoch)return;
            status.textContent='Automatic comparison unavailable. Check both images.';
            row.append(button('I see a difference',()=>{apply.disabled=false;}));
          }
        });
        row.append(note(Object.entries(changes).map(([k,v])=>words(k)+' '+(isTone(k)?colourHex(v):v)).join(' · ')),group(run,apply));
      }
    }
    draw();return draw;
  }
  let update;
  return {render(name,box){
    epoch++;update=({colours:lab,features:explorer,experiments})[name](box);
    return ()=>{epoch++;update=null;};
  },edited(){update?.();}};
}

// Keep at most 1 MiB of reduced preview pixels in this page's memory.
const sampleCache=new Map();
async function readSample(url,signal){
  if(sampleCache.has(url)){
    const hit=sampleCache.get(url);
    sampleCache.delete(url);sampleCache.set(url,hit);return hit;
  }
  const r=await fetch(url,{cache:'force-cache',credentials:'omit',signal});
  if(!r.ok)throw Error('Preview unavailable');
  const image=await createImageBitmap(await r.blob());
  try{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const pen=canvas.getContext('2d');pen.drawImage(image,0,0,64,64);
    const pixels=pen.getImageData(0,0,64,64).data;
    sampleCache.set(url,pixels);
    if(sampleCache.size>64)sampleCache.delete(sampleCache.keys().next().value);
    return pixels;
  }finally{image.close();}
}
