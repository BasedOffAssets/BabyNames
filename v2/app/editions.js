// Fixed editorial sets. IDs refer to Locker's existing catalogue, never entitlements.
const sets = [
  ["Apex", "Track club", "#cbff40", "#038770", [2546,2841,2787]],
  ["Orbit", "After hours", "#79eaff", "#5b43ed", [2446,2571,2869]],
  ["Muse", "Royal garden", "#ff9aca", "#c63537", [2415,2875,2776]]
];
const art = {
  2546: '<path fill="url(#metal)" d="M34 114Q29 38 104 34Q166 31 176 110L114 133Z"/><path fill="url(#ink)" d="M34 114Q98 78 176 110L161 133L99 124Q22 166 10 137Z"/><path fill="white" d="M100 34Q126 49 123 96M34 114Q88 93 117 101Q67 111 10 137" fill-opacity=".2"/><path fill="currentColor" d="M77 50L95 50L77 71H91L56 93L68 73H56Z"/><circle cx="101" cy="32" r="6"/>',
  2787: '<path fill="url(#metal)" d="M28 115Q29 40 97 38Q169 36 172 114L190 125Q177 151 12 136V121Z"/><path fill="url(#ink)" d="M88 110L77 37Q94 26 118 35L116 110ZM26 114H174V124H26Z"/><path fill="none" d="M49 101L45 78M150 100L153 78"/><path fill="white" d="M90 88V71H98V63H106V71H114V79H106V87H98V79H90Z" stroke="none"/>',
  2571: '<path fill="url(#ink)" d="M26 120C32 73 34 38 100 34S171 76 174 119Z"/><path fill="none" stroke="white" opacity=".42" d="M50 100Q45 55 89 37M73 100Q71 48 98 36M111 102L105 35M148 105Q145 45 115 37"/><rect x="18" y="90" width="164" height="53" rx="13" fill="url(#metal)"/><rect x="78" y="97" width="44" height="39" rx="6"/><path fill="currentColor" stroke="none" d="M100 99L104 112L118 116L104 120L100 134L96 120L82 116L96 112Z"/>',
  2869: '<path fill="url(#metal)" d="M46 113L60 45Q68 29 100 46Q135 28 142 47L156 112Z"/><path d="M50 90Q99 103 151 90L156 112H46Z"/><path fill="url(#ink)" d="M6 89Q100 139 194 89Q187 151 100 140Q12 151 6 89Z"/><path fill="white" d="M100 81L115 100L100 117L85 100Z"/>',
  2875: '<path d="M97 61L89 35L100 31L108 60M41 115L52 144L160 137L170 109Z"/><path fill="url(#metal)" d="M27 122C-14 108 34 52 98 48S216 100 166 121Q92 112 27 122Z"/><path fill="none" opacity=".6" stroke="white" d="M28 97Q43 67 90 61"/><path fill="url(#ink)" d="M148 69L155 83L171 87L155 94L148 111L142 94L127 87L142 83Z"/>',
  2776: '<path fill="url(#metal)" d="M21 55L65 88L100 31L135 88L179 55L158 136Q100 151 42 136Z"/><path fill="url(#ink)" d="M39 117Q100 130 161 117L158 136Q100 151 42 136ZM100 66L116 93L100 114L84 93Z"/><circle cx="21" cy="55" r="9"/><circle cx="100" cy="31" r="10"/><circle cx="179" cy="55" r="9"/>'
};
function illustration(id) {
  const lens = id===2415 ? 'M56 134C-29 80 25 34 56 65C92 29 133 81 56 134Z' :
    id===2446 ? 'M15 83Q17 58 74 59Q112 63 76 110Q20 164 15 83Z' :
    'M12 63Q41 56 91 67Q88 132 32 115Q16 110 12 63Z';
  const glass = '<path fill="url(#ink)" stroke-width="8" d="'+lens+'"/><path d="M27 85L44 70M33 96L55 76" stroke="white" opacity=".78"/>';
  const shape = art[id] || '<path d="M6 61Q100 81 194 61L187 79Q100 62 13 79Z"/>'+glass+'<g transform="translate(200) scale(-1 1)">'+glass+'</g>';
  return ('<svg aria-hidden="true" viewBox="0 0 200 175"><defs><linearGradient id="metal" x2=".4" y2="1"><stop stop-color="white"/><stop offset=".27" stop-color="currentColor"/><stop offset=".68" stop-color="var(--deep)"/><stop offset=".94" stop-color="currentColor"/></linearGradient><linearGradient id="ink" x2=".55" y2="1"><stop stop-color="#131321"/><stop offset=".46" stop-color="var(--deep)"/><stop offset=".49" stop-color="#363447"/><stop offset="1" stop-color="#0e0b19"/></linearGradient></defs><g stroke="#12111d" stroke-width="4" stroke-linejoin="round" fill="#12111d">'+shape+'</g></svg>').replaceAll('metal','metal'+id).replaceAll('ink','ink'+id);
}
const slot = id => [2841,2446,2415].includes(id) ? "glasses" : "hat";
const num = n => String(n+1).padStart(2,"0");

