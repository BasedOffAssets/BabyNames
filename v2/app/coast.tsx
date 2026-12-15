"use client";
import {useEffect,useRef,useState} from "react";

const art="/studio/coast.webp";
const seen="locker.coast.intro.1";
export function Coast({open}:{open:()=>void}){
 const stage=useRef<HTMLDialogElement>(null);
 const [mode,setMode]=useState<"intro"|"poster"|null>(null);
 useEffect(()=>{
   try{
    if(sessionStorage.getItem(seen)||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    setMode("intro");
   }catch{}
 },[]);
 useEffect(()=>{
   const el=stage.current;
   if(!mode||!el)return;
   el.showModal();
   if(mode==="intro"){
    try{sessionStorage.setItem(seen,"1")}catch{}
    const timer=setTimeout(()=>el.close(),3500);
    return ()=>clearTimeout(timer);
   }
 },[mode]);
 const copy=<><span className="coast-label">LKR®　/　RESORT SERIES　01</span>
  <strong className="coast-title">GOLDEN<br/>HOUR<span>.</span></strong>
  <span className="coast-sign">Pelican Bay</span></>;
 return <div className="coast">
  <style>{styles}</style>
  <div className="coast-board">
   <img src={art} alt="A white pelican in a blue varsity jacket and bucket hat on a sunset waterfront"/>
   <div className="coast-copy">{copy}
    <div className="coast-cta">
     <button type="button" onClick={open}>Open packs →</button>
     <button type="button" onClick={()=>setMode("poster")}>View poster</button>
    </div>
   </div>
  </div>
  <dialog className="coast-show" ref={stage} onClose={()=>setMode(null)} aria-label="Golden Hour at Pelican Bay">
   {mode&&<><img src={art} alt="Pelican Bay at sunset"/>
    {mode==="intro"&&<svg className="coast-flock" aria-hidden="true" viewBox="0 0 230 82" fill="#271337">
      <path d="M8 43Q24 34 41 46Q54 30 78 34Q56 37 42 53Q26 40 8 43M80 15Q93 11 105 19Q117 8 134 12Q117 13 106 24Q93 15 80 15M134 60Q149 55 163 65Q175 55 193 58Q177 59 163 70Q150 60 134 60"/>
    </svg>}
    {mode==="intro"&&<div className="coast-copy">{copy}</div>}
    <div className="coast-foot">
     <span>LOCKER®　/　01　✦　PELICAN BAY</span>
     {mode==="poster"&&<button type="button" onClick={()=>setMode("intro")}>Replay intro</button>}
     <button type="button" onClick={()=>stage.current?.close()}>{mode==="poster"?"Close ×":"Skip →"}</button>
    </div>
    {mode==="intro"&&<div className="coast-timer"/>}
   </>}
  </dialog>
 </div>
}
const styles=`
.coast{container-type:inline-size;margin:0 auto 22px;width:100%;isolation:isolate}
.coast-board,.coast-show{position:relative;overflow:hidden;isolation:isolate;background:#241639;color:#fff8dc;text-align:left}
.coast-board{height:clamp(310px,39cqw,535px);border:1px solid #ffceae75;border-radius:24px;box-shadow:0 12px 35px #19062830}
.coast-board>img,.coast-show>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:58% 37%;z-index:-2}
.coast-board:before,.coast-show:has(.coast-copy):before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(85deg,#180c39bd,transparent 58%),linear-gradient(0deg,#180c3961,transparent 35%)}
.coast .coast-copy{height:100%;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding:0 5.5%;position:relative}
.coast-label,.coast-foot span{font:700 clamp(10px,1.15cqw,15px)/1.1 monospace;letter-spacing:.12em;text-shadow:0 2px 6px #210d32}
.coast .coast-title{display:block;font:400 clamp(66px,10.2cqw,144px)/.93 Anton,Impact,sans-serif;color:#fff8dc;letter-spacing:-.035em;text-shadow:2px 3px #cf425e,4px 6px #461a48;margin:2% 0 0;transform:skew(-6deg) rotate(-3deg)}
.coast-title span{color:#61f4db}
.coast .coast-sign{font:italic 700 clamp(28px,4.2cqw,64px)/1 Georgia,serif;letter-spacing:-.055em;color:#7cfff1;transform:rotate(-8deg);margin:-.29em 0 .5em 1.95em;text-shadow:1px 2px #23205a,0 3px 9px #351452}
.coast-cta,.coast-foot{display:flex;align-items:center;gap:9px}
.coast button{display:inline-flex;justify-content:center;align-items:center;min-height:44px;padding:0 18px;font:800 14px/1 "Manrope Variable",sans-serif;color:white;background:#1b123dd9;border:1px solid #fffb;border-radius:999px;cursor:pointer;white-space:nowrap}
.coast button:hover{filter:brightness(1.18)}.coast-cta button:first-child{color:#211335;background:#ffefac;border-color:#ffefac}
dialog.coast-show{position:fixed;inset:0;width:100vw;height:100dvh;max-height:none;max-width:none;margin:0;padding:0;border:none;border-radius:0;background:#100d22}
.coast-show::backdrop{background:#100d22}.coast-show:not(:has(.coast-copy))>img{object-fit:contain;object-position:center}
.coast .coast-show .coast-title{font-size:min(14vw,24dvh)}
.coast-foot{position:absolute;inset:auto 0 0;padding:32px 5% max(22px,env(safe-area-inset-bottom));background:linear-gradient(transparent,#130d2aca)}
.coast-foot span{margin-right:auto}.coast-timer{position:absolute;bottom:0;left:0;height:5px;width:100%;background:linear-gradient(90deg,#ff9971,#ff86ba,#80fff0);transform-origin:left;animation:coastTime 3.5s linear}
.coast-show .coast-flock{position:absolute;top:14%;left:31%;width:15%;pointer-events:none;opacity:.84}
@media(prefers-reduced-motion:no-preference){.coast-show .coast-flock{animation:coastFlight 3.5s linear both}}
@keyframes coastFlight{from{transform:translate(-18%,20%)}to{transform:translate(20%,-19%)}}
@keyframes coastTime{from{transform:scaleX(0)}}
@keyframes coastInk{from{opacity:0;translate:0 28px}to{opacity:1;translate:0 0}}
@media(prefers-reduced-motion:no-preference){.coast-show .coast-copy>*{animation:coastInk .62s both}.coast-show .coast-title{animation-delay:.18s}.coast-show .coast-sign{animation-delay:.43s}}
@media(prefers-reduced-motion:reduce){.coast-timer{animation:none}}
@container(max-width:620px){
 .coast-board{height:clamp(365px,102cqw,455px)}.coast-board>img{object-position:78% center}
 .coast-board:before{background:linear-gradient(12deg,#180c39ec,transparent 70%)}
 .coast-board .coast-copy{justify-content:flex-end;padding:0 5% 6%}
 .coast-board .coast-title{font-size:clamp(56px,16cqw,82px)}.coast button{font-size:12px;padding:0 14px}
}
@media(max-aspect-ratio:1/1){
 .coast-show .coast-flock{top:18%;left:3%;width:27%}
 .coast-show>img{object-position:78% center}
 .coast .coast-show .coast-copy{justify-content:flex-end;padding-bottom:max(17dvh,112px);background:linear-gradient(10deg,#160931e6,transparent 68%)}
 .coast .coast-show .coast-title{font-size:min(21vw,14dvh)}.coast .coast-show .coast-sign{font-size:9vw}
 .coast-foot span{font-size:10px;max-width:130px;line-height:1.5}
}
`;
