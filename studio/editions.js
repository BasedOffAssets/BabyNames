import {reverseFace} from "./folio";
import {plate,expose,finishCSS} from "./lustre";
import {sets,groupOf,groups,slot,layers,formats,emblem,serial} from "./series";
import {collectionRoom} from "./room";
import { foilStock, drawFoil, smooth } from "./foil";
const PI=Math.PI;
let queue=[],previousTrack;
function nextOpening(){
  if(!queue.length){
    queue=["fan","orbit","swing","lift","cascade","eclipse"];
    for(let k=queue.length-1;k>0;k--){
      const j=Math.floor(Math.random()*(k+1));
      [queue[k],queue[j]]=[queue[j],queue[k]];
    }
    const last=queue.length-1;
    if(queue[last]===previousTrack)[queue[last],queue[0]]=[queue[0],queue[last]];
  }
  previousTrack=queue.pop();
  return previousTrack;
}
// Fixed editorial checklists. Rarity is a print designation, never a probability.
// Last three cards are foil. A palette and an L2 accessory code follow the ten pieces.
const tiers = [
  ["Common","●","#dedfe7"],["Uncommon","◆","#88e6be"],["Rare","★","#8cceff"],
  ["Double Rare","★★","#b4a0ff"],["Ultra Rare","★★","#e6eeff"],
  ["Illustration Rare","★","#ffc16a"],["Special Illustration Rare","★★","#ffb956"],
  ["Hyper Rare","★★★","#ffe677"],["Shiny Rare","✦","#82ffe9"],
  ["Shiny Ultra Rare","✦✦","#ffadec"],["Mega Hyper Rare","✧","#ffda61"]
];
function printInfo(i,j){
  const rank=j<4?0:j<7?1:sets[i][5][j-7];
  const [title,mark,tint]=tiers[rank];
  const finish=j<7?"Matte":rank<2?"Reverse foil":rank===2?"Holo":rank>=8&&rank<=9?"Star foil":
    ["","","","Star prism","Silver etch","Full art","Etched art","Gold etch","","","Gold relief"][rank];
  return {rank,title,mark,tint,finish};
}
function inserts(i){
  const [, ,light,dark,ids]=sets[i];
  const pair = Object.fromEntries(["hat","glasses"].map(k=>[k,[...ids].reverse().find(n=>slot(n)===k)]));
  return {palette:[light,dark,"#151421"],code:"L2."+btoa(JSON.stringify(pair)),pair};
}
const art = {
  2546: '<path fill="url(#metal)" d="M34 114Q29 38 104 34Q166 31 176 110L114 133Z"/><path fill="url(#ink)" d="M34 114Q98 78 176 110L161 133L99 124Q22 166 10 137Z"/><path fill="white" d="M100 34Q126 49 123 96M34 114Q88 93 117 101Q67 111 10 137" fill-opacity=".2"/><path fill="currentColor" d="M77 50L95 50L77 71H91L56 93L68 73H56Z"/><circle cx="101" cy="32" r="6"/>',
  2787: '<path fill="url(#metal)" d="M28 115Q29 40 97 38Q169 36 172 114L190 125Q177 151 12 136V121Z"/><path fill="url(#ink)" d="M88 110L77 37Q94 26 118 35L116 110ZM26 114H174V124H26Z"/><path fill="none" d="M49 101L45 78M150 100L153 78"/><path fill="white" d="M90 88V71H98V63H106V71H114V79H106V87H98V79H90Z" stroke="none"/>',
  2571: '<path fill="url(#ink)" d="M26 120C32 73 34 38 100 34S171 76 174 119Z"/><path fill="none" stroke="white" opacity=".42" d="M50 100Q45 55 89 37M73 100Q71 48 98 36M111 102L105 35M148 105Q145 45 115 37"/><rect x="18" y="90" width="164" height="53" rx="13" fill="url(#metal)"/><rect x="78" y="97" width="44" height="39" rx="6"/><path fill="currentColor" stroke="none" d="M100 99L104 112L118 116L104 120L100 134L96 120L82 116L96 112Z"/>',
  2869: '<path fill="url(#metal)" d="M46 113L60 45Q68 29 100 46Q135 28 142 47L156 112Z"/><path d="M50 90Q99 103 151 90L156 112H46Z"/><path fill="url(#ink)" d="M6 89Q100 139 194 89Q187 151 100 140Q12 151 6 89Z"/><path fill="white" d="M100 81L115 100L100 117L85 100Z"/>',
  2875: '<path d="M97 61L89 35L100 31L108 60M41 115L52 144L160 137L170 109Z"/><path fill="url(#metal)" d="M27 122C-14 108 34 52 98 48S216 100 166 121Q92 112 27 122Z"/><path fill="none" opacity=".6" stroke="white" d="M28 97Q43 67 90 61"/><path fill="url(#ink)" d="M148 69L155 83L171 87L155 94L148 111L142 94L127 87L142 83Z"/>',
  2776: '<path fill="url(#metal)" d="M21 55L65 88L100 31L135 88L179 55L158 136Q100 151 42 136Z"/><path fill="url(#ink)" d="M39 117Q100 130 161 117L158 136Q100 151 42 136ZM100 66L116 93L100 114L84 93Z"/><circle cx="21" cy="55" r="9"/><circle cx="100" cy="31" r="10"/><circle cx="179" cy="55" r="9"/>'
};
function illustration(id, prefix) {
  const lens = id===2473 ? 'M14 89a38 38 0 1 0 76 0a38 38 0 1 0-76 0Z' :
    id===2453 ? 'M13 59H90V116H13Z' :
    id===2415 ? 'M56 134C-29 80 25 34 56 65C92 29 133 81 56 134Z' :
    id===2446 ? 'M15 83Q17 58 74 59Q112 63 76 110Q20 164 15 83Z' :
    'M12 63Q41 56 91 67Q88 132 32 115Q16 110 12 63Z';
  const glass = '<path fill="url(#ink)" stroke-width="8" d="'+lens+'"/><path d="M27 85L44 70M33 96L55 76" stroke="white" opacity=".78"/>';
  const shape = art[id] || '<path d="M6 61Q100 81 194 61L187 79Q100 62 13 79Z"/>'+glass+'<g transform="translate(200) scale(-1 1)">'+glass+'</g>';
  return ('<svg aria-hidden="true" viewBox="0 0 200 175"><defs><linearGradient id="metal" x2=".4" y2="1"><stop stop-color="white"/><stop offset=".27" stop-color="currentColor"/><stop offset=".68" stop-color="var(--deep)"/><stop offset=".94" stop-color="currentColor"/></linearGradient><linearGradient id="ink" x2=".55" y2="1"><stop stop-color="#131321"/><stop offset=".46" stop-color="var(--deep)"/><stop offset=".49" stop-color="#363447"/><stop offset="1" stop-color="#0e0b19"/></linearGradient></defs><g stroke="#12111d" stroke-width="4" stroke-linejoin="round" fill="#12111d">'+shape+'</g></svg>').replaceAll('metal','metal'+prefix+id).replaceAll('ink','ink'+prefix+id);
}
const num = n => String(n+1).padStart(2,"0");

