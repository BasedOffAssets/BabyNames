// A shared link carries its own cosmetic snapshots. The viewer never reads the owner's wardrobe.
function exhibitPack(data){
  const name=s=>typeof s==='string'&&s.trim()&&s.length<=60;
  if(!data||!name(data.title)||!/^([12])-([145])$/.test(data.style)||typeof data.style!=='string'||
     !Array.isArray(data.looks)||!data.looks.length||data.looks.length>8)throw Error('Invalid pack');
  const looks=data.looks.map(r=>{
    if(!r||!name(r.name)||!r.values||typeof r.values!=='object'||Array.isArray(r.values))throw Error('Invalid look');
    const entries=Object.entries(r.values);
    if(!entries.length||entries.length>128||entries.some(([k,v])=>!/^[a-z][a-z0-9_]{0,39}$/.test(k)||
      ['scale','rotation','style','gender','constructor','prototype'].includes(k)||!Number.isSafeInteger(v)||v< -1))throw Error('Invalid property');
    return {name:r.name.trim(),values:Object.fromEntries(entries)};
  });
  const day=data.day||'';
  if(typeof day!=='string'||day&&!/^20\d\d-\d\d-\d\d$/.test(day))throw Error('Invalid date');
  return {title:data.title.trim(),style:data.style,day,looks};
}
function exhibitCode(data){
  const bytes=new TextEncoder().encode(JSON.stringify(exhibitPack(data)));
  if(bytes.length>24000)throw Error('Select fewer looks.');
  return 'LC2.'+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function exhibitRead(link){
  const code=link.trim().split('#').pop();
  if(code.length>32004||!/^LC2\.[A-Za-z0-9_-]+$/.test(code))throw Error('Invalid link');
  const bytes=Uint8Array.from(atob(code.slice(4).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  return exhibitPack(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
function challengeToday(now=new Date()){
  const day=now.toISOString().slice(0,10);
  const themes=['Midnight chrome','Forest spirit','Retro sports','Ice palace','Neon arcade','Desert sunset','One colour only','Space station','Off-duty hero','Cloud nine','Ocean depths','Vintage runway','Golden hour','After the storm','Festival lights','Winter layers','Two-tone minimal','Future city','Red carpet'];
  return {day,title:themes[Math.floor(Date.parse(day)/86400000)%themes.length]};
}
function exhibitURL(style,values,rotation=0){
  const [gender,s]=style.split('-');
  return 'https://preview.bitmoji.com/avatar-builder-v3/preview/body?'+new URLSearchParams({gender,style:s,rotation,scale:1,...values});
}
if(typeof location!=='undefined'&&location.pathname==='/gallery'){
  const host=document.getElementById('exhibit');
  function display(){
    host.replaceChildren();
    try{
      const pack=exhibitRead(location.hash);
      const title=document.createElement('h2'),grid=document.createElement('div');
      title.textContent=pack.title;grid.className='findGrid';host.append(title,grid);
      for(const look of pack.looks){
        const card=document.createElement('article'),pic=document.createElement('img'),label=document.createElement('strong');
        card.className='findCard';pic.className='preview';pic.loading='lazy';pic.decoding='async';
        pic.alt='Preview unavailable';pic.src=exhibitURL(pack.style,look.values);label.textContent=look.name;
        let angle=0;
        const controls=document.createElement('div');controls.className='galleryTurn';
        for(const direction of [-1,1]){
          const turn=document.createElement('button');turn.type='button';turn.textContent=direction<0?'↶':'↷';
          turn.setAttribute('aria-label','Turn '+look.name+(direction<0?' left':' right'));
          turn.onclick=()=>{angle=(angle+direction+8)%8;pic.src=exhibitURL(pack.style,look.values,angle);};
          controls.append(turn);
        }
        card.append(pic,label,controls);grid.append(card);
      }
      const hint=document.createElement('p');hint.className='sub';
      hint.textContent=(pack.day?'Challenge · '+pack.day+' UTC · ':'')+'To import these looks, paste this page’s link into Creator collections in your Locker.';
      host.append(hint);
      const today=challengeToday();
      if(pack.day===today.day&&pack.title===today.title){
        const choices=JSON.parse(document.getElementById('remixOptions').textContent)[pack.style]||{};
        const pane=document.createElement('section'),heading=document.createElement('h3'),image=document.createElement('img');
        const values={...pack.looks[0].values};
        const controls=document.createElement('div');controls.className='tools';
        heading.textContent='Enter today’s challenge';pane.className='testRow';
        image.className='entryPreview';image.alt='Entry preview';image.src=exhibitURL(pack.style,values);
        for(const [key,ids] of Object.entries(choices)){
          const field=document.createElement('select'),label=key.replaceAll('_',' ');
          field.setAttribute('aria-label',label);
          field.add(new Option(label+' · original',''));
          for(const id of ids)field.add(new Option(label+' · '+(id===-1?'None':key.endsWith('_tone')?'#'+id.toString(16).padStart(6,'0'):id),id));
          field.onchange=()=>{
            if(field.value!=='')values[key]=Number(field.value);
            else if(key in pack.looks[0].values)values[key]=pack.looks[0].values[key];
            else delete values[key];
            image.src=exhibitURL(pack.style,values);status.textContent='';
          };
          controls.append(field);
        }
        const name=document.createElement('input'),copy=document.createElement('button'),status=document.createElement('p');
        name.placeholder='Name your entry';name.setAttribute('aria-label',name.placeholder);name.maxLength=40;
        copy.textContent='Copy entry link';status.setAttribute('role','status');
        copy.onclick=async()=>{
          if(!name.value.trim()||JSON.stringify(values)===JSON.stringify(pack.looks[0].values)){
            status.textContent='Change at least one option and name your look.';return;
          }
          const code=exhibitCode({...pack,looks:[{name:name.value,values}]});
          const url=location.origin+'/gallery#'+code;
          try{await navigator.clipboard.writeText(url);status.textContent='Link copied. Send it to the host to enter.';}
          catch{prompt('Copy and send this entry to the host',url);}
        };
        pane.append(heading,image,controls,name,copy,status);host.append(pane);
      }
    }catch{host.textContent='This collection link is incomplete or invalid.';}
  }
  display();window.addEventListener('hashchange',display);
}