export function openEditions({label,style,catalog,locks,wear,sound,album=false}) {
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
  let opened = new Set(), persistent = true, audio, timer, page=album?"album":"shelf", set=0, index=0;
  function read(){
    try { for(const n of JSON.parse(localStorage.getItem(storageKey)||"[]")) if(sets[n] && Number.isInteger(n)) opened.add(n); }
    catch { persistent=false; }
  }
  read();
  const overflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow="hidden";
  function close(){
    clearTimeout(timer);
    document.documentElement.style.overflow=overflow;
    audio?.close().catch(()=>{});
    dialog.close();
    dialog.remove();
  }
  dialog.oncancel=e=>{ e.preventDefault(); close(); };
  function fx(rip=false){
    if(!sound || !window.AudioContext) return;
    try {
      audio ||= new AudioContext();
      const ctx=audio, t=ctx.currentTime;
      if(ctx.state==="suspended") ctx.resume().catch(()=>{});
      if(rip){
        const src=ctx.createBufferSource(), buf=ctx.createBuffer(1,ctx.sampleRate*.37|0,ctx.sampleRate);
        const data=buf.getChannelData(0);
        for(let i=0;i<data.length;i++){
          const u=i/data.length;
          data[i]=(Math.random()-.5)*(.08+.4*Math.pow(Math.sin(48*u*u),8))*(1-u);
        }
        src.buffer=buf;
        const filter=ctx.createBiquadFilter();
        filter.type="highpass"; filter.frequency.value=1600;
        src.connect(filter).connect(ctx.destination);src.start();
      } else for(const ratio of [1,1.5]){
        const osc=ctx.createOscillator(), g=ctx.createGain(), at=t+(ratio-1)*.12;
        osc.frequency.value=[440,554,659][index]*ratio;
        g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.055,at+.012);
        g.gain.exponentialRampToValueAtTime(.0001,at+.5);
        osc.connect(g).connect(ctx.destination);osc.start(at);osc.stop(at+.52);
      }
    } catch { /* Silent fallback for browsers that restrict audio. */ }
  }
  function open(){
    if(page!=="shelf")return;
    page="tearing"; fx(true);
    ui.querySelector(".stage").classList.add("tearing");
    ui.querySelector(".primary").disabled=true;
    timer=setTimeout(()=>{
      read(); opened.add(set);
      try{localStorage.setItem(storageKey, JSON.stringify([...opened]))}catch{persistent=false}
      index=0;page="card";render();fx();
    },matchMedia("(prefers-reduced-motion: reduce)").matches?0:760);
  }
  function render(){
    const [name,sub,color,deep,ids]=sets[set], id=ids[index], k=slot(id);
    const shelf=page==="shelf", card=page==="card";
    const theme=i=>"--acid:"+sets[i][2]+";--deep:"+sets[i][3];
    const item=n=>label(slot(n),n);
    const preview=catalog[k]?.includes(id) && !locks.includes(k);
    const panel = (i,mini=false)=>{
      const [title,caption,,,items]=sets[i];
      return '<div class="surface" style="'+theme(i)+'"><div class="print"><b>LKR® <span>0'+(i+1)+'/03</span></b><strong>'+title+'</strong><i></i><div class="art">'+illustration(mini?items[0]:card?id:items[0])+'</div><div class="bottom"><em>'+(card&&!mini?item(id):caption)+'</em><small>'+(card&&!mini?k+' &nbsp; / &nbsp; #'+id:'3 accessories &nbsp; ▰▰▰')+'</small></div></div></div>';
    };
    ui.innerHTML='<style>'+css+'</style><section style="'+theme(set)+'">'+
      '<header><button data-action="back">'+(shelf?'← Locker':'← Packs')+'</button><b>LKR® &nbsp; / &nbsp; EDITIONS</b><button data-action="album">Album '+opened.size+'/3</button></header>'+
      (page==="album"?'<main class="album"><h1>My album</h1><p>'+(persistent?'Opened packs on this device':'Session only · Device storage unavailable')+'</p>'+sets.map(([title,,,,items],i)=>
      '<article style="'+theme(i)+'"><h2>'+title+'</h2>'+(opened.has(i)?items.map((n,j)=>'<button data-item="'+i+j+'"><span>'+illustration(n)+'</span>'+item(n)+'</button>').join(""):'<button data-set="'+i+'">View pack →</button>')+'</article>').join("")+'</main>':
      '<main><div class="overline" aria-live="polite">'+(card?name+' &nbsp; / &nbsp; Card '+num(index)+' of 03':'Accessory packs &nbsp; / &nbsp; Vol. 01')+'</div>'+
      '<div class="stage '+page+'">'+
      (shelf?[-1,1].map(d=>{const i=(set+d+3)%3;return '<button class="side s'+d+'" data-set="'+i+'" aria-label="View '+sets[i][0]+'">'+panel(i,true)+'</button>'}).join(""):'')+
      '<div class="object">'+(shelf?'<div class="strip"></div><div class="seal"></div>':'')+panel(set)+
      (shelf?'<button class="tear" data-action="open" aria-label="Tear foil">✂ ┄ ┄ ┄ ┄ ┄ ┄ ┄ ┄ ┄ ┄ →</button>':'')+'</div></div>'+
      (shelf?'<h1>'+name+'</h1><p>'+ids.map(item).join(' &nbsp;·&nbsp; ')+'</p><div class="actions"><button data-set="'+((set+2)%3)+'" aria-label="Previous pack">←</button><button class="primary" data-action="open">'+(opened.has(set)?'Replay':'Open')+' pack</button><button data-set="'+((set+1)%3)+'" aria-label="Next pack">→</button></div><small>Drag across the seam or tap to open</small>':
      '<h1>'+item(id)+'</h1><p>'+(preview?'Preview in Wardrobe before applying':locks.includes(k)?'Unlock this layer in Wardrobe to try it':'Illustration only · Unavailable for this style')+'</p><div class="actions"><button data-action="wear" '+(preview?'':'disabled')+'>Try on</button><button class="primary" data-action="next">'+(index===2?'View album':'Next card →')+'</button></div><small>Locker artwork · Catalogue preview only</small>')+'</main>')+'</section>';
    dialog.scrollTop=0;
    const obj=ui.querySelector(".object");
    if(obj){
      obj.onpointermove=e=>{
        const b=obj.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
        obj.style.setProperty("--rx",(0.5-y)*15+"deg");obj.style.setProperty("--ry",(x-.5)*22+"deg");obj.style.setProperty("--light",x*100+"%");
      };
      obj.onpointerleave=()=>obj.removeAttribute("style");
      const tear=ui.querySelector(".tear");
      if(tear){
        let start;
        tear.onpointerdown=e=>{start=e.clientX;tear.setPointerCapture(e.pointerId)};
        tear.onpointermove=e=>{
          if(start==null)return;
          let p=Math.min(1,Math.abs(e.clientX-start)/(tear.offsetWidth*.63));
          tear.style.setProperty("--cut",p*100+"%");
          if(p>=1)open();
        };
        tear.onpointerup=tear.onpointercancel=()=>{start=null;tear.style.removeProperty("--cut")};
      }
    }
    (ui.querySelector(".primary")||ui.querySelector("[data-action=back]")).focus({preventScroll:true});
  }
  ui.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b||b.disabled)return;
    const a=b.dataset.action;
    if(page==="tearing"){if(a==="back")close();return}
    if(a==="back" && page==="shelf")return close();
    if(a==="open")return open();
    if(a==="wear"){const id=sets[set][4][index];close();wear(slot(id),id);return}
    if(a==="album")page="album";
    else if(b.dataset.item){set=+b.dataset.item[0];index=+b.dataset.item[1];page="card";fx()}
    else if(a==="next"){if(index===2)page="album";else{index++;fx()}}
    else {if(b.dataset.set!=null)set=+b.dataset.set;page="shelf";index=0}
    render();
  });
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
.tearing .strip{animation:peel .55s ease-in forwards;background-color:silver}
.tearing .surface,.tearing .seal{animation:fall .58s .18s ease-in forwards}
.tearing .tear{opacity:0}
.tearing:after{content:"";position:absolute;inset:-15%;background:radial-gradient(ellipse at 50% 20%,#fff9,transparent 52%);animation:flash .65s both}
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
@keyframes peel{to{transform:translate(90%,-430%) rotate(37deg);opacity:0}}
@keyframes fall{to{transform:translateY(110%) rotate(-15deg);opacity:0}}
@keyframes flash{0%,100%{opacity:0}40%{opacity:1}}
@keyframes deal{from{opacity:0;transform:rotateY(-85deg) translateY(12%)}}
@media(max-width:620px){header b{font-size:0}header b:before{content:"LKR®";font-size:15px}button{font-size:14px;padding:12px 15px}article{flex-direction:column;align-items:stretch;padding:14px}.stage{--w:min(34dvh,54vw)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.object{transform:none!important}}
`;
