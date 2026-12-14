function showroomState(read){
  const data=read('showroom',[]);
  if(!Array.isArray(data))return [];
  return data.slice(0,60).flatMap(item=>{
    try{
      const pack=exhibitPack(item);
      return [{...pack,winner:Number.isInteger(item.winner)&&pack.looks[item.winner]?item.winner:null}];
    }catch{return [];}
  });
}
function installShowroom(ctx,ui){
  const {Locker,el,button,read,write,copy,current,typed,allowed,styleKey,route,words,tell,locked,replace}=ctx;
  const {group,desc,head,select,input,preview,stage}=ui;
  const packs=showroomState(read);
  const fits=[...document.querySelectorAll('#looks .wear')].map(b=>({name:b.querySelector('span').textContent.slice(0,60),values:JSON.parse(b.dataset.look)}));
  const snapshot=()=>Object.fromEntries(Object.entries({...current,...typed()}).filter(([k])=>allowed.has(k)).map(([k,v])=>[k,Number(v)]));
  const local=()=>packs.filter(p=>p.style===styleKey);
  const source=()=>[{name:'Current draft',values:snapshot()},...fits];
  const save=()=>write('showroom',packs);
  const pic=r=>{const img=preview(r.values);img.alt=r.name;img.decoding='async';return img;};
  let cleanup,selected;
  const publish=p=>{
    try{
      const url=location.origin+'/gallery#'+exhibitCode(p);
      if(confirm('Copy a shareable link? Anyone with it can see the title, look names and cosmetic IDs. Copies cannot be revoked.'))copy(url);
    }catch(e){tell(e.message);}
  };
  function add(p){
    if(packs.length>=60)return tell('Remove an older collection to make space.');
    packs.unshift(p);save();return true;
  }
  function room(box){
    const collection=select({fits:'My saved fits',...Object.fromEntries(local().map((p,i)=>['p'+i,p.title]))},'Display collection');
    if(selected&&local().includes(selected))collection.value='p'+local().indexOf(selected);
    selected=null;
    const backdrop=select({plain:'Studio',stars:'Night sky',snow:'Snowfall',aurora:'Aurora'},'Backdrop');
    const platform=select({ring:'Light ring',glass:'Glass',none:'No platform'},'Platform');
    const zoom=input('range','100','Camera zoom');zoom.min=70;zoom.max=155;
    const lights=select({dusk:'Violet hour',ice:'Polar blue',amber:'Sunset gold',mint:'Jade'},'Lighting');
    const dossier=desc('');
    const room=el('div','showFloor'),label=el('strong','showLabel'),strip=el('div','showStrip');
    const light=input('range','55','Spotlight position');
    let index=0,angle=0,items=[];
    function draw(){
      const cards=[];
      const positions=items.length>2?[-1,0,1]:items.length===2?[0,1]:[0];
      for(const offset of positions){
        const i=(index+offset+items.length)%items.length,r=items[i];
        const podium=button('',()=>{if(offset)move(offset);else rotate();},'podium');
        podium.dataset.side=String(offset);
        podium.setAttribute('aria-label',(offset?'Select ':'Rotate ')+r.name);
        const image=el('img','preview');image.alt=r.name;image.decoding='async';
        image.src=exhibitURL(styleKey,r.values,offset?0:angle);
        podium.append(image);cards.push(podium);
      }
      room.replaceChildren(...cards,exit);
      dossier.textContent=Object.entries(items[index].values).filter(([k,v])=>wearSlot(k)&&v>=0).map(([k,v])=>words(k)+' #'+v).join(' · ');
      label.textContent=(index+1)+' / '+items.length+' · '+items[index].name;
      [...strip.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
      Locker.motion?.play(room.querySelector('[data-side="0"]'),[{opacity:.3,scale:'.92'},{opacity:1,scale:'1'}],300);
    }
    function rotate(){angle=(angle+1)%8;draw();}
    function move(n){index=(index+n+items.length)%items.length;angle=0;draw();}
    collection.onchange=()=>{
      items=collection.value==='fits'?source():local()[Number(collection.value.slice(1))].looks;
      strip.replaceChildren(...items.map((r,i)=>button(r.name,()=>move(i-index))));
      index=angle=0;draw();
    };
    const apply=()=>{
      room.dataset.light=lights.value;room.dataset.skyroom=backdrop.value;room.dataset.platform=platform.value;
      room.style.setProperty('--lens',+zoom.value/100);
      room.style.setProperty('--shadow',Math.round((50-light.value)/3)+'px');
      room.style.setProperty('--spot',light.value+'%');
    };
    const savePoster=async()=>{
      const r=items[index],url=exhibitURL(styleKey,r.values,angle);
      let image;
      try{
        const res=await fetch(url,{credentials:'omit',cache:'force-cache',signal:AbortSignal.timeout(8000)});
        if(!res.ok)throw Error();
        image=await createImageBitmap(await res.blob());
        const c=el('canvas');c.width=1080;c.height=1920;
        const g=c.getContext('2d'),glow=g.createRadialGradient(10.8*light.value,700,0,540,850,1200);
        glow.addColorStop(0,{ice:'#509acf',mint:'#288974',amber:'#cd7740',dusk:'#805ebd'}[lights.value]);glow.addColorStop(1,'#090b10');g.fillStyle=glow;g.fillRect(0,0,1080,1920);
        if(backdrop.value!=='plain')for(let i=0;i<220;i++){g.fillStyle='#ffffff55';g.beginPath();g.arc(i*571%1080,i*i*71%1920,backdrop.value==='snow'?5:2,0,Math.PI*2);g.fill();}
        if(platform.value!=='none'){g.fillStyle='#121421';g.strokeStyle='#ffffff99';g.lineWidth=5;g.beginPath();g.ellipse(540,1630,420,74,0,0,Math.PI*2);g.fill();g.stroke();}
        const scale=Math.min(980/image.width,1400/image.height)*zoom.value/100;
        g.shadowColor='#02030caa';g.shadowBlur=35;g.drawImage(image,540-image.width*scale/2,930-image.height*scale/2,image.width*scale,image.height*scale);
        g.fillStyle='#fff';g.textAlign='center';g.font='bold 64px system-ui';g.fillText(r.name,540,1810,990);
        c.toBlob(b=>b?ctx.download('locker-studio.png',b):tell('Export unavailable.'),'image/png');
      }catch{tell('Image unavailable for export. Try another look.');}finally{image?.close();}
    };
    const focus=button('Full screen',()=>{const big=room.classList.toggle('stageFull');focus.textContent=big?'Exit full screen':'Full screen';});
    const exit=button('Exit',()=>{room.classList.remove('stageFull');focus.textContent='Full screen';},'leaveStage');
    const key=e=>{if(e.key==='Escape')exit.click();};document.addEventListener('keydown',key);
    cleanup=()=>document.removeEventListener('keydown',key);
    lights.onchange=backdrop.onchange=platform.onchange=zoom.oninput=apply;
    light.oninput=apply;
    box.append(group(collection,lights),room,label,dossier,group(button('Previous',()=>move(-1)),button('Rotate',rotate),button('Next',()=>move(1)),button('Try look',()=>stage(items[index].values,styleKey),'primary')),strip,desc('Slide the spotlight or select a display. The centre display rotates on tap.'),light);
    box.append(group(backdrop,platform),group(el('span','','Zoom'),zoom),group(focus,button('Wallpaper PNG',savePoster),button('Poster layouts',()=>route('#photo')),button('Environment',()=>route('#room'))));
    let x,suppress=false;
    room.addEventListener('click',e=>{if(suppress){e.stopPropagation();suppress=false;}},true);
    room.onpointerdown=e=>{x=e.clientX;};
    room.onpointerup=e=>{if(x!=null&&Math.abs(e.clientX-x)>50){move(e.clientX<x?1:-1);suppress=true;setTimeout(()=>suppress=false,300);}x=null;};
    lights.onchange();light.oninput();collection.onchange();
  }
  function creators(box){
    const name=input('text','','Collection title');name.placeholder='Name your collection';name.maxLength=60;
    const list=el('div','findGrid'),shelf=el('div'),items=source(),chosen=new Set();
    for(const [i,r] of items.entries()){
      const b=button('',()=>{
        if(chosen.has(i))chosen.delete(i);
        else if(chosen.size===8)return tell('Choose up to eight looks.');
        else chosen.add(i);
        b.setAttribute('aria-pressed',String(chosen.has(i)));
      },'findCard');
      b.setAttribute('aria-pressed','false');b.append(pic(r),r.name);list.append(b);
    }
    function draw(){
      shelf.replaceChildren(head('Saved in this browser'));
      for(const p of local()){
        const row=el('article','testRow');
        row.append(el('strong','',p.title),desc(p.looks.map(r=>r.name).join(' · ')),group(
          button('Display',()=>{selected=p;route('#showroom');}),
          button('Copy share link',()=>publish(p)),
          button('Remove',()=>{if(confirm('Remove this local collection?')){packs.splice(packs.indexOf(p),1);save();draw();}})));
        shelf.append(row);
      }
    }
    box.append(desc('Choose up to eight looks in display order. Collections stay on this device until you share a link.'),name,list,group(button('Create collection',()=>{
      if(!name.value.trim()||!chosen.size)return tell('Enter a title and select at least one look.');
      if(add(exhibitPack({title:name.value,style:styleKey,looks:[...chosen].map(i=>items[i])}))){
        chosen.clear();for(const b of list.children)b.setAttribute('aria-pressed','false');name.value='';draw();tell('Collection created.');
      }
    },'primary'),button('Import link',()=>{
      const link=prompt('Paste a collection link');if(!link)return;
      try{
        const p=exhibitRead(link);
        if(p.style!==styleKey)return tell('This collection needs avatar style '+p.style+'.');
        if(add({...p,day:''}))draw();
      }catch{tell('Invalid or incomplete collection link.');}
    })),shelf);draw();
  }
  function challenge(box){
    const {day,title}=challengeToday();
    let board=local().find(p=>p.day===day&&p.title===title);
    const items=source(),pick=select(Object.fromEntries(items.map((r,i)=>[i,r.name])),'Challenge entry');
    const alias=input('text','','Entry name');alias.placeholder='Entry name';alias.maxLength=40;
    const grid=el('div','findGrid'),status=desc('');
    function enter(r){
      if(challengeToday().day!==day)return tell('A new day has started. Reopen Daily challenge.');
      if(board?.looks.length>=8)return tell('Today’s board is full.');
      const signature=v=>JSON.stringify(Object.entries(v).sort());
      if(board?.looks.some(l=>signature(l.values)===signature(r.values)))return tell('Already entered.');
      const p=exhibitPack({style:styleKey,day,title,looks:[r]});
      if(!board){if(!add(p))return;board=p;}
      else {board.looks.push(p.looks[0]);save();}
      draw();
    }
    function draw(){
      grid.replaceChildren();
      const winner=board?.looks[board.winner];
      status.textContent=winner?'Winner · '+winner.name:(board?.looks.length||0)+' / 8 entries · Choose a winner after two entries.';
      for(const [i,r] of (board?.looks||[]).entries()){
        const card=el('article','findCard');
        card.append(pic(r),el('strong','',(winner===r?'★ ':'')+r.name),
          button('Try look',()=>stage(r.values,styleKey)),
          button('Share entry',()=>publish({day,title,style:styleKey,looks:[r]})));
        if(board.looks.length>=2)card.append(button('Pick winner',()=>{board.winner=i;save();draw();Locker.motion?.celebrate();}));
        card.append(button('Withdraw',()=>{
          if(!confirm('Remove this entry from your board?'))return;
          board.looks.splice(i,1);board.winner=null;
          if(!board.looks.length){packs.splice(packs.indexOf(board),1);board=null;}
          save();draw();
        }));grid.append(card);
      }
    }
    box.append(el('p','tag',day+' · UTC'),head(title),desc('Host a round in this browser. Enter a look and share its link. Paste friends’ entry links for today’s theme, then judge the lineup. Past boards stay in Collections.'),
      group(pick,alias,button('Enter look',()=>{const r=items[Number(pick.value)];enter({...r,name:alias.value.trim()||r.name});},'primary')),
      group(button('Add friend’s entry',()=>{
        const code=prompt('Paste a single challenge entry link');if(!code)return;
        try{
          const p=exhibitRead(code);
          if(p.style!==styleKey||p.day!==day||p.title!==title||p.looks.length!==1)return tell('Use today’s single entry for style '+styleKey+'.');
          enter(p.looks[0]);
        }catch{tell('Invalid entry link.');}
      }),button('Share lineup',()=>board?publish(board):tell('Enter a look first.'))),status,grid);
    draw();
  }
  function check(box){
    const keys=Object.keys(ctx.known).filter(k=>allowed.has(k)&&!k.includes('_tone')&&ctx.known[k].length);
    if(keys.length<2){box.append(desc('Two catalogue categories are required.'));return;}
    const result=el('div'),note=desc('');let controller;
    let version=0;
    function reset(){controller?.abort();version++;result.replaceChildren();note.textContent='';}
    function slot(label,initial){
      const key=select(Object.fromEntries(keys.map(k=>[k,words(k)])),label+' category');
      key.value=keys.includes(initial)?initial:keys[label==='A'?0:1];
      const id=select({},label+' ID');
      key.onchange=()=>{
        reset();id.replaceChildren();
        const k=key.value,base=snapshot()[k];
        const ids=[...new Set(ctx.known[k])];
        for(const n of ids)id.add(new Option((n<0?'None':'#'+n)+(base===n?' · draft':''),n));
        id.value=String(ids.includes(base)&&base>=0?base:ids.find(n=>n>=0)??ids[0]);
      };
      key.onchange();id.onchange=reset;box.append(group(el('strong','',label),key,id));
      return ()=>[key.value,Number(id.value)];
    }
    box.append(desc('Compare two items with one alternative per slot. A visual difference does not guarantee either item will save.'));
    const a=slot('A','hat'),b=slot('B','glasses');
    async function test(){
      reset();controller=new AbortController();const token=version;
      const [k,x]=a(),[l,y]=b();
      if(k===l){note.textContent='Choose two different categories.';return;}
      const alt=(key,n)=>ctx.known[key].includes(-1)&&n!==-1?-1:ctx.known[key].find(v=>v!==n);
      const u=alt(k,x),v=alt(l,y);
      if(u===undefined||v===undefined){note.textContent='Choose categories with at least two options each.';return;}
      const draft=typed(),combo={...draft,[k]:x,[l]:y};
      const grid=el('div','findGrid');
      const pics=[combo,{...combo,[k]:u},{...combo,[l]:v}].map((values,i)=>{
        const card=el('article','findCard'),image=preview(values);image.loading='eager';image.decoding='async';
        card.append(image,['Together','A replaced · '+u,'B replaced · '+v][i]);grid.append(card);return image;
      });
      result.append(grid);note.textContent='Checking three previews…';
      try{await Promise.all(pics.map(p=>p.decode()));}
      catch{if(token===version)note.textContent='At least one preview failed. Try a different pair.';return;}
      if(token!==version)return;
      const use=button('Try pair',()=>{
        if(JSON.stringify(draft)!==JSON.stringify(typed()))return tell('Draft changed. Check the pair again.');
        if(locked.has(k)||locked.has(l))return tell('Unlock both categories first.');
        replace({...typed(),[k]:x,[l]:y});
      });
      result.append(use);
      try{
        const pixels=await Promise.all(pics.map(p=>readSample(p.src,controller.signal)));
        if(token!==version)return;
        note.textContent=pairResult(...pixels);
      }catch{if(token===version)note.textContent='Automatic comparison unavailable. Check whether both items are visible in Together.';}
    }
    box.append(group(button('Check pair',test,'primary')),note,result);
    cleanup=()=>{version++;controller?.abort();};
  }
  return {render(name,box){
    ({showroom:room,creators,challenge,compatibility:check})[name](box);
    return ()=>{cleanup?.();cleanup=null;};
  }};
}
function pairResult(pair,a,b){
  const left=pixelDistance(pair,a)>0,right=pixelDistance(pair,b)>0;
  return left&&right?'Both swaps changed the image. Check Together for overlap.':
    'No visible difference for '+(!left&&!right?'either swap':!left?'A':'B')+' at this resolution. An item may be hidden.';
}
