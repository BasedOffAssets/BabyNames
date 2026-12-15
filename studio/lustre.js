import {sets,serial,slot} from "./series";
import {landscape} from "./landscape";

export function plate(n,p,label,portrait,inspect=false){
  const i=Math.floor(n/10),j=n%10,[name,edition,,,ids]=sets[i],id=ids[j];
  const full=p.rank>=3&&p.rank!==8;
  const foil=j>=7;
  const stars=[3,8,9,10].includes(p.rank);
  const sky=Array.from({length:foil?13:6},(_,k)=>{
    const x=(k*37+n*13)%94,y=(k*23+n*7)%52;
    return `<i style="--x:${x}%;--y:${y}%;--lag:-${(n+k*3)%11*.6}s;--s:${1.2+k%4*.78}cqw"></i>`;
  }).join("");
  const size=Math.min(10,127/Math.max(1,label.length));
  return `<div class="${inspect?"specimen":"surface"} plate ${["hat","glasses"].includes(slot(id))?"bust":"bodyPrint"} r${p.rank} ${full?"bleed":"framed"} ${foil?"plated":""}" style="--metal:${p.tint};--size:${size}cqw;--sealSize:${104/Math.max(1,label.length)}cqw">
    <div class="paper">
      <div class="scenePrint">
        <canvas data-view="${n}" width="800" height="1168" aria-hidden="true"></canvas>
        <div class="etch"></div><div class="spectrum"></div>
        ${stars?'<div class="starScreen"></div>':""}
        <div class="printSky" aria-hidden="true" style="--tail:-${n%7}s">${sky}</div>
        ${portrait}
      </div>
      <div class="mast"><span>LK<span>R</span></span> ${name}<span>${String(i+1).padStart(2,"0")} / 76</span></div>
      <div class="legend">${foil?'<div aria-hidden="true" class="editionSeal"></div>':""}<div class="editionLine">${edition} &nbsp; / &nbsp; ${slot(id)}</div>
        <div class="pieceName">${label}</div>
        <div class="serialLine"><span>${serial(n)} / 760</span><span>${p.mark} ${p.title}</span></div>
      </div>
      <div class="varnish"></div>
    </div></div>`;
}
export function expose(root){
  for(const el of root.querySelectorAll("canvas[data-view]")){
    const n=Number(el.dataset.view),i=Math.floor(n/10);
    const rank=n%10<7?0:sets[i][5][n%10-7];
    const gold=rank===7||rank===10;
    try{
      const c=el.getContext("2d");
      if(!c)continue;
      c.setTransform(el.width/400,0,0,el.height/584,0,0);
      landscape(c,i,n%10+1,gold?"#ffec87":sets[i][2],gold?"#b75d08":sets[i][3]);
    }catch{ /* The paper gradient and portrait work without canvas. */ }
  }
}
export const finishCSS=`
.stage.shelf:before,.reveal .stage:before{inset:-24% -81%;background:radial-gradient(closest-side,color-mix(in srgb,var(--tint,var(--acid)) 38%,transparent),transparent);mask-image:none;transform:none;pointer-events:none;z-index:-2}
.shelf .side.printed{filter:brightness(.67) drop-shadow(0 12px 14px #0008)}
.shelf .side.printed:hover{filter:brightness(.95)}
.shelf .printed:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(108deg,transparent 40%,#d5ffff29 46%,#fff6 49%,#fff0 52%) var(--light,26%) 50%/260% 100%;mix-blend-mode:screen}
.shelf .printed .tear{font-size:calc(var(--w)*.042);color:white}
.reveal .stage.card{--w:min(37dvh,67vw,343px);margin-block:clamp(18px,3.3dvh,40px)}
.reveal .stack{transform:translate(3%,1.3%) rotate(3deg);opacity:1}
.card .reverse,.card .insert,.room .verso{border:3px solid #e2e5ea;background:repeating-radial-gradient(ellipse at 50% 50%,transparent 0 4%,#ffffff25 4.2% 4.4%,transparent 4.6% 6%),radial-gradient(ellipse at center,#0b0f20 24%,var(--deep) 25%,#12182a 66%);box-shadow:inset 0 0 0 2px #0a0a13,inset 0 0 0 3px var(--acid),0 1px #bbb,1px 2px #444,2px 3px #ddd,2px 4px #555}
.reverse strong{color:var(--acid);text-shadow:0 1px white,0 4px #151527,0 5px var(--acid)}
.card .surface.plate,.room .specimen.plate{
 --rim:linear-gradient(125deg,#879496,#fff 20%,#8e9199 39%,#fafdff 56%,#959da6 82%,#fff);
 --shineX:var(--light,var(--shine,36%));--shineY:var(--hotY,29%);
 --rain:linear-gradient(114deg,#ef9fef,#80daff,#86ffcc,#ffff92,#ff9e72,#e282fa,#7dbdff,#92ffb4,#ffd760,#f481e3);
 display:block;border:0;padding:0;isolation:isolate;background:var(--rim);color:white;box-shadow:inset 0 0 1px #fff,0 1px #555,0 2px #c6c7ce,0 4px 6px #0007;
}
.plate:after{display:none}
.paper,.scenePrint,.plate canvas,.spectrum,.etch,.varnish,.starScreen{position:absolute;inset:0;pointer-events:none}
.paper{inset:2.6cqw;border-radius:3.6cqw;overflow:hidden;isolation:isolate;background:linear-gradient(132deg,#131628 25%,var(--deep),#131426 82%);box-shadow:0 0 0 .45cqw #121123}
.scenePrint{isolation:isolate;overflow:hidden;background:radial-gradient(ellipse,var(--deep),#131521)}
.plate canvas{width:100%;height:100%;object-fit:cover}
.framed .scenePrint{inset:13% 4% 30%;box-shadow:0 0 0 .65cqw #111,0 0 0 1.4cqw silver,0 0 0 1.7cqw #0008}
.plate .scenePrint .portraitSlot{position:absolute;inset:0;z-index:1}
.plate .portraitSlot img{object-position:center top;transform-origin:50% 0;transform:scale(1.39);filter:drop-shadow(0 0 1px white) drop-shadow(0 4px 5px #05092191)}
.framed .portraitSlot img{transform:scale(1.86) translateY(-4%)}
.plate.bodyPrint .portraitSlot img{transform:none;object-position:center}
.plate.bleed.bodyPrint .portraitSlot{inset:5% 0 26%}
.pocket canvas{position:absolute;inset:0;width:100%;height:100%;z-index:-2;pointer-events:none;mask-image:linear-gradient(transparent,#000 28% 61%,transparent 93%)}
.room .pocket:not(.missing){border:2px solid #bfcad3;background:#10132a}
.room .pocket.gilt{border-color:#f3c653}
.room .pocket.gilt small{color:#fff09c}
.plate .portraitSlot svg{width:80%;left:10%}
.mast,.legend{position:absolute;left:5%;right:5%;text-align:left;text-shadow:0 1px 4px #000}
.mast,.serialLine,.editionLine{display:flex;align-items:center;justify-content:space-between;font:700 3.55cqw/1.2 monospace;text-transform:uppercase;letter-spacing:.025em}
.mast{top:0;height:12%;font:400 6cqw/1 Anton,Impact,sans-serif;letter-spacing:.04em}
.mast>span:first-child{font:400 7cqw/1 Anton,Impact,sans-serif;letter-spacing:-.04em;transform:skew(-12deg);color:var(--acid)}
.mast>span:last-child{font:700 3.5cqw/1 monospace}
.legend{bottom:3.2%;height:23%;display:flex;flex-direction:column;justify-content:space-between}
.pieceName{font:400 var(--size)/1.12 Anton,Impact,sans-serif;white-space:nowrap;letter-spacing:.005em}
.editionLine{font-size:3.35cqw;letter-spacing:.1em;color:var(--acid)}
.serialLine{border-top:.4cqw solid #ffffffa0;padding-top:2.1cqw;font-size:3.25cqw;letter-spacing:0}
.serialLine span:last-child{color:var(--metal)}
.bleed .paper:after{content:"";position:absolute;inset:0;background:linear-gradient(#090b1bb0,transparent 20% 60%,#0b0a19c9 76%,#0b0a19)}
.bleed :is(.mast,.legend){z-index:2}
.varnish{z-index:3;background:radial-gradient(circle at var(--shineX) var(--shineY),#fff2,transparent 53%);mix-blend-mode:screen}
.plated .varnish{background:radial-gradient(circle at var(--shineX) var(--shineY),#ffffff36,transparent 37%),linear-gradient(112deg,transparent 37%,#fff1 45%,#ffffff47 49%,#fefaff0a 52%,transparent 62%) var(--shineX) 50%/300% 100%}
.plated .spectrum{background:var(--rain) var(--shineX) var(--shineY)/370% 200%;mix-blend-mode:color-dodge;opacity:.45}
.plated:is(.r0,.r1) .spectrum{display:none}
.plated:is(.r0,.r1) .paper:before{content:"";position:absolute;inset:0;background:repeating-conic-gradient(from 45deg,#ffffff66 0 25%,transparent 0 50%) 0 0/9cqw 9cqw,var(--rain) var(--shineX) 0/300% 100%;mix-blend-mode:overlay}
.plate.r2 .spectrum{background:repeating-linear-gradient(90deg,#ffffff52 0 1px,transparent 2px 4px),var(--rain) var(--shineX) 0/200% 100%}
.plate:is(.r4,.r6,.r7,.r9,.r10) .etch{background:repeating-radial-gradient(ellipse at 62% 39%,#fff8 0 .45px,#14012f73 .9px,transparent 1.6px 3px);mix-blend-mode:overlay}
.plate.r4 .etch{transform:skew(-23deg) scale(1.8,1.1);opacity:.82}
.plate.r5 .spectrum{opacity:.23;mix-blend-mode:screen}
.plate.r6 .spectrum{mix-blend-mode:hard-light}
.plate.r6 .paper{inset:1.3cqw}
.plate:is(.r5,.r6) .portraitSlot img{transform:scale(1.06) translateY(-1%)}
.plate.plated:is(.r7,.r10){--acid:#ffe788;--rim:linear-gradient(114deg,#8e4303,#fff89d 18%,#ffc039 29%,#9a4c08 47%,#fffbb7 56%,#f7bd40 78%,#fff9b0)}
.plate:is(.r7,.r10) .spectrum{background:var(--rim) var(--shineX) 0/220% 100%;mix-blend-mode:hard-light}
.plate:is(.r7,.r10) .paper:after{background:linear-gradient(#2b1306a6,transparent 22% 61%,#381403dc 79%,#2b1102)}
.plate.r10 .portraitSlot img{filter:grayscale(1) brightness(.88) sepia(.84) saturate(1.85) contrast(1.14) drop-shadow(1px 1px 1px #ffec95)}
.plate.r10 .etch{background:repeating-conic-gradient(from 15deg at 50% 39%,#fff9 0deg,#5f240da6 2deg,transparent 3deg 5deg)}
.plate.r8 .scenePrint canvas{opacity:.23}
.plate.r8 .scenePrint{background:radial-gradient(#fff 30%,#c1e5fe,#a77bfc)}
.plate.r9 .paper{box-shadow:0 0 0 1.35cqw #111120}
.starScreen{background:center / 19cqw 23cqw url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='54' height='65'%3E%3Cpath fill='white' stroke='%23ffcf42' d='M13 3L15 13L23 15L15 17L13 27L11 17L3 15L11 13ZM40 39L42 45L47 47L42 49L40 55L38 49L33 47L38 45Z'/%3E%3C/svg%3E");opacity:.89}
.r3 .starScreen{opacity:.52;background-size:13cqw 14cqw}
.r10 .starScreen{background-size:32cqw 40cqw}
.printSky{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.printSky i{position:absolute;left:var(--x);top:var(--y);width:var(--s);aspect-ratio:1;background:#fffde9;clip-path:polygon(50% 0,59% 39%,96% 50%,60% 58%,50% 100%,40% 59%,2% 50%,41% 40%);opacity:.56}
.printSky:after{content:"";position:absolute;width:37%;height:1px;top:0;right:-40%;background:linear-gradient(90deg,#fff,transparent);transform:rotate(-35deg)}
.plate .editionSeal{position:absolute;right:0;top:7%;width:12cqw;aspect-ratio:1;border-radius:50%;display:grid;place-items:center;box-shadow:0 0 0 .32cqw #ffffffb3,inset 0 0 0 .45cqw #101323,0 2px 4px #0006;background:repeating-conic-gradient(from 25deg,#fff9bd 0deg,var(--metal) 24deg,#7ebac6 38deg,#ffc4fc 55deg,#fff9bd 72deg);transform:rotate(-12deg)}
.editionSeal:before{content:"LKR";font:400 4.5cqw Anton,Impact,sans-serif;color:#18172a;text-shadow:0 1px #fff7;letter-spacing:-.06em}
.plated .pieceName{max-width:84%;font-size:min(var(--size),var(--sealSize))}
.plate .scenePrint .portraitSlot{translate:var(--parallaxX,0) var(--parallaxY,0);transition:translate .2s ease-out}
@media(prefers-reduced-motion:no-preference){
[data-motion=full] .printSky i{animation:skyPulse 3.6s ease-in-out var(--lag) infinite alternate}
[data-motion=full] .printSky:after{animation:comet 8s var(--tail) infinite linear}
[data-motion=full] .editionSeal{animation:coinTilt 5.4s infinite alternate ease-in-out}
}
@keyframes coinTilt{to{transform:rotate(8deg);filter:hue-rotate(82deg)}}
@keyframes skyPulse{0%,20%{opacity:.16;transform:scale(.35)}76%{opacity:1;transform:scale(1.17)}100%{opacity:.51;transform:scale(.78)}}
@keyframes comet{0%,67%{opacity:0;transform:translate(0,0) rotate(-35deg)}70%{opacity:.94}82%,100%{opacity:0;transform:translate(-380%,86cqw) rotate(-35deg)}}
@keyframes polish{from{background-position:140% 50%}to{background-position:var(--shineX) 50%}}
@keyframes flareRing{0%{transform:scale(.52);opacity:0}28%{opacity:.94}100%{transform:scale(2.35);opacity:0}}
@keyframes unveil{0%{transform:translateY(12%) scale(.78) rotateY(-76deg) rotateZ(-8deg)}58%{transform:translateY(-3%) scale(1.045) rotateY(9deg)}}
[data-motion=full] .plated :is(.varnish,.spectrum){animation:polish 1.35s ease-out}
.stage.special:after{pointer-events:none}
.stage.special:is(.tier0,.tier1):after{display:none}
.stage.special:is(.tier4,.tier6,.tier7,.tier9,.tier10) .object:not(.away,.returning){animation:unveil .94s cubic-bezier(.17,.73,.25,1)}
.special .halo{position:absolute;inset:15% 0;border:2px solid var(--tint);border-radius:50%;opacity:0;box-shadow:0 0 22px var(--tint),inset 0 0 20px var(--tint);animation:flareRing 1.18s ease-out .05s;pointer-events:none;z-index:-1}
.special .halo + .halo{animation-delay:.23s;border:4px double #fff}
.special:is(.tier7,.tier10):after{background:repeating-conic-gradient(#fff598 0deg,#ff9a1966 3deg,transparent 6deg 10deg)}
.special:is(.tier8,.tier9):after{background:conic-gradient(#9cffff,#dc79ff,#ffed86,#9cffff)}
[data-motion=gentle] .opening .sleeve canvas{inset:0;width:100%;height:100%}
[data-motion=full] .special:is(.tier5,.tier6) .scenePrint canvas{animation:approach 2s ease-out}
[data-motion=full] .special .starScreen{animation:shimmer 1.45s ease-out}
[data-motion=full] .special.tier10 .scenePrint .portraitSlot{animation:mint 1.6s ease-out}
@keyframes approach{from{transform:scale(1.5) translateX(7%)}}
@keyframes shimmer{from{background-position:50% 120%;opacity:0}60%{opacity:1}}
@keyframes mint{0%,22%{filter:brightness(.12)}55%{filter:brightness(1.11) drop-shadow(0 0 15px gold)}}
.opening .sleeve:after{content:"";position:absolute;top:8%;left:0;right:0;height:2px;background:white;box-shadow:0 0 5px #fff,0 0 18px 6px var(--acid);transform:scaleX(var(--split,0));opacity:var(--flash,0);transform-origin:var(--edge,left);pointer-events:none}
[data-motion=gentle] .plate *{transition:none!important;animation:none!important}
@media(max-height:740px){.reveal .stage.card{--w:min(33dvh,61vw,290px);margin-block:16px}}
`;
