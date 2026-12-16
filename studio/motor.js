// Animate the actual foil, printed card and leaves. No cloned canvas textures.
export function move(el,frames,duration,easing="cubic-bezier(.18,.72,.25,1)"){
 if(!el?.animate)return;
 return el.animate(frames,{duration,easing});
}
// Move the outgoing sleeve across the spine, then settle its reverse on the other side.
function hinge(el,side){
 el.style.transformOrigin=side>0?"left center":"right center";
 el.style.animation="none";
 el.style.setProperty("--edge",side>0?"90deg":"270deg");
}
const fold=(side,angle)=>"perspective(1450px) rotateY("+(-side*angle)+"deg) skewY("+side*Math.sin(angle*Math.PI/180)*1.6+"deg)";
export function lift(book,step,progress){
 const leaf=book.querySelector(step<0?".leaves":".leaves:last-child");
 if(!leaf)return;
 leaf.getAnimations().filter(a=>a.id==="return20").forEach(a=>a.cancel());
 hinge(leaf,step);
 leaf.style.transform=fold(step,progress*78);

 leaf.classList.add("lift17");
 return leaf;
}
export function settle(leaf){
 if(!leaf)return;
 const from=leaf.style.transform;
 leaf.style.transform=leaf.style.filter="";
 leaf.classList.remove("lift17");
 const bounce=move(leaf,[{transform:from},{transform:"none"}],190);if(bounce)bounce.id="return20";
}
export function leafTurn(root,step,old,progress=0){
 const book=root?.querySelector(".binding");
 if(!book)return Promise.resolve();
 const wide=book.classList.contains("facing");
 const fresh=book.querySelector(wide&&step<0?".leaves:last-child":".leaves");
 if(!fresh||!book.animate||matchMedia("(prefers-reduced-motion: reduce)").matches){
   old?.remove();return Promise.resolve();
 }
 const side=wide?-step:step;
 const duration=old?Math.round(245-145*progress):0;
 const pending=[];
 if(old){
   const target=book.querySelector(step>0?".leaves:last-child":".leaves");
   const {offsetLeft:left,offsetTop:top,offsetWidth:width,offsetHeight:height}=target;
   hinge(old,step);
   old.inert=true;
   old.classList.add("lift17","depart17");
   Object.assign(old.style,{position:"absolute",left:left+"px",top:top+"px",width:width+"px",height:height+"px",zIndex:3,pointerEvents:"none"});
   book.append(old);
   const exit=move(old,[{transform:fold(step,progress*78)},{transform:fold(step,90)}],duration,"cubic-bezier(.32,.05,.73,.52)");
   exit.effect.updateTiming({fill:"forwards"});
   pending.push(exit.finished.catch(()=>{}).then(()=>old.remove()));
 }
 hinge(fresh,side);
 fresh.classList.add("land17");
 const enter=fresh.animate([
  {transform:fold(side,wide||!old?90:7)},
  {transform:fold(side,-1),offset:.85},
  {transform:fold(side,0)}
 ],{duration:wide?310:335,delay:wide?duration:0,fill:"backwards",easing:"cubic-bezier(.18,.68,.29,1)"});
 pending.push(enter.finished.catch(()=>{}).then(()=>fresh.classList.remove("land17")));
 return Promise.all(pending);
}
export function spotlight(ui,rank){
 if(rank<2)return;
 const stage=ui.querySelector(".stage.special"),card=stage?.querySelector(".object");
 if(!card)return;
 const gold=rank===7||rank===10,prism=rank===8||rank===9;
 const time=gold?1960:rank>=5?1550:1150;
 stage.classList.add("rare17",gold?"gold17":prism?"prism17":"foil17");
 const frames=[
  {transform:"rotateY(-72deg) rotateZ(-7deg) scale(.78)",filter:"brightness(.38)"},
  {transform:"rotateY(-32deg) rotateZ(3deg) scale(.93)",filter:"brightness(.73)",offset:.32},
  {transform:"rotateY(10deg) rotateZ(-2deg) scale(1.055)",filter:"brightness(1.22)",offset:.59},
  {transform:"rotateY(-4deg) scale(1)",filter:"brightness(1)",offset:.82},
  {transform:"rotateY(0) scale(1)",filter:"brightness(1)"}
 ];
 const anim=move(card,frames,time,"ease-in-out");
 const stop=()=>anim?.cancel();
 card.addEventListener("pointerdown",stop,{once:true});
 const title=ui.querySelector(".reveal h1");
 move(title,[{opacity:.2,translate:"0 6px"},{opacity:.35,offset:.38},{opacity:1,translate:"0 0",textShadow:"0 0 24px currentColor",offset:.65},{textShadow:"0 0 0 transparent"}],time);
 const burst=document.createElement("div");
 burst.className="burst17";burst.setAttribute("aria-hidden","true");
 stage.append(burst);
 const count=gold?32:rank>=5?22:12;
 for(let i=0;i<count;i++){
   const gem=document.createElement("i"),theta=2*Math.PI*i/count;
   burst.append(gem);
   const x=Math.cos(theta),y=Math.sin(theta);
   gem.style.left=(50+x*43)+"%";gem.style.top=(50+y*45)+"%";
   const radius=25+(i*37)%68;
   gem.animate([{opacity:0,transform:"scale(.15)"},{opacity:1,offset:.25},{opacity:0,transform:"translate("+x*radius+"px,"+y*radius+"px) rotate(100deg) scale(1.35)"}],{duration:920+i%4*110,delay:time*.46+i%5*46,easing:"ease-out"});
 }
}
export function packIn(el,dir){
 move(el,[{translate:dir*94+"% 5%",rotate:dir*13+"deg",scale:".83",opacity:.35},
 {translate:-dir*4+"% 0",rotate:-dir*2+"deg",scale:"1.03",opacity:1,offset:.7},
 {translate:"0 0",rotate:"0deg",scale:"1"}],510);
}
export function throwCard(el,d,drag){
 const dir=drag?Math.sign(drag):-d;
 const x=drag||0;
 const animation=move(el,[
 {translate:x+"px 0",rotate:x/23+"deg"},
 {translate:`calc(${x*.72}px + ${dir*35}%) -6%`,rotate:dir*11+"deg",scale:"1.04",offset:.42},
 {translate:dir*156+"% 12%",rotate:dir*29+"deg",scale:".87",opacity:.04}
 ],360,"cubic-bezier(.32,.03,.52,1)");
 if(animation)animation.effect?.updateTiming({fill:"forwards"});
}
export const motorCSS=`
.album article .piece16{display:block;position:relative;isolation:isolate;width:100%;max-width:135px;height:clamp(84px,15vh,156px);overflow:hidden;border-radius:12px;background:radial-gradient(ellipse,#ffffff23,transparent 73%)}
.album .piece16 img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transform:scale(2.15);transform-origin:center 13%;filter:drop-shadow(0 5px 6px #0005)}
.album .piece16.body16 img{transform:none}.album .piece16 em{position:absolute;inset:0;display:grid;place-items:center;color:#c4c7ca;font-size:11px}
.album .piece16 img[hidden]{display:none}
.album .entry,.album button[data-item]{min-width:0;overflow-wrap:anywhere}
.opening .sleeve:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:8;mix-blend-mode:screen;background:linear-gradient(112deg,transparent 35%,#fff2 43%,#fff8 48%,transparent 54%) 120% 0/260% 100%;animation:foil16 1.35s cubic-bezier(.3,0,.65,1) 2}
@keyframes foil16{to{background-position:-35% 0}}
.room .binding{perspective:1300px}
.room .binding .leaves{backface-visibility:hidden}
.lab8[data-panel=Grade] .bench{isolation:isolate;border:1px solid #d5d8ce40;overflow:hidden;border-radius:24px;background:radial-gradient(ellipse at var(--beam,50%) -10%,#f8ffca80,transparent 54%),repeating-linear-gradient(90deg,transparent 0 29px,#fff1 30px),repeating-linear-gradient(0deg,transparent 0 29px,#fff1 30px),linear-gradient(135deg,#293838,#0c0e10 67%)}
.lab8 .bench:after{content:"";position:absolute;inset:6% 4%;pointer-events:none;z-index:-1;border-inline:2px solid #efff9a99;box-shadow:inset 0 0 35px #f5ff8b14;border-radius:22px}
.lab8 .work .report9{display:grid;grid-template-columns:1fr auto;gap:8px;background:linear-gradient(112deg,#f7ffba,#ffeb1a 62%,#dac612);color:#10130e;padding:18px;border-radius:16px;text-align:left;max-width:100%}
.lab8 .work .report9 strong{font:italic 900 clamp(22px,4cqw,36px)/1.08 "Manrope Variable",sans-serif;letter-spacing:-.04em;color:#10130e;grid-column:1/-1}
.lab8 .work .report9 :is(span,small){font:700 11px monospace;white-space:normal;overflow-wrap:anywhere;color:#242609}
.lab8 .editor .marks9 label{background:linear-gradient(140deg,#303637,#171a1c);border:1px solid #ffffff24;border-radius:14px;padding:12px}
.lab8 .marks9 output{color:#ffeb1a;font:italic 900 22px system-ui}
.lab8 .marks9 input{accent-color:#ffeb1a;min-height:30px}
.lab8 .work .editor{min-width:0}.lab8 .editor h2{overflow-wrap:anywhere}
.lab8 .editor .materials16{display:grid;width:100%;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:7px}
.lab8 .materials16 button{display:flex;align-items:center;gap:7px;text-align:left;white-space:normal;min-height:45px;font-size:12px;padding:8px;border-radius:12px}
.materials16 button:before{content:"";width:15px;flex:none;height:24px;border-radius:5px;background:linear-gradient(125deg,#fff,var(--sample) 32%,#1117 55%,var(--sample) 75%,#fffa),var(--sample);box-shadow:inset 0 0 0 1px #fff6}
.lab8 .materials16 button[aria-pressed=true]{outline:2px solid #ffeb1a}
.room.lab8 .mini button{border-top:3px solid var(--metal);background:linear-gradient(145deg,#31383a,#14171b);padding:11px;min-width:0}
.lab8 .mini button b{max-width:100%}
@media(max-width:680px){.room.lab8 .work{grid-template-columns:minmax(0,1fr)}.lab8 .work .bench{position:relative;top:auto}.lab8 .work .bench .case{width:min(63vw,39dvh)}.lab8 .editor .marks9{grid-template-columns:repeat(2,minmax(0,1fr))}.lab8 .work .report9{grid-template-columns:minmax(0,1fr)}.lab8 .editor>*{max-width:100%}.room .roomTools{flex-wrap:wrap}.room .roomTools button{min-height:42px;white-space:normal}}
.room .binding .leaves:is(.nextPage,.lastPage){animation:none}
.binding .leaves:is(.lift17,.land17):before{content:"";position:absolute;inset:0;z-index:8;pointer-events:none;border-radius:inherit;background:linear-gradient(var(--edge),#0007,transparent 19%,#ffffff33 58%,#fff6 64%,transparent 74%,#0004);background-size:185% 100%;animation:poly17 .72s ease-out both}
@keyframes poly17{from{background-position:100% 0}to{background-position:0 0}}
.stage.rare17{--shine:linear-gradient(116deg,transparent 36%,var(--tint) 46%,white 50%,var(--tint) 54%,transparent 64%)}
.rare17.gold17{--shine:linear-gradient(116deg,transparent 30%,#ffc13e 42%,#fffce1 46%,#fbae1a 49%,white 52%,transparent 68%)}
.rare17.prism17{--shine:linear-gradient(116deg,transparent 30%,cyan 42%,#fe84ff 46%,#fff 49%,#ffe86c 53%,transparent 67%)}
.stage.rare17 .surface.plate{overflow:hidden;isolation:isolate}
.stage.rare17 .surface.plate:after{display:block;content:"";position:absolute;inset:-10% -30%;z-index:9;pointer-events:none;background:var(--shine);opacity:0;transform:translate3d(-105%,0,0);animation:gloss17 3.65s .46s linear infinite;will-change:transform;mix-blend-mode:screen}
.stage.rare17 .surface.plate :is(.spectrum,.varnish){animation:none;transition:background-position .22s ease-out}
@keyframes gloss17{0%{transform:translate3d(-105%,0,0);opacity:0}10%{opacity:.34}30%{opacity:.48}53%{opacity:.3}65%,100%{transform:translate3d(105%,0,0);opacity:0}}
.stage.rare17 .object{box-shadow:0 0 30px var(--tint),0 22px 48px #0009;border-radius:5%}
.stage.rare17 .halo,.stage.rare17 .sparks{display:none}
.burst17{position:absolute;inset:0;pointer-events:none;z-index:10}
.burst17 i{position:absolute;opacity:0;width:7%;aspect-ratio:1;background:var(--tint);clip-path:polygon(50% 0,60% 39%,100% 50%,61% 60%,50% 100%,39% 60%,0 50%,39% 39%)}
.burst17 i:nth-child(even){background:white;width:4%}
.rare17.prism17 i:nth-child(3n){background:#82ffed}
@media(prefers-reduced-motion:reduce){.stage.rare17 .surface.plate:after{animation-iteration-count:1}}
/* Motor Club collection */
.room:is(.awards8,.stacks8){--acid:#ffeb1a;color:#f6f6f3;max-width:1220px;margin-inline:auto}
.room:is(.awards8,.stacks8) .roomHeading{padding:18px 0 22px;border-bottom:1px solid #ffffff24}
.room:is(.awards8,.stacks8) .roomHeading h1{color:#faf9f4;font:400 clamp(40px,7cqw,74px)/1.1 Anton,Impact,sans-serif;text-transform:uppercase;letter-spacing:-.02em;margin:10px 0}
.room:is(.awards8,.stacks8) .roomHeading small{color:#ffeb1a;letter-spacing:.14em}
.room:is(.awards8,.stacks8) .roomHeading p{color:#c5c7c5}
.room:is(.awards8,.stacks8) :is(.index8,.roomTools){flex-wrap:wrap;gap:7px;background:none;border:none;padding:0}
.room:is(.awards8,.stacks8) :is(.index8,.roomTools) button{padding:10px 15px;border-radius:30px;background:#252628;color:#fafafa;border:1px solid #ffffff20;min-height:44px}
.room:is(.awards8,.stacks8) :is(.index8,.roomTools) button:is([aria-pressed=true],.primary){background:#ffeb1a;color:#131414}
.room.awards8 .medals8 article,.room.stacks8 .shelves8 details.vol8{min-width:0;border:1px solid #ffffff21;border-radius:20px;background:linear-gradient(118deg,#27292a,#191a1b 80%);box-shadow:0 8px 20px #0002;overflow:hidden}
.room.awards8 .medals8 article{--acid:#aaafac;min-height:168px;padding:20px 20px 18px 112px}
.room.awards8 .medals8 article.won{--acid:#ffeb1a;border-color:#ffeb1a80;background:linear-gradient(114deg,#373728,#1e201f 60%)}
.room.awards8 .medals8 article:after{content:"";position:absolute;top:0;right:18px;width:38px;height:8px;transform:skewX(-32deg);background:repeating-linear-gradient(90deg,var(--acid) 0 8px,transparent 8px 13px);opacity:.7}
.room.awards8 .medals8 article .medal8{width:74px;filter:none;opacity:1;rotate:-7deg;clip-path:polygon(50% 0,99% 16%,93% 72%,50% 100%,7% 72%,1% 16%);border-radius:0;color:#dee1de;background:linear-gradient(140deg,#d6d9d9,#414648 40%,#8c9292 63%,#373a3b);box-shadow:none}
.room.awards8 .medals8 article.won .medal8{background:linear-gradient(130deg,#fffce2,#ffec25 42%,#ad8113 64%,#fffabb);color:#ffeb1a}
.room.awards8 .medals8 .medal8 svg{clip-path:inherit;border:none;border-radius:0;width:90%;height:90%;padding:20%;background:linear-gradient(135deg,#3b3d3d,#111213);box-shadow:none;filter:none}
.room.awards8 .medals8 article small,.room.awards8 .medals8 article b{color:var(--acid);font:700 11px/1.4 monospace;letter-spacing:.04em}
.room.awards8 .medals8 article h2,.room.stacks8 .vol8 summary h2{color:#fff;font:800 clamp(20px,3cqw,27px)/1.18 "Manrope Variable",system-ui;letter-spacing:-.045em;margin:6px 0}
.room.awards8 .medals8 article p,.room.stacks8 .vol8 summary p{color:#c4c6c5;font-size:13px}
.room:is(.awards8,.stacks8) progress{display:block;margin:12px 0 8px;width:100%;height:5px;accent-color:#ffeb1a;border:0;border-radius:9px;overflow:hidden;background:#454748}
.room:is(.awards8,.stacks8) progress::-webkit-progress-bar{background:#454748}
.room:is(.awards8,.stacks8) progress::-webkit-progress-value{background:#ffeb1a}
.room.stacks8 .shelves8 details.vol8[open]{border-color:#ffeb1a80}
.room.stacks8 .vol8 summary{grid-template-columns:24% minmax(0,1fr) 24px;gap:6%;padding:22px 5%}
.room.stacks8 .vol8 summary small{color:#ffeb1a}
.room.stacks8 .vol8 summary i{color:#ffeb1a;font:24px monospace}
.room.stacks8 .vol8 .jewel8{border-radius:10px;rotate:-5deg;border:1px solid #ffffff63;box-shadow:4px 3px #303232,5px 4px #858888,9px 7px #282929,10px 8px #777,0 12px 20px #0008}
.room.stacks8 .jewel8 b{background:#111d;color:white;border-radius:4px;padding:3px}
.room.stacks8 .issues8 button{background:#111213;color:white;border-radius:10px;padding:12px;min-height:52px}
.room.stacks8 .issues8 button span{color:#ffeb1a}
.room.stacks8 .vol8[hidden]{display:none}
.room .binding[aria-busy=true] .leaves{pointer-events:none;will-change:transform}
.room .binding .rings{z-index:5}
@container(max-width:480px){.room.awards8 .medals8 article{padding:18px 14px 16px 84px}.room.awards8 .medals8 article .medal8{width:56px;left:14px}.room.stacks8 .vol8 summary{gap:5%;padding:18px 12px}.room.stacks8 .issues8 button{grid-template-columns:1fr}.room.stacks8 .issues8 span{grid-area:auto}.room.stacks8 .vol8 summary small{font-size:10px}}

.room.stacks8 .vol8 .jewel8{container-type:inline-size;background:linear-gradient(118deg,transparent 42%,#fff3 53%,transparent 62%),linear-gradient(120deg,#161817 35%,var(--acid) 35% 38%,#181918 38% 42%,var(--acid) 42% 72%,var(--deep) 72%)}
.room.stacks8 .jewel8 strong{position:absolute;inset:0 0 12%;display:grid;place-items:center;font:400 72cqw/1 Anton,sans-serif;color:#fff;transform:skewX(-9deg);text-shadow:2px 3px #101112;-webkit-text-stroke:1px #131415}
.room.stacks8 .jewel8 b{font-size:clamp(9px,14cqw,14px);letter-spacing:.17em;background:#111}
@container(max-width:520px){
 .room.awards8 .roomTools,.room.stacks8 .index8{display:grid;width:100%;grid-template-columns:repeat(2,minmax(0,1fr))}
 .room.stacks8 .index8{grid-template-columns:repeat(4,minmax(0,1fr))}
 .room.stacks8 .index8 .primary{grid-column:1/-1;width:100%}
 .room.stacks8 .index8 button,.room.awards8 .roomTools button{font-size:12px;line-height:1.25;padding:8px 4px;white-space:normal}
 .room.awards8 .roomTools button:disabled{opacity:1;background:#212122;color:#b6b7bc}
}
`;
