// Animate the actual foil, printed card and leaves. No cloned canvas textures.
export function move(el,frames,duration,easing="cubic-bezier(.18,.72,.25,1)"){
 if(!el?.animate)return;
 return el.animate(frames,{duration,easing});
}
export function leafTurn(root,step){
 const leaf=root?.querySelector(step>0?".nextPage":".lastPage");
 if(!leaf)return;
 const sign=step>0?-1:1;
 leaf.style.transformOrigin=step>0?"left center":"right center";
 move(leaf,[
  {transform:`perspective(1100px) rotateY(${sign*88}deg)`,filter:"brightness(.48)",opacity:.45},
  {transform:`perspective(1100px) rotateY(${sign*28}deg) skewY(${sign*1.5}deg)`,filter:"brightness(1.24)",opacity:1,offset:.52},
  {transform:`perspective(1100px) rotateY(${-sign*2}deg)`,filter:"brightness(.96)",offset:.87},
  {transform:"none",filter:"none"}
 ],660);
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
`;