export function openEditions({label,style,catalog,locks,wear,sound,options,album=false}) {
  if(document.querySelector("dialog[data-editions]")) return;
  const dialog = document.createElement("dialog");
  dialog.dataset.editions = "";
  dialog.style.cssText="width:100%;max-width:none;height:100dvh;max-height:none;padding:0;border:0;border-radius:0;margin:0;overflow:auto;background:#0c0c10";
  dialog.setAttribute("aria-label","Locker accessory packs");
  const root = document.createElement("div");
  dialog.append(root);
  const ui = root.attachShadow({mode:"open"});
  document.body.append(dialog);
  const storageKey = "locker.editions.1."+style;
  let flipped=false, busy=false;
  // Pack playback is explicitly started by the user. Keep its setting local to Locker.
  const motionKey="locker.editions.motion";
  let fullMotion=!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // The dedicated pack switch owns foil animation, card tilt and swipe playback.
  try{const stored=localStorage.getItem(motionKey);if(stored)fullMotion=stored==="full"}catch{}
  if(options.quiet)fullMotion=false;
  root.style.setProperty("--pace",String(options.pace??1));
  let opened = new Set(), persistent = true, audio, timer, page=options.destination||(album?"binder":"shelf"), set=0, index=0;
  function read(){
    try { for(const n of JSON.parse(localStorage.getItem(storageKey)||"[]")) if(Number.isInteger(n) && sets[n]) opened.add(n); }
    catch { persistent=false; }
  }
  read();
  const overflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow="hidden";
  let fromDesk=false;
  options.sound=sound;
  const room=collectionRoom({fx,catalog,
    ui,storageKey,opened,label,printInfo,options,stockFor,wear,close,render,
    readState:()=>({page,set,index}),
    changePage(view,i=set){page=view;set=i;render()},
    openPack(manual){fromDesk=true;page="shelf";open(null,manual)}
  });
  ui.addEventListener("load",e=>{
    if(e.target.matches?.(".portraitSlot img"))e.target.parentElement.classList.add("loaded");
  },true);
  ui.addEventListener("error",e=>{
    if(!e.target.matches?.(".portraitSlot img"))return;
    e.target.hidden=true;
    const status=ui.querySelector(".detail [role=status]");
    if(status)status.textContent="Avatar preview unavailable · Showing the series emblem";
  },true);
  const onBack=()=>close();
  window.addEventListener("popstate",onBack);
  function close(navigating=false){
    window.removeEventListener("popstate",onBack);
    room.dispose();
    busy=true;
    opening?.drag?.release();
    opening=null;
    clearTimeout(timer);
    document.documentElement.style.overflow=overflow;
    audio?.close().catch(()=>{});
    dialog.close();
    dialog.remove();
    if(history.state?.lockerSheet){
      if(navigating)history.replaceState({...history.state,lockerSheet:false},"",location.href);
      else history.back();
    }
  }
  dialog.oncancel=e=>{ e.preventDefault(); close(); };
  function fx(rip=false){
    if(fullMotion&&options.vibrate&&(rip==="snap"||(!rip&&page==="card"&&index>=7&&index<=9))){
      try{navigator.vibrate?.(rip==="snap"?16:[12,36,16])}catch{}
    }
    if(!options.sound || !window.AudioContext) return;
    try {
      audio ||= new AudioContext();
      const ctx=audio, t=ctx.currentTime;
      if(ctx.state==="suspended") ctx.resume().catch(()=>{});
      if(rip){
        const src=ctx.createBufferSource(), buf=ctx.createBuffer(1,ctx.sampleRate*(rip==="snap" ? .13 : .99)|0,ctx.sampleRate);
        const data=buf.getChannelData(0);
        for(let i=0;i<data.length;i++){
          const u=i/data.length;
          const pulse=Math.pow(Math.abs(Math.sin(102*u+2*Math.sin(28*u))),9);
          const amp=rip==="snap" ? .49*Math.exp(-6*u):(.06+.22*pulse)*Math.sin(PI*Math.sqrt(u));
          data[i]=(Math.random()-.5)*amp;
        }
        src.buffer=buf;
        const filter=ctx.createBiquadFilter();
        filter.type="highpass"; filter.frequency.value=rip==="snap"?730:1900;
        src.connect(filter).connect(ctx.destination);src.start();if(opening) opening.source=src;
      } else for(const ratio of (index>=7 && index<10 ? [1,1.25,1.5,2] : [1,1.5])){
        const rank=index<10?printInfo(set,index).rank:0;
        const osc=ctx.createOscillator(), g=ctx.createGain(), at=t+(ratio-1)*.21;
        osc.type=rank>4?"triangle":"sine";
        osc.frequency.value=(1+rank*.028+groupOf[set]*.014)*[330,370,415,440,494,554,622,659,740,830,440,330][index]*ratio;
        g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.055,at+.012);
        g.gain.exponentialRampToValueAtTime(.0001,at+.5);
        osc.connect(g).connect(ctx.destination);osc.start(at);osc.stop(at+.52);
      }
    } catch { /* Silent fallback for browsers that restrict audio. */ }
  }

  const theme=i=>`--acid:${sets[i][2]};--deep:${sets[i][3]}`;
  const item=n=>label(slot(n),n);
  const wrap=i=>(i+sets.length)%sets.length;
  const back=(current=false)=>reverseFace(set,current&&index<10?set*10+index:null);
  const sparks=(count)=>`<div class="sparks" aria-hidden="true">${Array.from({length:count},(_,n)=>`<i style="--a:${n*360/count}deg;--d:${(n*71)%210}ms;--r:${95+n%5*9}%"></i>`).join("")}</div>`;


  let opening=null,openedAt=0;
  function finishOpening(){
    if(page!=="tearing"||busy)return;
    clearTimeout(timer);
    opening?.source?.stop();
    opening?.drag?.release();
    opening=null;
    read(); const fresh=!opened.has(set);opened.add(set);
    try{localStorage.setItem(storageKey,JSON.stringify([...opened]))}catch{persistent=false}
    const completed=fresh&&room.studio.record(set);
    if(fromDesk){fromDesk=false;room.afterPull(set)}
    else{page="card";index=0;render();ui.querySelector(".object").classList.add("dealt");fx()}
    if(completed){
      const note=document.createElement("strong");note.className="victory";note.setAttribute("role","status");
      note.textContent="✦ "+completed+" complete ✦";ui.querySelector("section").append(note);
      setTimeout(()=>note.remove(),4100);
    }
  }

  function cover(i){return i<4?illustration(sets[i][4][0],"pack"+i):emblem(i)}
  const stocks=new Map();
  function stockFor(i){
    if(!stocks.has(i)){
      if(stocks.size>2)stocks.delete(stocks.keys().next().value);
      try{stocks.set(i,foilStock(sets[i],i,cover(i)))}
      catch{return null}
    }
    return stocks.get(i);
  }
  function printShelf(obj,i=set){
    const sheet=obj.querySelector("canvas");
    if(!sheet?.getContext)return;
    const stock=stockFor(i);
    if(!stock)return;
    const paint=()=>{
      if(!sheet.isConnected||!stock.art.naturalWidth)return;
      try{
      const ctx=sheet.getContext("2d");
      if(!ctx)return;
      ctx.drawImage(stock.stock,0,0);
      obj.classList.add("printed");
      }catch{obj.classList.remove("printed")}
    };
    if(stock.art.complete)paint();
    else stock.art.addEventListener("load",paint,{once:true});
  }
  function open(drag=null,manual=false){
    room.dispose();
    if(page!=="shelf")return;
    if(options.sound && window.AudioContext)try{audio ||= new AudioContext();audio.resume().catch(()=>{})}catch{}
    const previous=ui.querySelector(".shelf")?.getBoundingClientRect?.();
    openedAt=performance.now();page="tearing";index=0;
    const token=opening={drag};
    ui.querySelector("nav")?.remove();
    const done=()=>{if(opening===token)finishOpening()};
    const main=ui.querySelector("main");
    main.outerHTML=reveal();
    const scene=ui.querySelector("main");
    scene.classList.add("opening");expose(scene);
    scene.insertAdjacentHTML("beforeend",`<aside><span role="status">Opening ${sets[set][0]}</span><button data-action="skip">Skip opening →</button></aside>`);
    ui.querySelector("section").style.cssText=theme(set);
    ui.querySelector('[data-action="back"]').textContent="← Locker";
    ui.querySelector('[data-action="album"]').disabled=true;
    dialog.scrollTop=0;
    const stage=scene.querySelector(".stage");
    const stack=stage.querySelector(".stack"),front=stage.querySelector(".object");
    const turn=front.querySelector(".turn");
    stage.insertAdjacentHTML("afterbegin",`<div class="liner"></div>`);
    stage.insertAdjacentHTML("beforeend",`<div class="sleeve">${wrapper(set)}<div class="foil-tab"></div><canvas width="1200" height="1752"></canvas></div>`);
    const liner=stage.querySelector(".liner"),sleeve=stage.querySelector(".sleeve");
    const canvas=sleeve.querySelector("canvas");
    // Keep the same timeline if Canvas is unavailable or the artwork fails to decode.
    const tab=sleeve.querySelector(".foil-tab"),paper=sleeve.querySelector(".surface");
    const status=scene.querySelector("aside span");
    let c=null;
    try{c=canvas.getContext?.("2d")}catch{}
    const stock=c&&stockFor(set);
    function drawWrapper(time,cut,dir){
      if(c && stock?.art.naturalWidth){
        try{
          drawFoil(c,stock.stock,time,cut,dir<0);
          sleeve.classList.add("printed");
          return;
        }catch{c=null}
      }
      sleeve.classList.remove("printed");
      const release=smooth(1320,1890,time);
      const gap=4*cut;
      paper.style.clipPath=`polygon(0 ${8+(dir===1?gap:0)}%,25% 8.6%,55% 8%,75% 8.5%,100% ${8+(dir===-1?gap:0)}%,100% 100%,0 100%)`;
      tab.style.transformOrigin=dir===1?"right center":"left center";
      tab.style.transform=`translate(${dir*55*release}%,${-280*release}%) rotate(${dir*(17*cut+23*release)}deg)`;
      tab.style.opacity=String(1-release);
    }
    if(!fullMotion){
      // A short, low-motion sequence keeps the seal break and the card reveal distinct.
      liner.style.display="none";
      if(stock?.art.naturalWidth){
        canvas.width=800;canvas.height=1168;c.drawImage(stock.stock,0,0);
        sleeve.classList.add("printed");
        canvas.animate([{clipPath:"inset(0)"},{clipPath:"inset(100% 0 0)"}],{delay:590,duration:1150,fill:"both"});
      }else canvas.style.display="none";
      timer=setTimeout(done,3000);
      tab.animate([{transform:"none"},{transform:"translateY(-65%)",opacity:0}],{duration:690,fill:"both"});
      paper.animate([{clipPath:"inset(8% 0 0)"},{clipPath:"inset(100% 0 0)"}],{delay:590,duration:1150,fill:"both",easing:"ease-in-out"}).finished.then(()=>{
        if(opening!==token)return;
        turn.style.transform="none";
        clearTimeout(timer);timer=setTimeout(done,240);
      },()=>{});
      return;
    }
    const rect=stage.getBoundingClientRect();
    const dy=previous?previous.top+previous.height/2-rect.top-rect.height/2:0;
    const startScale=previous?previous.width/(rect.width*1.16):.9;
    // Shuffle choreography only. No item, rarity or collection state depends on this.
    const sequence=nextOpening();
    stage.dataset.sequence=sequence;
    const cascade=sequence==="cascade", eclipse=sequence==="eclipse";
    const fan=(cascade?[1,2,3]:sequence==="fan"?[-1,1]:[]).map(sign=>{
      const card=document.createElement("div");
      card.className="fanLeaf";card.innerHTML=back();
      stage.insertBefore(card,front);
      return {card,sign};
    });
    const dir=drag?(drag.reverse?-1:1):sequence==="swing"?-1:1;
    const pulling=drag?.active;
    let time=pulling?330:0,last=null,snapped=false,sounded=false;
    let awaiting=false;
    timer=setTimeout(done,drag?12500:7200);
    function frame(now){
      if(opening!==token)return;
      const dt=last===null?0:Math.min(now-last,60);
      last=now;
      if(drag?.active)time=330+990*drag.progress;
      else time+=dt;
      const pull=Math.max(0,Math.min(1,(time-330)/990));
      const cut=drag?pull:Math.max(0,Math.min(1,pull+.017*Math.sin(pull*PI*8)*Math.sin(pull*PI)));
      const focus=smooth(0,400,time);
      const tension=Math.sin(PI*cut);
      const tug=dir*(1.3*Math.sin(21*cut)+.5*Math.sin(60*cut))*tension;
      const settle=smooth(1320,1700,time);
      const slide=smooth(1640,2740,time);
      const release=smooth(1970,2740,time);
      const lift=smooth(1460,2250,time)-smooth(2270,2970,time);
      const twist=-4+focus*2.4+tug+1.6*settle;
      const scale=startScale+(1-startScale)*focus+.045*(focus-slide);
      const base=`translateY(${dy*(1-focus)+rect.height*.08*(focus-settle)}px) scale(${scale})`;
      // All tracks start at the same tear line and end precisely on the live card.
      const travel=smooth(1770,3390,time),arc=Math.sin(PI*travel);
      const swing=sequence==="swing",stagger=sequence==="fan",roll=sequence==="orbit";
      const throwX=swing?56:roll?-36:26;
      const body=`${base} translate(${dir*(3*slide+throwX*release)}%,${3*settle+65*slide+88*release**2}%) rotate(${twist+dir*(6*slide+(roll?-42:swing?51:21)*release**2)}deg)`;
      liner.style.transform=sleeve.style.transform=body;
      sleeve.style.setProperty("--flash",String(smooth(0,.4,cut)*(1-smooth(1290,1680,time))));
      sleeve.style.setProperty("--edge",dir===1?"left":"right");
      sleeve.style.setProperty("--split",String(cut));
      liner.style.opacity=String(1-smooth(2200,2450,time));
      const deck=`${base} translate(${-dir*4*lift}%,${2.4*(1-settle)-17*lift}%) rotate(${twist-dir*4*lift}deg)`;
      stack.style.transform=deck+` translate(${4*slide}%,${slide}%) rotate(${4*slide}deg)`;
      for(const {card,sign} of fan){
        const staggered=Math.sin(PI*smooth(.06*sign,.76+.07*sign,travel));
        card.style.transform=cascade?deck+` translate(${dir*sign*5*staggered}%,${sign*5*staggered}%) rotate(${dir*sign*6*staggered}deg)`:deck+` translate(${sign*21*arc}%,${4*arc}%) rotate(${sign*19*arc}deg)`;
        card.style.opacity=String(smooth(0,.28,travel)*(1-smooth(.71,1,travel)));
      }
      if(eclipse){stage.style.setProperty("--aura",String(arc));stage.style.setProperty("--orbit",travel*180+"deg")}
      const flip=smooth(eclipse?2290:roll?2160:swing?2430:2680,3410,time);
      const offset=swing?-22*arc:roll?13*Math.sin(2*PI*travel)*arc:-5*Math.sin(PI*flip);
      const spin=eclipse?-12*arc:cascade?-9*arc:roll?360*travel:swing?-18*arc:0;
      front.style.transform=deck+` translate(${dir*offset}%,${(stagger||cascade?-11:roll?-7:0)*arc}%) rotate(${dir*spin}deg) scale(${1+arc*(eclipse ? .22 : roll ? .09 : stagger ? .04 : 0)})`;
      turn.style.transform=swing?`rotateX(${dir*180*(1-flip)}deg) rotateZ(${180*(1-flip)}deg)`:`rotateY(${dir*180*(1-flip)}deg)`;
      if(time>=330&&!sounded){sounded=true;fx(true)}
      if(time>=1320&&!snapped){snapped=true;fx("snap")}
      if(time<=2730)drawWrapper(time,cut,dir);
      else sleeve.hidden=true;
      const phase=time<1320?"Tearing foil":flip===0?"Lifting cards":"Turning first card";
      if(status.textContent!==phase)status.textContent=phase;
      if(manual&&!awaiting&&time>=1520){
        awaiting=true;clearTimeout(timer);
        status.textContent="Pull the cards up";
        const pull=document.createElement("button");
        pull.textContent="Lift stack ↑";scene.querySelector("aside").prepend(pull);
        stage.style.pointerEvents="auto";stage.style.touchAction="none";stage.style.cursor="grab";
        let startY;
        const resume=()=>{
          if(!manual||opening!==token)return;
          manual=false;last=null;pull.remove();
          stage.onpointerdown=stage.onpointermove=stage.onpointerup=stage.onpointercancel=null;
          timer=setTimeout(done,5000);requestAnimationFrame(frame);
        };
        pull.onclick=resume;
        stage.onpointerdown=e=>{startY=e.clientY;stage.setPointerCapture(e.pointerId)};
        stage.onpointermove=e=>{
          if(startY==null||!manual)return;
          const amount=Math.max(0,Math.min(1,(startY-e.clientY)/(rect.height*.42)));
          const shift="translateY("+(-amount*34)+"%) ";
          stack.style.transform=shift+deck;front.style.transform=shift+deck;
          sleeve.style.transform=liner.style.transform="translateY("+(amount*28)+"%) "+body;
          if(amount>=.94){time=2160;resume()}
        };
        stage.onpointercancel=stage.onpointerup=resume;
        return;
      }
      if(time>=3450){done();return}
      requestAnimationFrame(frame);
    }
    frame(performance.now());
  }
  function section(i,kind){
    const [title,,,,ids]=sets[i];
    const available=opened.has(i), checklist=kind==="contents";
    return `<article style="${theme(i)}"><h2>${title}</h2>`+
      (available||checklist?ids.map((id,j)=>{
        const p=printInfo(i,j);
        const inside=`<span>${i<4?illustration(id,"a"+i):emblem(i)}</span><b>${num(j)} · ${item(id)}</b><small style="color:${p.tint}">${p.title}</small><small>${p.finish}</small>`;
        return checklist?`<div class="entry">${inside}</div>`:`<button data-item="${i}-${j}">${inside}</button>`;
      }).join("")+`<div class="extras">${checklist?"Includes a colour palette and a Fit DNA code":`<button data-item="${i}-10">Colour energy</button><button data-item="${i}-11">Fit DNA</button><button data-replay="${i}">Replay pack</button>`}</div>`:
        `<button data-set="${i}">View pack →</button>`)+`</article>`;
  }
  function wrapper(i){
    const [title,caption,,,items]=sets[i];
    return `<div class="surface" style="${theme(i)}"><div class="print"><b>LKR® <span>${num(i)}/76</span></b>
      <strong>${title}</strong><i></i><div class="art">${cover(i)}</div>
      <div class="bottom"><em>${caption}</em><small>10 accessories + 2 inserts</small></div></div></div>`;
  }
  function shelf(){
    const name=sets[set][0];
    return `<main><div class="overline">${groups[groupOf[set]][0]} &nbsp; / &nbsp; Pack ${num(set)} of 76</div>
      <div class="stage shelf">${[-1,1].map(d=>{const i=wrap(set+d);return `<button class="side s${d}" data-set="${i}" aria-label="View ${sets[i][0]}">${wrapper(i)}<canvas class="sealed" width="800" height="1168"></canvas></button>`}).join("")}
      <div class="object"><div class="strip"></div><div class="seal"></div>${wrapper(set)}<canvas class="sealed" width="800" height="1168"></canvas>
      <button class="tear" data-action="open" aria-label="Tear foil">✂ ┄ ┄ ┄ ┄ ┄ ┄ ┄ ┄ ┄ ┄ →</button></div></div>
      <h1>${name}</h1><button class="link" data-action="contents">See all 10 accessories + 2 inserts →</button>
      <div class="actions"><button data-set="${wrap(set-1)}" aria-label="Previous pack">←</button>
      <button class="primary" data-action="open">${opened.has(set)?"Replay":"Open"} pack</button>
      <button data-set="${wrap(set+1)}" aria-label="Next pack">→</button></div>
      <small>Drag across the seam or tap to open</small>
      <div class="motion-choice" role="group" aria-label="Opening animation">
        <span>Animation</span>
        <button data-action="motion" data-mode="full" aria-pressed="${fullMotion}">Full</button>
        <button data-action="motion" data-mode="gentle" aria-pressed="${!fullMotion}">Gentle</button>
      </div></main>`;
  }
  function face(){
    const [name,,,,ids]=sets[set], id=ids[index];
    if(index>=10){
      const {palette,code,pair}=inserts(set);
      return `<div class="surface insert"><b>${name} &nbsp; / &nbsp; Insert ${index-9}</b>`+
        (index===10?`<div class="orb">✦</div><em>Colour energy</em><div class="swatch">${palette.map(c=>`<span style="background:${c}">${c}</span>`).join("")}</div>`:
          `<strong>L2.</strong><em>Fit DNA</em><span>${item(pair.hat)} + ${item(pair.glasses)}</span><code>${code}</code>`)+`</div>`;
    }
    const p=printInfo(set,index);
    const n=set*10+index;
    return plate(n,p,item(id),room.portrait(n));
  }
  function reveal(){
    const [name,,,,ids]=sets[set], id=ids[index], k=slot(id), bonus=index>=10;
    const preview=!bonus&&options.canWear(layers(set,index));
    const p=bonus?{title:index===10?"Colour energy":"Fit DNA",mark:"",tint:sets[set][2]}:printInfo(set,index);
    return `<main class="reveal" style="--tint:${p.tint}">
      <div class="overline" aria-live="polite">${name} &nbsp; / &nbsp; ${bonus?"Insert "+num(index-10)+" of 02":"Card "+num(index)+" of 10"}</div>
      <div class="progress">${Array.from({length:12},(_,j)=>`<i class="${j<=index?"passed":""}"></i>`).join("")}</div>
      <div class="stage card tier${printInfo(set,Math.min(index,9)).rank} ${index>=7&&!bonus?"special":""}">
      ${index<11?`<div class="stack">${back()}</div>`:""}
      ${index>=7&&!bonus?sparks(p.rank<2?6:p.rank<6?14:26)+(p.rank>=3?'<div class="halo"></div>':"")+(p.rank===10||p.rank===7?'<div class="halo"></div>':""):""}
      <div class="object"><div class="turn">${face()}${back(true)}</div></div></div>
      <h1>${p.title}</h1>
      <div class="descriptor">${bonus?index===10?"Three shades from the wrapper":"Paste into Studio → Fit DNA":`<span aria-hidden="true">${p.mark}</span> ${item(id)} · ${p.finish}`}</div>
      <div class="actions">
      <button data-action="prev" aria-label="Previous card" ${index===0?"disabled":""}>←</button>
      ${bonus?`<button data-action="copy">${index===10?"Copy colours":"Copy code"}</button>`:`<button data-action="wear" ${preview?"":"disabled"}>Try on</button>`}
      <button class="primary" data-action="next">${index===11?"Summary":index>=9?"Next insert":"Next card"} →</button>
      </div>
      ${!bonus&&!preview?`<small>${locks.includes(k)?"Layer locked":"Unavailable for this style"}</small>`:""}
      <div class="row">${bonus?"":'<button class="link" data-action="inspect">Inspect</button>'}<button data-action="flip" class="link">Flip card</button><button data-action="summary" class="link">See all</button></div>
      <small role="status">Swipe or use the arrow keys</small></main>`;
  }
  function render(){
    room.dispose();flipped=false;busy=false;
    const extra=room.pane(page,set);
    const content=extra||(page==="shelf"?shelf():page==="card"?reveal():
      `<main class="album"><h1>${page==="contents"?"Pack contents":"Set complete"}</h1>
        <p>${page==="contents"?"Fixed set · 4 commons, 3 uncommons and 3 foils":"10 prints + 2 inserts · Select a print to revisit it"}</p>
        ${section(set,page)}
        <button class="primary" data-action="back">Back to packs</button></main>`);
    ui.innerHTML=`<style>${css}${room.css}${finishCSS}</style><section data-glow="${room.studio.theme()}" data-motion="${fullMotion?"full":"gentle"}" style="${theme(set)}">
      <header><button data-action="back">${page==="shelf"?"← Locker":"← Packs"}</button><b>LKR® &nbsp; / &nbsp; EDITIONS</b>
      <button data-action="album">Binder ${opened.size*10}/760</button></header>${room.nav(page)}${content}</section>`;
    expose(ui);
    if(extra)room.mount(page,set);
    dialog.scrollTop=0;
    const obj=ui.querySelector(".object");
    if(obj){gestures(obj);if(page==="shelf"){swipeShelf(obj);printShelf(obj);ui.querySelectorAll(".side").forEach(el=>printShelf(el,Number(el.dataset.set)))}}
    (ui.querySelector(".primary")||ui.querySelector("[data-action=back]")).focus({preventScroll:true});
  }
  function swipeShelf(obj){
    const shelf=obj.parentElement;
    let start=null;
    shelf.style.touchAction="pan-y";
    shelf.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||e.target.closest(".tear"))return;
      start={x:e.clientX,y:e.clientY,id:e.pointerId};
    };
    shelf.onpointermove=e=>{
      if(!start||e.pointerId!==start.id)return;
      const dx=e.clientX-start.x;
      if(!start.sliding&&Math.abs(e.clientY-start.y)>Math.abs(dx)+6){start=null;return}
      if(Math.abs(dx)>9&&!start.sliding){shelf.setPointerCapture(e.pointerId);start.sliding=true}
      if(start.sliding&&fullMotion)obj.style.translate=Math.max(-95,Math.min(95,dx))+"px";
    };
    shelf.onpointercancel=()=>{obj.style.translate="";start=null};
    shelf.onpointerup=e=>{
      if(!start||start.id!==e.pointerId)return;
      const dx=e.clientX-start.x,move=start.sliding&&Math.abs(dx)>40;
      shelf.onpointercancel();
      if(!move)return;
      set=wrap(set+(dx<0?1:-1));render();
      if(fullMotion)ui.querySelector(".shelf .object")?.animate([{translate:(dx<0?68:-68)+"% 0"},{translate:"0 0"}],{duration:370,easing:"cubic-bezier(.17,.8,.24,1)"});
    };
  }
  function gestures(obj){
    let origin;
    const tear=ui.querySelector(".tear");
    obj.onpointerdown=e=>{
      if(!e.isPrimary || e.button!==0 || busy)return;
      if(tear && e.target!==tear)return;
      origin=e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
    };
    obj.onpointermove=e=>{
      if(!e.isPrimary||busy||page==="tearing")return;
      const b=obj.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
      obj.style.setProperty("--rx",(0.5-y)*15+"deg");
      obj.style.setProperty("--ry",(x-.5)*22+"deg");
      if(fullMotion){
        obj.style.setProperty("--parallaxX",(x-.5)*2+"%");
        obj.style.setProperty("--parallaxY",(y-.5)*1.3+"%");
      }
      obj.style.setProperty("--hotY",y*100+"%");
      obj.style.setProperty("--light",x*100+"%");
      if(origin==null)return;
      const dx=e.clientX-origin;
      if(tear){
        const p=Math.min(1,Math.abs(dx)/(tear.offsetWidth*.63));
        tear.style.setProperty("--cut",p*100+"%");
        obj.style.setProperty("--lift",(-9*p)+"deg");
        if(p>=.035&&fullMotion){
          const start=origin, span=tear.offsetWidth*.81;
          const drag={active:true,progress:Math.min(.99,Math.abs(dx)/span),reverse:dx<0};
          origin=null;
          // The pressed wrapper is replaced by the opening scene. Track the
          // pointer above both nodes and resume automatically on interrupted input.
          const events=new AbortController();
          const opts={capture:true,signal:events.signal};
          const pointer=e.pointerId;
          let idle;
          function release(){
            if(!drag.active)return;
            drag.active=false;
            clearTimeout(idle);
            events.abort();
          }
          drag.release=release;
          function follow(event){
            if(event.pointerId!==pointer)return;
            if(event.type!=="pointermove"||!event.buttons){release();return}
            drag.progress=Math.max(drag.progress,Math.min(1,Math.abs(event.clientX-start)/span));
            clearTimeout(idle);
            if(drag.progress>=1)release();
            else idle=setTimeout(release,700);
          }
          for(const kind of ["pointermove","pointerup","pointercancel"])
            window.addEventListener(kind,follow,opts);
          window.addEventListener("blur",release,opts);
          idle=setTimeout(release,700);
          open(drag);
        }else if(p>=1){origin=null;open()}
      }else obj.style.translate=dx+"px";
    };
    obj.onpointerleave=()=>{if(origin==null)obj.removeAttribute("style")};
    obj.onpointercancel=()=>{origin=null;obj.removeAttribute("style");tear?.removeAttribute("style")};
    obj.onpointerup=e=>{
      if(origin==null)return;
      const dx=e.clientX-origin;
      origin=null;obj.removeAttribute("style");tear?.removeAttribute("style");
      if(tear){if(Math.abs(dx)<6)open();return}
      if(Math.abs(dx)>40)advance(dx<0?1:-1);
      else if(Math.abs(dx)<6)flip();
    };
  }
  function flip(){
    if(page!=="card"||busy)return;
    flipped=!flipped;
    ui.querySelector(".turn").classList.toggle("flipped",flipped);
    ui.querySelector('[data-action="flip"]').textContent=flipped?"Show front":"Flip card";
  }
  function advance(d){
    if(page!=="card"||busy||index+d<0)return;
    busy=true;
    ui.querySelector(".object").classList.add(d===1?"away":"returning");
    timer=setTimeout(()=>{
      if(index+d===12)page="summary";
      else{index+=d;fx()}
      render();
    },fullMotion?210:0);
  }
  dialog.onkeydown=e=>{
    if(["INPUT","SELECT"].includes(e.composedPath()[0]?.tagName))return;
    if(!["ArrowLeft","ArrowRight"].includes(e.key)||e.repeat||busy)return;
    e.preventDefault();
    const d=e.key==="ArrowRight"?1:-1;
    if(page==="binder"&&e.target.tagName!=="SELECT")room.flipPage(d);
    if(page==="card")advance(d);
    else if(page==="shelf"){set=wrap(set+d);render()}
  };
  ui.addEventListener("click",async e=>{
    const b=e.target.closest("button");if(!b||b.disabled||busy)return;
    const a=b.dataset.action;
    if(page==="tearing"){
      if(a==="back")close();
      if(a==="skip"&&performance.now()-openedAt>380)finishOpening();
      return;
    }
    if(b.dataset.room||b.dataset.lab)room.studio.feedback();
    if(room.handle(b))return;
    if(a==="inspect"){room.inspectCard(set*10+index,"card");return}
    if(a==="motion"){
      fullMotion=b.dataset.mode==="full";
      try{localStorage.setItem(motionKey,b.dataset.mode)}catch{}
      ui.querySelector("section").dataset.motion=b.dataset.mode;
      for(const choice of ui.querySelectorAll("[data-mode]"))
        choice.setAttribute("aria-pressed",String(choice===b));
      return;
    }
    if(b.dataset.replay!=null){set=+b.dataset.replay;page="shelf";return open()}
    if(a==="back" && page==="shelf")return close();
    if(a==="open")return open();
    if(a==="flip")return flip();
    if(a==="next"||a==="prev")return advance(a==="next"?1:-1);
    if(a==="wear"){close(true);wear(layers(set,index));return}
    if(a==="copy"){
      const {palette,code}=inserts(set), status=ui.querySelector('[role="status"]');
      try{await navigator.clipboard.writeText(index===10?palette.join(" "):code);status.textContent="Copied"}
      catch{status.textContent="Select the text on the card to copy"}
      return;
    }
    if(a==="album")page="binder";
    else if(["summary","contents"].includes(a))page=a;
    else if(b.dataset.item){[set,index]=b.dataset.item.split("-").map(Number);page="card";fx()}
    else {if(b.dataset.set!=null)set=+b.dataset.set;page="shelf";index=0}
    render();
  });
  history.pushState({...history.state,lockerSheet:true},"",location.href);
  dialog.showModal();render();
}
const css=`
:host{display:block;color:white;font:650 15px/1.35 "Manrope Variable",Arial,sans-serif}
*{box-sizing:border-box;margin:0}
section{min-height:100dvh;background:radial-gradient(ellipse at 50% 41%,color-mix(in srgb,var(--deep) 37%,#121217),transparent 58%),#0c0c10;isolation:isolate;overflow:hidden}
header,.actions,article{display:flex;align-items:center;justify-content:space-between;gap:10px}
header{padding:16px clamp(12px,4vw,60px);border-bottom:1px solid #ffffff22}
header b,.overline,small,.print b{font:700 12px/1.3 monospace;text-transform:uppercase;letter-spacing:.11em}
header b{letter-spacing:.22em}
button{background:#ffffff0e;border:1px solid #ffffff33;border-radius:100px;color:inherit;cursor:pointer;font:inherit;padding:12px 19px;transition:background .18s;touch-action:manipulation}
button:disabled{opacity:.5;cursor:default}
button:focus-visible{outline:3px solid white;outline-offset:3px}
button:hover:not(:disabled){background:#ffffff29}
main{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:calc(100dvh - 82px);padding:20px 12px 26px;text-align:center}
.overline{color:var(--acid);letter-spacing:.17em}
.stage{--w:min(33dvh,54vw,338px);position:relative;width:var(--w);height:calc(var(--w)*1.46);margin:clamp(25px,4.8vh,58px) 0;perspective:950px;isolation:isolate}
.stage:before{content:"";position:absolute;inset:-10% -130%;background:repeating-radial-gradient(ellipse closest-side,transparent 0 11%,#ffffff15 11.2% 11.35%, transparent 11.5% 13%);transform:rotate(-18deg);mask-image:linear-gradient(90deg,transparent,black 30% 70%,transparent);z-index:-2}
.object,.side,.surface,.print,.strip,.seal{position:absolute;inset:0}
.object{transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) rotate(-4deg);transition:transform .19s ease-out;filter:drop-shadow(0 23px 22px #0008);animation:arrive .45s cubic-bezier(.2,.8,.2,1)}
.side{border:none;padding:0;border-radius:0;filter:brightness(.58);transform:translateX(106%) rotate(13deg) scale(.7);background:none;z-index:-1;transition:filter .3s}
.side:hover{filter:brightness(.94)}
.s-1{transform:translateX(-106%) rotate(-13deg) scale(.7)}
.surface{container-type:inline-size;color:var(--acid);background:linear-gradient(107deg,#373645,#edffff 7%,#777687 14%,#fffffa 24%,#585969 44%,#fbfffe 67%,#63616f 82%,#fffeff 95%,#525162);box-shadow:inset 0 0 2px white}
.print{inset:6% 1.3%;background:repeating-linear-gradient(-23deg,transparent 0 4px,#ffffff0e 4px 5px),radial-gradient(ellipse at 52% 65%,var(--deep),#10111b 68%);overflow:hidden;border:1px solid #fff6;text-align:left}
.print:before{content:"";position:absolute;width:160%;height:29%;left:-28%;top:41%;transform:skewY(-17deg);background:repeating-linear-gradient(to bottom,var(--acid) 0 12%,transparent 12% 15%);mask-image:linear-gradient(black,transparent)}
.print b,.bottom{position:absolute;left:6%;right:6%;display:flex;justify-content:space-between;top:7%;font-size:4.3cqw}
.print strong,h1,h2,em{font:400 48px/1 Anton,Impact,"Arial Narrow",sans-serif;text-transform:uppercase;letter-spacing:-.02em}
.print strong{position:absolute;left:0;width:100%;text-align:center;top:13%;font-size:24cqw;transform:skew(-9deg);color:var(--acid);text-shadow:0 1cqw 0 var(--deep)}
.print i{position:absolute;inset:32% 7% 21%;border:1px solid white;border-radius:50%;transform:rotate(-32deg);box-shadow:0 0 10px #fff6,inset 0 0 10px #fff6}
.art{position:absolute;inset:27% 7% auto;transform:rotate(-12deg);filter:drop-shadow(1px 2px 0 white) drop-shadow(0 10px 7px #0009)}
.art:after,.art:before{content:"✦";position:absolute;top:0;right:1%;font-size:19cqw;line-height:1;color:white;text-shadow:0 0 13px var(--acid)}
.art:before{top:65%;left:0;font-size:12cqw}
.bottom{top:auto;bottom:5%;flex-direction:column;gap:2cqw;border-top:1px solid #ffffff80;padding-top:4%}
em{font-size:9cqw;color:white}
.bottom small{font-size:3.7cqw}
.surface:after,.strip,.seal{content:"";pointer-events:none;background:repeating-linear-gradient(90deg,#0003 0 1px,#fff7 1px 2px,transparent 3px 5px)}
.surface:after{position:absolute;inset:0;background:linear-gradient(109deg,#fff2,#0002 13%,transparent 14%,#fff2 16%,transparent 18% 82%,#0002 87%,#fff3 90%,transparent 92%),linear-gradient(115deg,transparent 27%,#67faff55 39%,#ffbdf978 46%,#fff9 49%,#f6ff8440 52%,transparent 63%) var(--light,65%) center / 260% 100%;mix-blend-mode:screen}
.strip,.seal{height:6%;z-index:1}
.seal{top:auto}
.tear{position:absolute;top:1%;width:100%;height:13%;left:0;z-index:2;cursor:ew-resize;touch-action:none;border-radius:0;padding:0;border:none;font:700 calc(var(--w)*.052)/1 monospace;background:linear-gradient(90deg,var(--acid) var(--cut,0%),transparent 0) 0 50%/100% 4px no-repeat;text-shadow:0 1px 4px black;white-space:nowrap}

.card .object{transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));animation:deal .6s cubic-bezier(.2,.8,.2,1)}
.card .surface{border-radius:6% / 4%;overflow:hidden}
.card .print{inset:2%;border-radius:5% / 3%;background:repeating-conic-gradient(from 12deg at center,#fff2 0 6deg,transparent 6deg 12deg),radial-gradient(var(--deep),#10111b 71%)}
.card .print strong{font-size:15cqw;top:14%}
.card .art{inset:21% 4% auto}
h1{font-size:clamp(34px,5.8vh,65px)}
p{margin:10px 0 18px;color:#dbdbe0;font-size:clamp(12px,3.4vw,15px)}
.actions{margin-bottom:16px}
.actions button{min-height:48px}
button.primary{background:var(--acid);border-color:transparent;color:#111;padding-inline:clamp(22px,6vw,56px);font-weight:850}
button.primary:hover:not(:disabled){background:white}
main>small{font-size:10px;color:#b4b4bf;letter-spacing:.06em}
article{margin-top:12px;padding:20px;width:min(770px,100%);flex-wrap:wrap;border:1px solid #ffffff24;border-radius:16px;background:linear-gradient(105deg,color-mix(in srgb,var(--deep) 46%,#111),#141418 60%)}
h2{color:var(--acid);font-size:32px;margin-right:auto}
.album{width:min(1024px,100%);margin:auto}
.album article{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:stretch;padding:16px;width:min(860px,100%)}
.album h2{grid-column:1/-1;font-size:25px;letter-spacing:.02em}
.album button[data-set]{grid-column:1/-1;justify-self:start}
.album button[data-item]{display:flex;align-items:center;justify-content:center;gap:8px;padding:8px;border-radius:12px;font-size:14px;background:linear-gradient(125deg,#ffffff09,#ffffff20 45%,#ffffff0d 51%);border-color:#ffffff30}
.album button[data-item]:hover{border-color:var(--acid);transform:translateY(-2px)}
.album button span{width:42%;max-width:88px;color:var(--acid);transform:rotate(-9deg);filter:drop-shadow(0 3px 4px #0006)}
.album svg{display:block;width:100%}
@media(max-width:670px){.album article{padding:10px;gap:6px}.album button[data-item]{flex-direction:column;font-size:12px;padding:6px 2px;gap:2px}.album button span{width:80%}}
@keyframes arrive{from{transform:translateY(6%) rotate(4deg);opacity:0}}

@keyframes deal{from{opacity:0;transform:rotateY(-85deg) translateY(12%)}}
@media(max-width:620px){header b{font-size:0}header b:before{content:"LKR®";font-size:15px}button{font-size:14px;padding:12px 15px}article{flex-direction:column;align-items:stretch;padding:14px}.stage{--w:min(34dvh,54vw)}}

.link{background:transparent;border:0;padding:12px 14px;font-size:14px;color:#dedde4;text-decoration:underline;text-underline-offset:4px}
.shelf+h1+.link{margin-bottom:8px}
.strip{transform-origin:100% 100%;transform:rotate(var(--lift,0deg));background-color:#acb6bf;transition:transform .08s}
.tear{background:linear-gradient(90deg,var(--acid) var(--cut,0%),transparent 0) 0 50%/100% 4px no-repeat!important}

.stack,.turn,.reverse,.sparks{position:absolute;inset:0}
.sealed{display:none;position:absolute;inset:0;width:100%;height:100%}
.printed>.sealed{display:block}
.printed>.surface,.printed>.strip,.printed>.seal{display:none}
.shelf .printed .tear{height:12%;top:2%}
.opening{position:relative}
.opening>:not(.stage):not(aside){visibility:hidden}
.opening aside{display:flex;position:absolute;inset:auto 0 6%;align-items:center;justify-content:center;gap:18px;color:#ddd;font-size:14px;z-index:8}
.opening aside span{letter-spacing:.1em;text-transform:uppercase;font:700 12px monospace}
.opening .stage{pointer-events:none}
.opening [data-sequence=eclipse]:after{content:"";position:absolute;inset:-18% -45%;z-index:-1;opacity:var(--aura,0);transform:rotate(var(--orbit,0deg));background:repeating-conic-gradient(var(--acid) 0deg,transparent 3deg 11deg);mask-image:radial-gradient(closest-side,transparent 35%,black 55%,transparent 97%);pointer-events:none}
.fanLeaf{position:absolute;inset:0;opacity:0;transform-origin:50% 90%;pointer-events:none}
.opening [data-sequence=orbit]:before{animation:orbitLight 3.45s both}
@keyframes orbitLight{0%,46%,100%{opacity:.35}73%{opacity:1;transform:scale(1.28);filter:hue-rotate(85deg)}}
.opening .object,.card .object.dealt:not(.away):not(.returning){animation:none}
.opening .object{perspective:1000px}
.opening .object,.opening .turn{transition:none}
.opening .turn{transform:rotateY(180deg)}
.opening .liner,.opening .sleeve{position:absolute;inset:-8%;will-change:transform}
.opening .liner:before{content:"";position:absolute;inset:8% 0 1%;background:linear-gradient(101deg,#43434a,#eee 9%,#777 17%,#282832 40%,#4c4d55 84%,#fff 97%,#32323c);clip-path:polygon(0 0,13% .5%,30% .15%,57% .6%,78% 0,100% .4%,100% 100%,0 100%)}
.motion-choice{display:flex;align-items:center;justify-content:center;gap:5px;margin-top:12px;color:#c4c4cd;font-size:13px}
.motion-choice span{margin-right:6px}
.motion-choice button{padding:7px 14px;font-size:13px}
.motion-choice [aria-pressed=true]{color:#101014;background:var(--acid);border-color:var(--acid)}
.opening .sleeve{z-index:3}
.opening .sleeve>.surface{clip-path:inset(8% 0 0)}
.foil-tab{position:absolute;inset:0 0 92%;background:repeating-linear-gradient(90deg,#0003 0 1px,#fff5 1px 2px,transparent 2px 4px),linear-gradient(105deg,#555760,#fafaff,#8c929f,#fff,#747782);border-bottom:2px solid var(--acid)}
.printed>.foil-tab{display:none}
.opening .sleeve canvas{position:absolute;width:200%;height:200%;left:-50%;top:-49.31507%;max-width:none}
.card .stack{opacity:1;box-shadow:1px 2px #ccc,2px 4px #52525a,3px 6px #eee,4px 8px #444,5px 10px #aaa,0 22px 32px #0008;border-radius:6% / 4%}
.opening .stage .object{filter:drop-shadow(0 5px 6px #0005)}
@media(max-height:530px){.opening aside{bottom:1%}}
.reverse{display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:12% 0;border-radius:6% / 4%;color:var(--acid);font:700 calc(var(--w)*.045)/1 monospace;letter-spacing:.12em;text-transform:uppercase;background:repeating-radial-gradient(ellipse at center,#ffffff1c 0 1px,transparent 2px 9px),linear-gradient(145deg,#080910,var(--deep),#11111e 85%);border:4px solid silver;box-shadow:inset 0 0 0 6px #10101a,inset 0 0 0 7px var(--acid)}
.reverse strong{font:400 calc(var(--w)*.42)/1 Anton,Impact,sans-serif;letter-spacing:-.04em;transform:skew(-10deg) rotate(-15deg);text-shadow:0 6px #141320}
.sparks{pointer-events:none;z-index:6}
.sparks i{position:absolute;top:50%;left:50%;width:3.2%;height:4%;opacity:0;clip-path:polygon(50% 0,61% 39%,100% 50%,61% 60%,50% 100%,37% 62%,0 50%,38% 39%);background:var(--tint,var(--acid));animation:spray 1.1s var(--d) cubic-bezier(.15,.65,.25,1) both}
.sparks i:nth-child(odd){background:white}

.stack{transform:translate(4%,1%) rotate(4deg);opacity:.84}
.card .object{touch-action:pan-y;cursor:grab;animation:land .37s ease-out;transition:transform .16s,translate .14s;user-select:none}
.card .object:active{cursor:grabbing}
.turn{transform-style:preserve-3d;transition:transform .52s cubic-bezier(.2,.65,.25,1)}
.turn.flipped{transform:rotateY(180deg)}
.turn>.reverse{transform:rotateY(180deg)}
.turn>*{backface-visibility:hidden}
.card .object.away{animation:away .22s both}
.card .object.returning{animation:away .22s both;--direction:1}
.card .surface:not(.foil):not(.insert):after{opacity:.14}
.card .surface:not(.foil) .print{background:radial-gradient(ellipse at 55% 45%,var(--deep),#14141e 65%)}
.card .surface:not(.foil) .art{inset:25% 9% auto}
.card .surface:not(.foil) .print:before{opacity:.4}
.special .object{animation:showcase .76s cubic-bezier(.2,.74,.25,1)}
.special:after{content:"";position:absolute;inset:-40%;z-index:-1;background:repeating-conic-gradient(var(--tint) 0deg,transparent 4deg 13deg);mask-image:radial-gradient(closest-side,black 0%,transparent 100%);animation:rays 1.8s both}
.foil .print b{color:white}
.foil:after{animation:gloss 1.6s both}
.foil.rank0 .print,.foil.rank1 .print{background:repeating-linear-gradient(135deg,#ffffff36 0 2px,transparent 2px 7px),linear-gradient(140deg,var(--deep),#171720 55%,var(--deep))}
.foil.rank2 .print i{background:conic-gradient(#79ffdd,#8866ff,#fff095,#79ffdd)}
.foil.rank3 .print,.foil.rank4 .print{background:repeating-conic-gradient(from 45deg,#fff2 0deg 8deg,#1112 8deg 16deg),linear-gradient(135deg,#364575,var(--deep),#292039)}
.foil.rank4 .art{filter:drop-shadow(0 0 9px white)}
.foil.rank5 .print,.foil.rank6 .print{background:radial-gradient(circle at 73% 30%,#fff6c4 0 12%,transparent 12.5%),linear-gradient(#242451 5%,var(--deep) 40%,#ff906e 62%,#161433 73%)}
.foil.rank5 .print:before,.foil.rank6 .print:before{top:46%;height:36%;transform:none;background:#171533;clip-path:polygon(0 60%,26% 15%,40% 50%,62% 8%,74% 38%,100% 20%,100% 100%,0 100%);mask-image:none}
.foil.rank6 .print i{border:3px solid #fff4b6;box-shadow:0 0 19px gold}
.foil.rank7,.foil.rank10{--acid:#ffe689!important;--deep:#ac6310!important;background:linear-gradient(112deg,#f4d889,#fff3b6,#ad6624,#ffde73)}
.foil.rank7 .print,.foil.rank10 .print{background:repeating-radial-gradient(ellipse at 45% 50%,#ffdb7255 1px,transparent 2px 4px),linear-gradient(45deg,#281610,#a66a21,#43220b)}
.foil.rank10 .art{filter:drop-shadow(0 0 12px #ffe488)}
.foil.rank8 .print,.foil.rank9 .print{background:radial-gradient(white 4%,transparent 6%) 0 0/21px 21px,linear-gradient(140deg,#112638,#4a428d,#d24786,#11112c)}
.foil.rank9 .art:before,.foil.rank8 .art:after{animation:shine 1.6s infinite alternate}
.overline{line-height:1.4}
.progress{display:flex;gap:4px;margin-top:10px;width:min(66vw,278px)}
.progress i{height:4px;flex:1;background:#ffffff28;border-radius:2px}
.progress i:nth-child(11){margin-left:6px}
.progress .passed{background:var(--tint)}
.reveal{padding-block:12px 18px}
.reveal h1{font-size:clamp(28px,4.5vh,46px);color:var(--tint);line-height:1.15}
.reveal .stage{--w:min(30dvh,54vw,310px);margin-block:clamp(20px,3.6vh,42px)}
.descriptor{margin:8px 0 15px;font-size:14px}
.descriptor span{color:var(--tint)}
.reveal .actions{margin-bottom:0;gap:6px}
.reveal button.primary{padding-inline:clamp(14px,4vw,40px)}
.reveal .link{padding-block:10px}
.reveal .row{margin:2px auto 6px}
.card .insert{display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:2%;padding:12% 6%;background:radial-gradient(circle at 50% 30%,var(--deep),#14141e 68%);border:4px solid silver;user-select:text;text-align:center;font-size:4cqw}
.insert b{font:700 4cqw monospace;letter-spacing:.1em;text-transform:uppercase}
.insert strong{font:400 36cqw/1 Anton,Impact,sans-serif}
.insert span{font-size:5cqw;color:white}
.insert code{overflow-wrap:anywhere;width:100%;font:500 4cqw/1.5 monospace;background:#0005;padding:6%;border-radius:8px}
.insert:after{opacity:.3}
.orb{width:62%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 25% 20%,white,var(--acid) 15%,var(--deep) 57%,#151421 75%);box-shadow:0 0 20px var(--acid),inset -2px -2px 8px white;color:white;display:grid;place-items:center;font-size:28cqw}
.swatch{width:92%;display:flex;gap:4px;flex-direction:column}
.swatch span{padding:3%;border-radius:6px;font:600 4cqw monospace;text-shadow:0 1px 4px black}
.swatch span:first-child{color:#14141e;text-shadow:none}
.album article{grid-template-columns:repeat(5,minmax(0,1fr))}
.album .entry,.album button[data-item]{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;background:#ffffff0e;border-radius:12px;border:1px solid #ffffff24;gap:5px;font-size:13px;padding:9px 4px}
.album .entry span,.album button[data-item] span{width:70%;max-width:80px;color:var(--acid)}
.album small{font-size:10px;letter-spacing:.025em}
.album .primary{margin-top:20px}
.extras{grid-column:1/-1;display:flex;justify-content:center;gap:6px;flex-wrap:wrap;font-size:13px;align-items:center}
.extras button{padding:10px 13px}
@media(max-width:680px){.album article{grid-template-columns:repeat(2,minmax(0,1fr))}.reveal .actions button{padding-inline:12px}.reveal .actions{font-size:13px}}

@keyframes spray{0%{opacity:0;transform:rotate(var(--a)) translateY(0)}14%{opacity:1}100%{opacity:0;transform:rotate(var(--a)) translateY(calc(var(--w)*-.96 - var(--r))) rotate(160deg) scale(.25)}}
@keyframes away{to{opacity:0;transform:translateX(calc(var(--direction,-1)*118%)) rotate(calc(var(--direction,-1)*19deg))}}
@keyframes land{from{transform:rotateY(-80deg) translateY(6%)}}
@keyframes showcase{from{transform:rotateY(-87deg) scale(.7)}65%{transform:rotateY(8deg) scale(1.05)}}
@keyframes gloss{0%{background-position:0 0,145% 50%}80%{background-position:0 0,-35% 50%}}
@keyframes rays{0%{transform:scale(.4);opacity:0}32%{opacity:.4}100%{transform:rotate(40deg);opacity:.12}}
@keyframes shine{to{transform:scale(1.24) rotate(24deg)}}
[data-motion=gentle] :is(.stage,.stage *),[data-motion=gentle] .special:after{animation:none!important;transition:none!important}
[data-motion=gentle] .object{transform:none!important;translate:none!important}
[data-motion=gentle] .special:after{opacity:.12}
@media(prefers-reduced-motion:reduce){.shelf .object,.shelf .side,.special .art:before,.special .art:after{animation:none!important;transition:none!important}}
`;
