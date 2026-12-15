import {sets,emblem} from "./series";

const formats=[["Pocket tin",2],["Booster bundle",6],["Collector chest",9],["Counter display",36]];
export function packaging(action,opened,render,changePage){
 let type=1,volume=0,lift=false;
 const size=()=>formats[type][1];
 const count=()=>Math.ceil(sets.length/size());
 function view(){
  const first=volume*size(),[name,n]=formats[type];
  const ids=Array.from({length:Math.min(n,sets.length-first)},(_,k)=>first+k);
  const [title,,ink,base]=sets[first];
  return `<main class="room crates9 kind${type}" style="--acid:${ink};--deep:${base}">
  <div class="roomTools">${formats.map(([title,num],i)=>action("kind:"+i,title+" · "+num,'aria-pressed="'+(type===i)+'"')).join("")}</div>
  <div class="roomTools">${action("lot:-1","←",'aria-label="Previous volume"')}<b>${name}　${volume+1} / ${count()}</b>${action("lot:1","→",'aria-label="Next volume"')}</div>
  <div class="counter9 ${lift?"unboxed":""}">
  <button class="carton9" data-room="unbox" aria-expanded="${lift}" aria-label="${lift?"Close":"Open"} ${name}">
  <span class="inside9" aria-hidden="true">${ids.slice(0,7).map((i,j,a)=>`<span style="--i:${j-(a.length-1)/2};--foil:${sets[i][2]}">${emblem(i)}<b>${sets[i][0]}</b></span>`).join("")}</span>
  <span class="packFace9"><small>LOCKER®　 /　 ${ids.length} PACKS</small>${emblem(first)}<strong>${title}</strong></span>
  <span class="lid9">${name}</span></button></div>
  <div class="roomTools">${action("unbox",lift?"Close box":"Open box",'class="primary"')}<span>${ids.filter(i=>opened.has(i)).length} / ${ids.length} opened</span></div>
  <p>Fixed contents · ${ids.length*10} prints${ids.length<n?" · End of series":""}</p>
  ${lift?`<div class="inventory9">${ids.map((i,j)=>action("pack:"+i,emblem(i)+"<b>"+sets[i][0]+"</b><small>"+(opened.has(i)?"Replay":"Select pack")+"</small>",`style="--foil:${sets[i][2]};--delay:${Math.min(j,8)*45}ms"`)).join("")}</div>`:""}
  </main>`;
 }
 function handle(act,v){
  if(act==="kind"){volume=Math.floor(volume*size()/formats[v][1]);type=v;lift=false}
  else if(act==="lot"){volume=(volume+v+count())%count();lift=false}
  else if(act==="unbox")lift=!lift;
  else if(act==="benchPack"){changePage("desk",v);return true}
  else return false;
  render();return true;
 }
 return {view,handle}
}
export function daybook(set,opened,stars,action){
 const recent=[...opened].reverse().filter(i=>i!==set).slice(0,3);
 if(!recent.length)recent.push(...[1,2,3].map(i=>(set+i)%sets.length));
 const pinned=[...stars].filter(n=>opened.has(Math.floor(n/10))).slice(-3);
 return `<div class="daybook9"><section><small>${opened.size>1?"RECENT PACKS":"ON DECK"}</small>
 ${recent.map(i=>action("benchPack:"+i,emblem(i)+sets[i][0],'style="color:'+sets[i][2]+'"')).join("")}</section>
 <section class="ledger9"><small>PRINT REGISTER</small><strong>${opened.size*10} / 760</strong><progress value="${opened.size}" max="76"></progress>
 ${action("nav:boxes","Browse boxes ↗")}${action("nav:binder","Filed prints ↗")}</section>
 <section><small>★　${pinned.length?"PINNED":"WORKSTATION"}</small>
 ${pinned.map(n=>action("inspect:"+n,sets[Math.floor(n/10)][0]+" · "+(1+n%10))).join("")}
 ${action("nav:lab","Grading lab ↗")}${!pinned.length?action("nav:series","Series guide ↗"):""}</section></div>`
}
export const atelierCSS=`
nav[aria-label=Editions]{display:flex;flex-wrap:wrap;justify-content:center}
nav[aria-label=Editions] button{flex:1 0 auto;padding-inline:9px;min-width:0}
.crates9{text-align:center}.counter9{perspective:920px;width:min(96%,530px);margin:auto;display:grid;place-items:center;aspect-ratio:1.34;background:radial-gradient(ellipse at 50% 77%,var(--deep),transparent 69%)}
.room button.carton9,.room button.carton9:hover{display:block;position:relative;width:61%;aspect-ratio:1.43;padding:0;container-type:inline-size;transform:rotateX(-18deg) rotateY(-28deg);transform-style:preserve-3d;background:none;border:none;box-shadow:0 18px 22px #0007;border-radius:0}
.carton9>*{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
.packFace9,.lid9,.carton9:after{color:var(--acid);background:repeating-radial-gradient(circle at 75% 35%,transparent 0 5px,#fff1 6px 7px),linear-gradient(130deg,#16151a,var(--deep));border:1px solid #fff6}
.packFace9{flex-direction:column;box-shadow:inset 0 0 0 1.8cqw #04040a88,inset 0 0 0 2cqw var(--acid)}
.packFace9 svg{width:48%;height:54%}.packFace9 strong{font:900 8cqw/1 system-ui;text-transform:uppercase}.packFace9 small{font:700 3cqw monospace;letter-spacing:.45cqw;color:white}
.lid9{inset:0 0 auto;height:40%;transform-origin:top;transform:rotateX(90deg);font:900 8cqw system-ui;text-transform:uppercase}
.carton9:after{content:"";position:absolute;inset:0 auto 0 100%;width:28%;transform-origin:left;transform:rotateY(90deg);filter:brightness(.63)}
.kind0 .carton9:after{display:none}.kind0 .carton9 .packFace9{border-radius:12cqw;background:linear-gradient(125deg,#92929a,#fff,var(--acid),#656879);color:#15171a;box-shadow:inset 0 0 0 2px #fff9,inset 0 -7px 5px #0004,0 11px #71727c}
.kind0 .packFace9 small{color:inherit}.kind0 .carton9 .lid9{display:none}
.room.kind1 button.carton9{width:48%;aspect-ratio:1.04}.kind1 .packFace9{background:repeating-linear-gradient(45deg,#0003 0 3px,transparent 3px 11px),linear-gradient(45deg,var(--deep),#221835)}
.kind2 .packFace9{border:4px double #debf75;background:radial-gradient(ellipse, var(--deep),#0b0d16 80%);color:#f2cf84}.kind2 .lid9{color:#f2cf84}
.room.kind3 button.carton9{width:70%;aspect-ratio:2}.kind3 .packFace9{background:linear-gradient(115deg,var(--deep) 67%,var(--acid) 67% 72%,#151317 72%)}
.inside9{transform:translateZ(-4px)}
.inside9 span{width:40%;aspect-ratio:.69;color:var(--foil);background:linear-gradient(120deg,#15151e 15%,var(--deep),#16151e);position:absolute;box-shadow:0 3px 14px #0008;display:grid;place-items:center;border-block:1.5cqw double;border-inline:1px solid;border-radius:3px;font-size:4cqw}
.inside9 svg{width:80%}
.unboxed .carton9{animation:tip9 .65s both}.unboxed .lid9{animation:lift9 .69s both}
.unboxed .inside9 span{animation:fan9 .7s .36s both}.unboxed .packFace9{clip-path:inset(38% 0 0);animation:drop9 .6s both}
.kind0 .unboxed .packFace9,.kind1 .unboxed .packFace9{animation:slide9 .72s both;clip-path:none}
@keyframes slide9{to{transform:translateX(-70%) rotate(-14deg);opacity:0}}
@keyframes tip9{to{transform:translateY(23%) scale(.88) rotateX(-12deg) rotateY(7deg)}}
@keyframes lift9{from{transform:rotateX(90deg)}to{transform:rotateX(192deg);opacity:0}}
@keyframes drop9{from{clip-path:inset(0)}}
@keyframes fan9{from{opacity:0}to{transform:translate(calc(var(--i)*43%), -53%) rotate(calc(var(--i)*6deg))}}
.inventory9,.daybook9{display:grid;width:min(100%,880px);grid-template-columns:repeat(auto-fit,minmax(min(132px,43%),1fr));gap:10px;margin:12px auto}
.room .inventory9 button{display:grid;justify-items:center;gap:4px;white-space:normal;animation:unfold9 .38s var(--delay) both;border-top:3px double var(--foil);background:linear-gradient(135deg,#ffffff15,transparent),#111217;color:white}
.inventory9 svg{width:58px;height:58px;color:var(--foil)}.inventory9 small{color:var(--foil)}
@keyframes unfold9{from{opacity:0;transform:translateY(16px)}}
.daybook9{grid-template-columns:repeat(3,minmax(0,1fr));margin-block:8px;text-align:left}
.daybook9 section{display:flex;flex-direction:column;align-items:stretch;gap:5px;padding:14px;background:linear-gradient(140deg,#2c2d32,#111216);box-shadow:0 9px 14px #0005,inset 1px 1px 0 #fff3;border-radius:14px;color:white}
.daybook9 small{font:11px monospace;color:#dedee4;letter-spacing:1px}.daybook9 svg{width:26px;height:26px}
.room .daybook9 button{display:flex;align-items:center;gap:8px;white-space:normal;font-size:12px;min-height:36px;background:#09091388;border:1px solid #fff1;color:white}
.daybook9 progress{width:100%;accent-color:var(--acid)}
.workbench .mat{background-color:#15161c;box-shadow:inset 0 0 90px #0008,0 1px #888,0 7px #0a0808,0 15px 24px #0005}
.workbench .mat:after{content:"LKR　✳　01";position:absolute;bottom:6%;right:6%;font:11px monospace;color:#fff8;pointer-events:none}
@container(max-width:600px){.daybook9{grid-template-columns:1fr 1fr}.daybook9 section:last-child{grid-column:1/-1;display:flex;flex-direction:row;flex-wrap:wrap;align-items:center}.daybook9 section{padding:9px}.room .daybook9 button{padding:4px 7px}.room .daybook9 svg{width:16px}}
.portfolio .bookCase .board,.portfolio .bookCase .board:hover{background:radial-gradient(ellipse at 22% 8%,#ffffff18,transparent 70%),linear-gradient(90deg,#0303128c,#fff1 4%,#0008 7%,transparent 10%,transparent 94%,#0007),repeating-linear-gradient(37deg,#0002 0 1px,transparent 1px 3px),repeating-linear-gradient(-37deg,#fff1 0 1px,transparent 1px 3px),var(--leather);box-shadow:inset 0 0 2cqw #0008,inset 0 2px 3px #fffc,0 3px #161722,0 6px #696975,0 9px #21212c,0 12px var(--leather)}
.portfolio .back .board{background-position:center;box-shadow:inset -6px 0 14px #0009,0 6px #171721,0 9px #89898c,0 13px var(--leather)}
.relief9{position:absolute;inset:0;width:100%;height:100%;color:var(--gold);filter:drop-shadow(0 1px 0 #070811) drop-shadow(0 -1px 0 #ffffff40)}
.relief9 text{stroke:none;fill:currentColor;text-anchor:middle;font-family:Georgia,serif}
.bookCase:before{content:"";position:absolute;inset:3px -4px -7px;border-radius:5cqw;background:repeating-linear-gradient(to bottom,#222 0 2px,#999 2px 3px,#17171d 3px 5px);z-index:-1}
.bindPage .binding{border:1px dashed #ffffff6b;box-shadow:0 0 0 4px var(--leather),0 5px 0 4px #090913,0 13px 20px #0005;margin-block:10px}
.bindPage .binding .rings{height:98%;top:1%;border-radius:4px;background:linear-gradient(90deg,#0009,#ffffff19 14%,#0008 42%,#000a 58%,#fff2 88%,#0009);border-inline:1px dashed #fff4}
.bindPage .binding .rings:before,.bindPage .binding .rings:after{display:none}
.bindPage .binding .leaves{background:repeating-linear-gradient(45deg,#ffffff09 0 1px,transparent 1px 3px),#101116;padding:2%;gap:1.35%;box-shadow:inset 0 1px 2px #fff3,0 2px #25262e,0 3px #919198,0 5px #202029,0 6px #72727e,0 10px #15151b;position:relative}
.room.bindPage .binding .pocket:not(.missing):before{inset:2% auto 2% 0;width:6%;height:auto;border:0;border-left:1px solid #fff8;border-radius:40%;background:linear-gradient(90deg,#abc3cf55,transparent);box-shadow:-1px 0 2px #0007}
.room.bindPage .binding .leaves:nth-child(2) .pocket:not(.missing):before{left:auto;right:0;transform:scaleX(-1)}
.bindPage .binding .leaves:after{background:linear-gradient(109deg,transparent calc(var(--sheen,24%) - 18%),#dbedff20 var(--sheen,24%),transparent calc(var(--sheen,24%) + 3%)),linear-gradient(90deg,#0004,transparent 8%,transparent 94%,#fff1);z-index:6;mix-blend-mode:normal}
.room.bindPage .binding .pocket{border:1px dotted #99a9c47a;box-shadow:inset 0 1px #fff4,inset 0 -2px #0008,0 1px 1px #fff2}
.lab .work{align-items:start;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.lab .bench{position:sticky;top:12px;border-radius:20px;min-width:0;touch-action:none}
.room .case .stage9{container-type:size;min-height:0;min-width:0}
.room .case .study9{position:absolute;inset:0;margin:auto;width:min(99cqw,68cqh);height:auto;aspect-ratio:400/584;container-type:inline-size;rotate:none;translate:none;transform:none;overflow:hidden;border-radius:5%;box-shadow:1px 3px 5px #0006}
.room .case .study9 .verso,.case.rear9 .study9 .plate{display:none}
.room .case.rear9 .study9 .verso{display:flex;position:absolute;inset:0;transform:none;backface-visibility:visible}
.case.zoom .study9{transform:scale(2.5)}
.case.grid .study9:after{content:"";position:absolute;inset:5%;border:1px dashed #afffff;z-index:4;background:linear-gradient(90deg,transparent 49.7%,#fff8 50%,transparent 50.3%),linear-gradient(transparent 49.7%,#fff8 50%,transparent 50.3%);pointer-events:none}
.case .signed9{z-index:3}
.lab .report9,.lab .marks9,.rubric9{width:100%;color:white;text-align:left}
.lab .report9{display:grid;grid-template-columns:1fr auto;padding:14px;gap:6px;border:1px solid #ffe0aa70;border-radius:10px;background:linear-gradient(115deg,#34343d,#101217);font:10px monospace}
.lab .report9 strong{grid-column:1/-1;font:26px Georgia;color:#ffe0aa}
.report9 small{overflow-wrap:anywhere}
.marks9{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.lab .editor .marks9 label{min-width:0;width:auto;display:grid;grid-template-columns:1fr auto;gap:5px;align-content:start;padding:10px;border-radius:12px;background:#202329;font-size:13px}
.lab .marks9 output{color:var(--acid);font:bold 16px monospace}
.lab .editor .marks9 input,.lab .marks9 small{grid-column:1/-1;min-width:0;width:100%;padding:0}
.lab .marks9 small,.rubric9 p{font-size:12px;color:#c4c7d2;line-height:1.45}
.rubric9{background:#16181d;padding:10px;border-radius:8px}.rubric9 summary{cursor:pointer}
@container(max-width:680px){.lab .work{grid-template-columns:minmax(0,1fr)}.lab .bench{position:relative;top:0}.lab .marks9 label{font-size:12px}}
@media(prefers-reduced-motion:reduce){.crates9 *{animation-duration:1ms!important;animation-delay:0ms!important}}

.room.kind0 button.carton9{aspect-ratio:1.6}
.kind0 .unboxed .carton9:after,.kind1 .unboxed .carton9:after{display:none}
.kind1 .unboxed .inside9 span{animation-name:bundle9}
@keyframes bundle9{from{opacity:0}to{transform:translate(calc(var(--i)*43%), -27%) rotate(calc(var(--i)*8deg))}}
.kind3 .unboxed .inside9 span{animation-name:display9}
@keyframes display9{from{opacity:0}to{transform:translate(calc(var(--i)*39%), -36%) rotate(calc(var(--i)*6deg))}}
.room .carton9 .lid9{background:linear-gradient(120deg,var(--deep),#12141c);font-size:6.5cqw}
.room .carton9:after{background:repeating-linear-gradient(45deg,#fff1 0 2px,transparent 2px 8px),var(--deep)}
.room .inside9{background:radial-gradient(ellipse at bottom,var(--deep),#14141d);border:1px solid #fff4}
.kind0 .inside9{border-radius:12cqw}
.case.zoom .stage9{cursor:crosshair}
@container(max-width:680px){.lab .work .bench{position:sticky;top:0;z-index:5;background-color:#14151b}.lab .work .bench .case{width:clamp(129px,21dvh,215px)}}
@media(max-height:590px){.lab .work .bench{position:relative}}
`;
