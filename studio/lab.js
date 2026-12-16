import {holder} from "./slab";
import {plate} from "./lustre";
import {reverseFace} from "./folio";
const grades=["","Poor","Fair","Very good","Very good +","Excellent","Excellent +","Near mint","Near mint +","Mint","Gem mint"];
const marks=["Centring","Corners","Edges","Surface"];
const checks=["Compare border width along both axes on each side.","Zoom in on all four tips for rounding, soft points and whitening.","Check each cut for chips, fraying and colour loss.","Move the light to check for scratches, print lines or dimples."];
export function scorePrint(values){
 const mean=values.reduce((a,b)=>a+b,0)/4;
 return Math.min(Math.round(mean),Math.min(...values)+1,values.every(x=>x===10)?10:9);
}
import {sets,serial,slot,layers,groupOf,groups,formats} from "./series";
const frames=["Gold","Platinum","Obsidian","Crystal","Black Diamond","Rose Gold","Titanium","Carbon Fibre","Iridescent","Frosted Glass","Holographic Rainbow"],inks=["#ffd575","#cef1ff","#c19bf9","#cbffff","#a4adc4","#ffb59e","#aabdd6","#a1a9ac","#9bffee","#ebf9ff","#ff97ea"];
const code=()=>"LKR-"+Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,"0")).join("").toUpperCase();
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const button=(key,name)=>`<button data-lab="${key}">${name}</button>`;
const range=(k,n)=>Array.from({length:n},(_,i)=>k+i);
const id=n=>sets[Math.floor(n/10)][4][n%10];
const issue=n=>sets[Math.floor(n/10)][0];
let settings="locker.fx.2";
function prefs(){try{return JSON.parse(localStorage.getItem(settings))||{}}catch{return {}}}
export function ambience(){
 const p=prefs(),body=document.body;
 body.dataset.lkr=["classic","prism","season"][p.theme]||"classic";
 body.dataset.season=["frost","bloom","sun","amber"][Math.floor(((new Date().getMonth()+1)%12)/3)];
 if(document.getElementById("locker-fx"))return;
 const style=document.createElement("style");style.id="locker-fx";
 style.textContent=`body[data-lkr]:not([data-lkr=classic]):before{content:"";position:fixed;inset:0;pointer-events:none;z-index:99999;opacity:.14;background:linear-gradient(115deg,#00ebff,transparent 32%,#ed65fe,transparent,#9bffc5);background-size:250% 100%;animation:lkrSheen 10s ease infinite alternate}
 body[data-lkr=season]{--weather:#92e5ff}body[data-season=bloom]{--weather:#ffade4}body[data-season=sun]{--weather:#ffcc35}body[data-season=amber]{--weather:#ff7822}
 body[data-lkr=season]:before{background:radial-gradient(circle at 15% 5%,var(--weather),transparent 60%),radial-gradient(circle at 97% 90%,var(--weather),transparent 50%)}
 @keyframes lkrSheen{to{background-position:100% 0}}@media(prefers-reduced-motion:reduce){body:before{animation:none!important}}`;
 document.head.append(style);
 const dot=document.createElement("i");
 dot.style.cssText="position:fixed;left:-8px;top:-8px;width:16px;height:16px;border:1px solid #caff48;border-radius:50%;box-shadow:0 0 14px #bcff4499;pointer-events:none;z-index:999999;opacity:0";
 body.append(dot);
 window.addEventListener("pointermove",e=>{
   if(e.pointerType!=="mouse"||body.dataset.cursor!=="yes"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
   const target=document.querySelector("dialog[data-editions]")||body;
   if(dot.parentNode!==target)target.append(dot);
   dot.style.transform="translate("+e.clientX+"px,"+e.clientY+"px)";dot.style.opacity=".85";
   dot.getAnimations().forEach(a=>a.cancel());dot.animate([{opacity:.85},{opacity:0}],{duration:550,fill:"forwards"});
 });
}
let install;
if(typeof window!=="undefined"){
 window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();install=e});
 const start=()=>{try{const live=JSON.parse(document.getElementById("account-view").textContent);settings="locker.fx.2."+(live.profile?live.profile+".":"")+live.style}catch{} ambience();document.body.dataset.cursor=prefs().cursor?"yes":"no"};
 if(document.body)start();else document.addEventListener("DOMContentLoaded",start);
}
export function lab({merge,ui,data,opened,stars,owned,options,storageKey,cardName,portrait,go,save,printInfo,changePage,inspectCard,close,fx,catalog,label}){
 const stored=k=>{try{return localStorage.getItem(k)}catch{return null}};
 settings="locker.fx.2."+storageKey.slice("locker.editions.1.".length);
 const p=prefs(),cases=data.cases||={},dates=data.dates||{};
 data.cases=cases;data.dates=dates;
 let current=0,draft,tab=options.grading?"Choose":"Showcase",a=0,b=1,remote,query="",page=0;
 const looks=options.looks||[];
 const msg=t=>{const el=ui.querySelector(".lab output");if(el)el.textContent=t};
 const local=()=>{
   const packs=JSON.parse(localStorage.getItem(storageKey)||"[]");
   if(!Array.isArray(packs)||!packs.length)throw Error("Storage unavailable");
   return JSON.stringify({packs,room:JSON.parse(localStorage.getItem(storageKey+".room")||"{}")});
 };
 const frame=n=>cases[n]?.frame??0;
 const autoKey=storageKey+".auto",revKey=autoKey+".revision";
 let expected=0;try{expected=Number(stored(revKey))}catch{}
 let backupTimer,writing=false,dirty=false;
 function queue(){
   if(!options.cloud||!opened.size||!expected||!stored(revKey))return;
   dirty=true;
   clearTimeout(backupTimer);
   backupTimer=setTimeout(sync,1200);
 }
 async function sync(){
   if(writing||!dirty)return;
   const rev=expected;if(!rev||!stored(revKey))return;
   dirty=false;writing=true;
   try{
     const copy=await options.cloud(rev,local());
     if(stored(revKey)===String(rev))localStorage.setItem(revKey,String(copy.revision));
     expected=copy.revision;remote=copy;localStorage.setItem(autoKey,"Binder backed up · "+new Date().toLocaleString());
   }catch(err){
     if(err.message==="conflict"&&stored(revKey)===String(rev))localStorage.removeItem(revKey);
     const reason=err.message==="conflict"?"Cloud changed · merge before saving":"Backup pending · check connection and save again";
     try{localStorage.setItem(autoKey,reason)}catch{}msg(reason);
   }finally{writing=false;if(dirty)queue()}
 }
 const artPrefix="locker.offline.thumb.";
 const offlineOwner="locker.offline.owner";
 const allowedOffline=()=>p.offline && stored(offlineOwner)===storageKey;
 p.offline=!!allowedOffline();
 function thumbnail(img){
   if(!allowedOffline()||!img?.dataset?.print||!img.naturalWidth)return;
   try{
    const canvas=document.createElement("canvas");canvas.width=68;canvas.height=90;
    const ratio=Math.min(68/img.naturalWidth,90/img.naturalHeight);
    const w=img.naturalWidth*ratio,h=img.naturalHeight*ratio;
    const ctx=canvas.getContext("2d");ctx.fillStyle="#353840";ctx.fillRect(0,0,68,90);
    ctx.drawImage(img,(68-w)/2,(90-h)/2,w,h);
    const url=canvas.toDataURL("image/jpeg",.63);
    localStorage.setItem(artPrefix+storageKey+"."+img.dataset.print,url.split(",")[1]);
   }catch{}
 }
 ui.addEventListener?.("load",e=>thumbnail(e.target),true);
 function snapshot(){
   if(!allowedOffline())return;
   const list=owned().map(n=>[serial(n),label(slot(id(n)),id(n)),issue(n)+" · #"+id(n)+(cases[n]?" · "+frames[frame(n)]+" "+cases[n].code:""),stars.has(n),artPrefix+storageKey+"."+n]);
   localStorage.setItem("locker.reader."+storageKey,JSON.stringify(list));
 }
 function begin(n){
   if(!opened.has(Math.floor(n/10)))return;
   current=n;draft={design:0,frame:0,grade:10,title:label(slot(id(n)),id(n)).slice(0,32),sign:"",code:code(),...cases[n]};
   draft.marks=Array.isArray(draft.marks)&&draft.marks.length===4&&draft.marks.every(v=>Number.isInteger(v)&&v>0&&v<=10)?draft.marks.slice():Array(4).fill(draft.grade);
   draft.grade=scorePrint(draft.marks);
   tab="Grade";go("lab");
 }
 function certificate(){
   const canvas=document.createElement("canvas");
   canvas.width=1450;canvas.height=900;
   const c=canvas.getContext("2d"),metal=inks[draft.frame];
   c.fillStyle="#101112";c.fillRect(0,0,1450,900);
   c.strokeStyle=metal;c.lineWidth=3;c.strokeRect(30,30,1390,840);
   c.save();c.globalAlpha=.18;
   for(let i=0;i<70;i++){
     c.beginPath();c.ellipse(1120,323,205,135,i*.09,0,Math.PI*2);c.stroke();
   }
   c.restore();
   function line(str,x,y,size,w,colour=metal){
     c.font="bold "+size+"px monospace";
     c.fillStyle="#000";c.fillText(str,x+2,y+3,w);
     c.fillStyle=colour;c.fillText(str,x,y,w)
   }
   line("LOCKER    /    MOTOR CLUB     +     PERSONAL GRADE",85,130,34,1260);
   line(draft.title||"Untitled",85,293,76,786,"white");
   line(serial(current)+"   /   "+frames[draft.frame],85,380,38,770);
   line(draft.grade+" / 10",960,332,70,316);
   line(grades[draft.grade],990,392,32,260,"white");
   marks.forEach((k,i)=>{line(k,85+i*335,585,32,280);line(draft.marks[i]+" / 10",85+i*335,655,47,290,"white")});
   line(draft.code,85,802,31,650);line(draft.sign,795,802,34,590);
   canvas.toBlob(blob=>{
     if(!blob)return msg("Certificate unavailable");
     const a=document.createElement("a");a.download=draft.code+".png";a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
   })
 }
 function shell(n,d){
   return holder({...d,ink:inks[d.frame],metal:frames[d.frame]},serial(n),issue(n))
 }
 function print(n,large=false){
   const i=Math.floor(n/10);
   const face=plate(n,printInfo(i,n%10),cardName(n),portrait(n));
   const art=large?face:face.replace('width="800" height="1168"','width="320" height="467"');
   return '<div class="card mount8 study9" style="--acid:'+sets[i][2]+';--deep:'+sets[i][3]+'">'+art+reverseFace(i,n,true)+'</div>'
 }
 function gallery(list){
  return '<div class="mini">'+list.slice(0,12).map(n=>{
   const d=cases[n];
   return `<button data-lab="grade:${n}" style="--metal:${d?inks[frame(n)]:"#687284"}">
    ${d?`<span class="slabMini"><img class="shellArt" alt="" src="${shell(n,d)}"><span class="window9">${print(n)}</span></span><em>${d.grade} / 10 · ${frames[frame(n)]}</em>`:`<small>${serial(n)} ${stars.has(n)?"♥":""}</small><span class="loose9">${print(n)}</span>`}
    <b>${d?esc(d.title):cardName(n)}</b></button>`
  }).join("")+"</div>";
 }
 function grade(){
  if(!draft)return "";
  const i=Math.floor(current/10),j=current%10;
  return `<div class="work"><div class="plinth bench"><div class="case" style="--metal:${inks[draft.frame]}">
  <img class="shellArt" alt="Locker personal grade"><div class="lid"></div>
  <div class="stage9 window9">${print(current,true)}<i class="signed9"></i></div>
  </div></div>
  <div class="editor"><h2>${issue(current)} · #${id(current)}</h2><div class="report9"><strong id="grade9"></strong><span>LOCKER　 /　 PERSONAL GRADE</span><small>${draft.code}</small></div>
  <div class="roomTools">${button("expand","Enlarge")+button("sweep","Sweep light")+button("reverse","Show back")+button("grid","Guides")+button("zoom","2.5× loupe")}</div>
  <small id="hint9">Drag to turn · Enable the loupe to move across the print</small>
  <div class="marks9">${marks.map((label,i)=>`<label>${label}<output>${draft.marks[i]}</output><input data-mark="${i}" type="range" min="1" max="10" step="1" value="${draft.marks[i]}"><small>${checks[i]}</small></label>`).join("")}</div>
  <details class="rubric9"><summary>Inspection guide & scoring</summary>
  <p>Start at 10 for a clean, evenly framed print. Use 9 for a tiny flaw, 7–8 for light wear, 5–6 for visible imperfections, 3–4 for repeated wear and 1–2 for major damage.</p>
  <p>Compare the margins at the printed frame, ignoring deliberate artwork bleeds. Use 10 for up to 55/45 on the front and 75/25 on the back. Lower your centring score for larger differences.</p>
  <p>Round the average to the nearest point, at most one above the lowest mark. All four must be perfect for a 10. This is your own digital assessment.</p></details>
  <label>Inspection light<input id="lamp" type="range" min="0" max="100" value="36"></label>
  <label>Elevation<input id="pitch" type="range" min="-30" max="30" value="0"></label>
  <label>Card template<select id="design">${["Orbit","Rose print","Blueprint"].map((x,i)=>`<option value="${i}" ${draft.design===i?"selected":""}>${x}</option>`).join("")}</select></label>
  <label>Engraving<input maxlength="32" id="engraving" value="${esc(draft.title)}"></label>
  <label>Signature<input maxlength="24" id="signature" value="${esc(draft.sign)}" placeholder="Optional initials"></label>
  <div class="materials16">${frames.map((f,i)=>`<button style="--sample:${inks[i]}" data-lab="frame:${i}">${f}</button>`).join("")}</div>
  <label>Rotate case<input type="range" min="-72" max="72" value="0" id="spin"></label>
  <div class="roomTools">${button("save","Seal & display") +button("certificate","Certificate PNG")+button("png","Export PNG")+button("inspect","Inspect print")}</div></div></div>`
 }
 function search(){
  const q=query.trim().toLowerCase();
  const results=Object.entries(catalog||{}).flatMap(([k,ids])=>ids.map(n=>[k,n])).filter(([k,n])=>!q||String(n).includes(q)||String(label(k,n)).toLowerCase().includes(q));
  return `<p>${results.length} catalogue ${results.length===1?"entry":"entries"} · Tap to preview</p><div class="mini">${results.slice(12*page,12*page+12).map(([k,n])=>{
   const src=options.image([[k,n]],0);
   return `<button data-lab="try:${esc(k)}:${n}"><small>${esc(k)} #${n}</small>${src?'<img alt="" loading="lazy" src="'+esc(src)+'">':""}<b>${esc(label(k,n))}</b></button>`
  }).join("")}</div><div class="roomTools">${page?button("prev","Previous"):""}${12*page+12<results.length?button("next","Next"):""}</div>`
 }
 function view(){
  if(tab==="Grade")return grade();
  if(tab==="Choose")return !owned().length?'<p>Open a pack to start grading your prints.</p><div class="roomTools">'+button("packs","Browse packs")+"</div>":"<p>Pick a print to customise</p>"+gallery(owned().slice(page*12))+'<div class="roomTools">'+(page?button("prev","Previous"):"")+(owned().length>(page+1)*12?button("next","Next"):"")+"</div>";
  if(tab==="Find")return `<label>Find an item by ID or name<input type="search" id="find" placeholder="e.g. 2546" value="${esc(query)}"></label><div id="results">${search()}</div>`;
  if(tab==="Compare"){
   const select=(key,n)=>`<select id="${key}" aria-label="Outfit ${key}">${looks.map((_,i)=>`<option value="${i}" ${n===i?"selected":""}>${i?esc(options.names[i-1]||"Fit "+i):"Current"}</option>`).join("")}</select>`;
   if(looks.length<2)return '<p>Save another outfit in Studio to compare looks.</p><div class="roomTools">'+button("colour:0","Sample current palette")+'</div><div class="samples"></div>';
   return `<div class="roomTools">${select("left",a)}${select("right",b)}</div><div class="split"><img alt="Right outfit" src="${esc(options.look(b))}"><img alt="Left outfit" src="${esc(options.look(a))}"></div><input type="range" aria-label="Compare outfits" id="wipe"><p>${looks.length<2?"Save another fit in Studio to compare looks.":"Slide to compare · Colours sampled from each render"}</p><div class="roomTools">${button("colour:"+a,"Left palette")+button("colour:"+b,"Right palette")}</div><div class="samples"></div>`;
  }
  if(tab==="Settings"){
    return `<h2>Atmosphere</h2><div class="roomTools">${["Classic","Hologram","Seasonal"].map((t,i)=>button("theme:"+i,(i===(p.theme||0)?"✓ ":"")+t)).join("")}</div><div class="roomTools">${button("cursor","Cursor "+(p.cursor?"on":"off"))+button("buzz","Haptics "+(p.buzz?"on":"off"))+button("sound","Sound "+(options.sound?"on":"off"))}</div>
    ${options.cloud?`<h2>Take Locker with you</h2><p>Offline keeps print details and small previews of cards viewed in the binder on this device, until sign-out. Turn off to erase them.</p><div class="roomTools">${button("install","Install app")+button("offline",p.offline?"Remove offline list":"Enable offline list")}</div>
    <h2>Encrypted collection backup</h2><p>Includes opened packs, binder, favourites and personal cases for this avatar style. Save once to enable automatic backups on this device. Daily snapshots kept for seven days.</p><div class="roomTools">${button("check","Check backup")}${remote?button("upload","Save to cloud")+(remote.revision?button("restore","Merge into device"):""):""}</div><p>${remote?.revision?remote.packs.length+" packs · "+new Date(remote.updated).toLocaleString():""}</p><p>${esc(stored(autoKey)||"Automatic backups off")}</p><div class="roomTools">${stored(revKey)?button("stopBackup","Pause automatic backups"):""}${(remote?.history||[]).map(x=>button("past:"+x.revision,"Merge "+new Date(x.updated).toLocaleDateString()+" · "+x.count+" packs")).join("")}</div>`:"<p>Installation and backup are available in private Locker.</p>"}`;
  }
  const saved=owned().filter(n=>cases[n]),recent=Object.keys(dates).map(Number).filter(i=>opened.has(i)).sort((i,j)=>dates[j]-dates[i]).slice(0,3);
  const fav=owned().filter(n=>stars.has(n));
  return `<div class="bench8"><div><small>Personal editions</small><h2>Make your mark</h2><p>${saved.length} sealed　 /　 ${owned().length} collected　 /　 ${fav.length} loved</p><div class="roomTools">${button("create","Grade a print")+button("binder","All prints")}</div></div>${saved.length?`<div class="sample8 featureSlab" aria-hidden="true"><img class="shellArt" alt="" src="${shell(saved[0],cases[saved[0]])}"><div class="window9">${print(saved[0])}</div></div>`:`<div class="sample8" aria-hidden="true">${owned().length?print(owned()[0]):"LKR"}</div>`}</div>
  <h2>Display cabinet · ${saved.length}</h2>${saved.length?'<div class="cabinet">'+gallery(saved.slice(page*12))+'</div>'+"<div class=roomTools>"+(page?button("prev","Previous"):"")+(saved.length>(page+1)*12?button("next","Next"):"")+"</div>":"<p>Choose a collected print to create a signed edition.</p>"}
  <h2>Favourites</h2><div class="reel">${fav.length?fav.map(n=>`<button data-lab="inspect:${n}">${portrait(n)}${cardName(n)}</button>`).join(""):"<p>Tap the heart on a print to add it here.</p>"}</div>
  <h2>Recently discovered</h2>${recent.length?recent.map(i=>`<p>${sets[i][0]} · ${new Date(dates[i]).toLocaleDateString()}</p>`+gallery(range(i*10,10))).join(""):gallery(owned().slice(-6))+"<p>Discovery dates start with your next new pack.</p>"}`
 }
 function pane(){
  return `<main class="room lab lab8" data-panel="${esc(tab)}"><small>LKR　 /　 EDITION WORKSHOP</small><h1>${tab==="Grade"?"Grading Studio":tab==="Choose"?"Select a print":tab==="Showcase"?"Collector Lab":tab}</h1><div class="roomTools">${["Choose","Showcase","Find","Compare","Settings"].map(t=>button("tab:"+t,(tab===t?"✓ ":"")+(t==="Choose"?"Grade":t))).join("")}</div><output role="status"></output>${view()}</main>`;
 }

 const q=s=>ui.querySelector(".lab "+s);
 function paint(){
  const box=q(".case");
  box.style.setProperty("--metal",inks[draft.frame]);
  box.dataset.frame=String(draft.frame);box.dataset.design=String(draft.design||0);
  ui.querySelectorAll('[data-lab^="frame:"]').forEach((b,i)=>b.setAttribute("aria-pressed",String(i===draft.frame)));
  q(".case .shellArt").src=shell(current,draft);
  q(".case .shellArt").alt="Locker personal grade "+draft.grade+" / 10 · "+draft.title;
  q(".report9 span").textContent="PERSONAL GRADE · "+frames[draft.frame].toUpperCase();
  q(".signed9").textContent=draft.sign;
  q("#grade9").textContent=draft.grade+" · "+grades[draft.grade];
 }
 function mount(){
   if(tab==="Grade"){
    paint();
    for(const input of ui.querySelectorAll("[data-mark]"))input.oninput=()=>{
      draft.marks[Number(input.dataset.mark)]=Number(input.value);
      input.parentElement.querySelector("output").textContent=input.value;
      draft.grade=scorePrint(draft.marks);paint();
    };
    q("#signature").oninput=e=>{draft.sign=e.target.value;paint()};
    q("#engraving").oninput=e=>{draft.title=e.target.value;paint()};
    const spin=q("#spin"),rotate=()=>{q(".case").style.transform="rotateY("+spin.value+"deg)";q(".case").style.setProperty("--depth",(-Number(spin.value)*.075)+"px")};
    const pitch=q("#pitch"),lamp=q("#lamp"),box=q(".case");
    const light=()=>{box.parentElement.style.setProperty("--beam",lamp.value+"%");box.style.setProperty("--lamp",Math.min(115,Math.max(-15,+lamp.value-Number(spin.value)*.7))+"%");q(".bench").style.setProperty("--beam",lamp.value+"%")};
    const adjust=()=>{rotate();box.style.transform+=" rotateX("+pitch.value+"deg)";light()};
    q("#design").onchange=e=>{draft.design=Number(e.target.value);paint()};
    spin.oninput=pitch.oninput=adjust;lamp.oninput=light;adjust();
    const base=q(".plinth");let start;
    base.onpointerdown=e=>{start=e.clientX-Number(spin.value)*2;base.setPointerCapture(e.pointerId)};
    base.onpointermove=e=>{
      if(box.classList.contains("zoom")){
        const r=q(".stage9").getBoundingClientRect(),pct=v=>Math.max(0,Math.min(100,v*100))+"%";
        q(".study9").style.transformOrigin=pct((e.clientX-r.left)/r.width)+" "+pct((e.clientY-r.top)/r.height);
        return;
      }
      if(base.hasPointerCapture(e.pointerId)){spin.value=(e.clientX-start)/2;adjust()}};
   }
   if(tab==="Find")q("#find").oninput=e=>{query=e.target.value;page=0;q("#results").innerHTML=search()};
   if(tab==="Compare"&&looks.length>=2){
    q("#wipe").oninput=e=>q(".split").style.setProperty("--cut",e.target.value+"%");
    q("#left").onchange=e=>{a=Number(e.target.value);go("lab")};
    q("#right").onchange=e=>{b=Number(e.target.value);go("lab")};
   }
 }
 async function act(btn){
  const [op,arg,num]=btn.dataset.lab.split(":"),n=Number(arg);
  const refresh=()=>go("lab");
  if(op==="tab"){page=0;tab=arg;refresh()}
  if(op==="prev"||op==="next"){page+=op==="prev"?-1:1;refresh()}
  if(["zoom","reverse","grid"].includes(op)){
    const on=q(".case").classList.toggle(op==="reverse"?"rear9":op);btn.setAttribute("aria-pressed",String(on));
    if(op==="reverse")btn.textContent=on?"Show front":"Show back";
    if(op==="zoom")q("#hint9").textContent=on?"Move over the card to inspect details":"Drag to turn · Enable the loupe to move across the print";
    return;
  }
  if(op==="certificate"){certificate();return}
  if(op==="expand"){
    const bench=q(".bench");
    const big=bench.classList.toggle("expanded");
    btn.textContent=big?"Fit to screen":"Enlarge";
    btn.setAttribute("aria-pressed",String(big));
    bench.scrollIntoView({block:"center"});return
  }
  if(op==="sweep"){
    if(btn.dataset.running)return;btn.dataset.running="1";
    const lamp=q("#lamp"),start=performance.now(),from=+lamp.value;
    if(options.quiet||matchMedia("(prefers-reduced-motion:reduce)").matches){
      lamp.value=from>=50?12:88;lamp.oninput();delete btn.dataset.running;return
    }
    btn.disabled=true;
    function move(t){
      if(!lamp.isConnected)return;
      const f=Math.min(1,(t-start)/2200);
      lamp.value=f<.25?from*(1-f*4):f<.75?(f-.25)*200:100+(from-100)*(f-.75)*4;
      lamp.oninput();
      if(f<1)requestAnimationFrame(move);else {delete btn.dataset.running;btn.disabled=false}
    }
    requestAnimationFrame(move);return
  }
  if(op==="frame"){draft.frame=n;paint()}
  if(op==="grade")begin(n);
  if(op==="create"){if(!owned().length){msg("Open a pack to create your first edition.");return}tab="Choose";page=0;refresh()}
  if(op==="packs")go("shelf");
  if(op==="binder")go("binder");
  if(op==="inspect")inspectCard(arg==null?current:n,"lab");
  if(op==="try"){
    const ids=[[arg,Number(num)]];
    if(!options.canWear(ids))return msg("This layer is locked or unavailable.");
    close(true);options.wear(ids)
  }
  if(op==="save"){
   const box=q(".case"),serialBefore=draft.code;
   box?.classList.remove("grid","zoom","rear9");
   if(box&&!options.quiet&&!matchMedia("(prefers-reduced-motion:reduce)").matches){
     box.classList.add("seal");
     box.closest(".work").querySelectorAll("button,input,select").forEach(el=>el.disabled=true);
     box.scrollIntoView({block:"center",behavior:"smooth"});
     await new Promise(done=>setTimeout(done,1750*(options.pace||1)));
     if(!box.isConnected||draft.code!==serialBefore)return;
     box.closest(".work").querySelectorAll("button,input,select").forEach(el=>el.disabled=false);
   }
   try{
     if(!JSON.parse(localStorage.getItem(storageKey)||"[]").includes(Math.floor(current/10))){
       msg("Save the pack on this device before sealing a print.");return
     }
   }catch{msg("Pack storage unavailable. Check your browser storage.");return}
   const previous=cases[current];
   cases[current]={...draft,marks:draft.marks.slice()};
   if(!save()){
     if(previous)cases[current]=previous;else delete cases[current];
     box?.classList.remove("seal");msg("Could not seal this print. Check storage or reopen the binder.");return
   }
   tab="Showcase";page=Math.floor(owned().filter(n=>cases[n]).indexOf(current)/12);refresh();msg("Sealed · "+draft.code);
  }
  if(op==="png"){
    const i=Math.floor(current/10),j=current%10;
    await options.exportPrint(layers(i,j),0,-1,sets[i],serial(current),printInfo(i,j).title,formats[j],{...draft,ink:inks[draft.frame],metal:frames[draft.frame]});
    msg("PNG ready");
  }
  if(op==="colour"){
    const colors=await options.sample(n);
    q(".samples").innerHTML=colors.map(hex=>`<span style="border-top:26px solid ${hex}">${hex}</span>`).join("");
  }
  if(op==="check"){remote=await options.cloud();refresh();msg(remote.revision?"Cloud copy found. Merging keeps local case edits.":"No cloud backup yet.")}
  if(op==="stopBackup"){localStorage.removeItem(revKey);localStorage.removeItem(autoKey);dirty=false;refresh()}
  if(op==="upload"){
    if(writing)return msg("Backup in progress. Try again shortly.");
    clearTimeout(backupTimer);dirty=false;
    if(!opened.size)return msg("Open a pack before backing up.");
    if(!save(false))throw Error();const snapshot=JSON.parse(local());
    if(!snapshot.packs.length)return msg("Open a pack before backing up.");
    if(remote.revision&&remote.packs.some(i=>!opened.has(i)))return msg("Merge missing cloud packs first.");
    if(remote.revision&&!confirm("Replace the cloud backup with this device’s collection?"))return;
    remote=await options.cloud(remote.revision,JSON.stringify(snapshot));expected=remote.revision;localStorage.setItem(revKey,String(remote.revision));localStorage.setItem(autoKey,"Binder backed up · "+new Date().toLocaleString());refresh();msg("Backup saved. Automatic backups enabled.");
  }
  if(op==="restore"||op==="past"){
   const copy=op==="past"?await options.cloud(undefined,undefined,n):remote;
   const original=localStorage.getItem(storageKey);
   const existing=JSON.parse(original||"[]");
   if(existing.some(i=>!opened.has(i)))return msg("Another window added packs. Reopen the card room to merge.");
   const empty=!opened.size,other=copy.room;
   for(const i of copy.packs)opened.add(i);
   for(const i of other.stars)stars.add(i);
   Object.assign(cases,{...other.cases,...cases});Object.assign(dates,{...other.dates,...dates});
   if(empty)Object.assign(data,other,{cases,dates});
   merge(other,empty);
   localStorage.setItem(storageKey,JSON.stringify([...opened]));
   if(!save(false)){
     if(original===null)localStorage.removeItem(storageKey);else localStorage.setItem(storageKey,original);
     opened.clear();existing.forEach(i=>opened.add(i));
     throw Error()
   }
   refresh();msg("Merged into the device. Existing local cases kept.");
  }
  if(op==="install"){
    if(install){await install.prompt();install=null}
    else msg("Use your browser menu → Install app or Share → Add to Home Screen.")
  }
  if(["sound","cursor","theme","buzz","offline"].includes(op)){
    if(op==="sound"){options.sound=!options.sound;options.toggle(options.sound)}
    else if(op==="theme")p.theme=n;
    else if(op==="offline"){
     if(!p.offline){await navigator.serviceWorker.register("/locker-reader-worker.js");await navigator.serviceWorker.ready;localStorage.setItem(offlineOwner,storageKey);p.offline=true;snapshot()}
     else{localStorage.removeItem(offlineOwner);localStorage.removeItem("locker.reader."+storageKey);p.offline=false;for(const k of Object.keys(localStorage))if(k.startsWith(artPrefix))localStorage.removeItem(k)}
    }else p[op]=!p[op];
    localStorage.setItem(settings,JSON.stringify(p));ambience();document.body.dataset.cursor=p.cursor?"yes":"no";refresh();
    if(op==="buzz"&&!navigator.vibrate)msg("Haptics are unavailable on this device.");
  }
 }
 function handle(btn){
  if(!btn.dataset.lab)return false;
  btn.disabled=true;
  act(btn).catch(e=>msg(e.message==="conflict"?"Cloud copy changed. Check backup again.":"Could not complete that action. Check connectivity, storage and avatar availability.")).finally(()=>{btn.disabled=false});
  return true;
 }
 function feedback(){
   if(p.buzz||options.vibrate)navigator.vibrate?.(12);
   if(options.sound)fx();
 }
 function record(i){
   dates[i]=Date.now();save();
   const g=groupOf[i];
   if([...opened].filter(k=>groupOf[k]===g).length===groups[g][2])return groups[g][0];
 }
 return {queue,offline:()=>p.offline,theme:()=>p.theme||0,pane,begin,mount,handle,feedback,record,snapshot};
}
