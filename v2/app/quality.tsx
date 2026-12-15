"use client";
import {useEffect,useState,useRef,ReactNode} from "react";

export function WindowTile({children,selected}:{children:ReactNode;selected:boolean}){
 const el=useRef<HTMLDivElement>(null);
 const [visible,set]=useState(true);
 useEffect(()=>{
  const node=el.current;
  if(!node||typeof IntersectionObserver==="undefined")return;
  const observer=new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting&&node.offsetHeight&&!node.contains(document.activeElement)){
    node.style.minHeight=node.offsetHeight+"px";set(false)
   }else if(entry.isIntersecting){node.style.minHeight="";set(true)}
  },{rootMargin:"450px"});
  observer.observe(node);return ()=>observer.disconnect();
 },[]);
 return <div ref={el} className={"tile "+(selected?"on":"")}>{visible?children:null}</div>
}
export function useQuality(page:string){
 const [mode,choose]=useState("Balanced"),[grid,resize]=useState(0),[shortcut,link]=useState("Vault");
 const positions=useRef<Record<string,number>>({});
 useEffect(()=>{
  try{const data=JSON.parse(localStorage.getItem("locker.ui.3")||"{}");
   choose(data.mode||"Balanced");resize(data.grid||0);link(data.shortcut||"Vault")
  }catch{}
 },[]);
 useEffect(()=>{
  const low=mode==="Performance"||(mode==="Balanced"&&(navigator.hardwareConcurrency<=4||matchMedia("(prefers-reduced-motion: reduce)").matches));
  document.documentElement.dataset.speed=low?"low":mode==="Ultra"?"ultra":"normal";
  document.documentElement.dataset.density=String(grid);
 },[mode,grid]);
 function save(m:string,g:number,l:string){
  choose(m);resize(g);link(l);
  try{localStorage.setItem("locker.ui.3",JSON.stringify({mode:m,grid:g,shortcut:l}))}catch{}
 }
 function navigate(next:string,go:(p:string)=>void){
  positions.current[page]=scrollY;go(next);
  if(page!==next)requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo({top:positions.current[next]||0,behavior:"instant"})))
 }
 const controls=<div className="quality-controls"><span>Grid</span>{[0,2,3,4].map(g=><button key={g} aria-pressed={grid===g} onClick={()=>save(mode,g,shortcut)}>{g||"Auto"}</button>)}</div>;
 return {navigate,controls,shortcut,preferences:<><div className="quality-controls">{["Performance","Balanced","Ultra"].map(m=><button key={m} aria-pressed={mode===m} onClick={()=>save(m,grid,shortcut)}>{m}</button>)}</div>
 <label>Home shortcut <select value={shortcut} onChange={e=>save(mode,grid,e.target.value)}>{["Vault","Wardrobe","Studio","Collection","Packs"].map(n=><option key={n}>{n}</option>)}</select></label></>};
}
export function Health({status,styleID,reset}:{status:string;styleID:string;reset:()=>void}){
 const [info,report]=useState<string[]>([]),[busy,setBusy]=useState(false);
 async function check(){
  setBusy(true);
  try{
   const readings=[navigator.onLine?"Network available":"Offline",status];
   const images=Array.from(document.querySelectorAll<HTMLImageElement>("img.art"));
   readings.push(images.filter(i=>i.naturalWidth).length+" rendered images · "+document.querySelectorAll(".noart").length+" visible failures");
   const cache=document.documentElement.dataset.thumbs;
   if(cache)readings.push(cache+" thumbnails in memory");
   try{
    const r=await navigator.storage.estimate();
    readings.push(((r.usage||0)/1048576).toFixed(1)+" MB used across this site")
   }catch{readings.push("Storage estimate unavailable")}
   const start=performance.now();let n=0;
   while(performance.now()-start<480){await new Promise(resolve=>requestAnimationFrame(resolve));n++}
   readings.push(Math.round(1000*n/(performance.now()-start))+" FPS sampled");
   const history=JSON.parse(localStorage.getItem("locker.discovery.v1."+styleID)||"null");
   readings.push(history?.last?"Last scan "+history.last:"No completed scans on this device");
   readings.push(localStorage.getItem("locker.editions.1."+styleID+".auto")||"No automatic binder backup recorded");
   report(readings)
  }catch{report(["Storage unavailable"])}finally{setBusy(false)}
 }
 return <details className="health"><summary>System health</summary>
 <div className="tools"><button disabled={busy} onClick={check}>{busy?"Testing…":"Run diagnostics"}</button>
 <button onClick={()=>{window.dispatchEvent(new Event("locker-retry"));report(["Requested another preview attempt"])}}>Retry previews</button>
 <button onClick={()=>{window.dispatchEvent(new Event("locker-clear"));report(["Cleared in-memory thumbnails"])}}>Clear image cache</button>
 <button onClick={reset}>Repair local index</button></div>
 <div role="status">{info.map(t=><p key={t}>{t}</p>)}</div></details>
}
export const qualityCss=`
.quality-controls{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin:12px 0;font-size:13px}
.quality-controls button,.quick-link{font:inherit;border:1px solid #87878766;padding:8px 13px;border-radius:25px;min-height:44px;min-width:44px}
.quality-controls button[aria-pressed=true]{background:#cbff40;color:#121212}
.health summary,.rescue summary{padding:14px 0;cursor:pointer;font-weight:800}
.health p{margin:4px auto;font-size:13px}
.scan-track{position:fixed;right:12px;bottom:calc(90px + env(safe-area-inset-bottom));z-index:40;background:#cbff40;color:#111;padding:12px;border-radius:22px;font-weight:800}
.art.loading{background:linear-gradient(115deg,#8881,#aaa4,#8881);background-size:200% 100%;animation:loadShine 1.5s infinite}
@keyframes loadShine{to{background-position:200% 0}}
html[data-speed=low] .art,html[data-speed=low] .dots{animation:none!important;filter:none!important}
@media(max-width:900px){
html[data-density="2"] .items{grid-template-columns:repeat(2,minmax(0,1fr))!important}
html[data-density="3"] .items{grid-template-columns:repeat(3,minmax(0,1fr))!important}
html[data-density="4"] .items{grid-template-columns:repeat(4,minmax(0,1fr))!important}
html[data-density="4"] .items .tile{min-width:0;overflow:hidden}
html[data-density="4"] .pick strong{font-size:11px;overflow-wrap:anywhere}
.sheet input,.controls input,.discover-run input,select{font-size:16px!important;max-width:100%}
.sheet{padding-bottom:max(24px,env(safe-area-inset-bottom))!important;overscroll-behavior:contain}
.mast nav{border-radius:22px 22px 0 0;box-shadow:0 -6px 22px #0002}
.mast nav button,.tools button,.tabs button{min-height:44px;touch-action:manipulation}
.quality-controls{gap:4px}.quality-controls button{padding:7px 10px}
}
@media(max-width:900px) and (min-height:660px){.preview{position:sticky;top:0;z-index:5}}
@media(max-height:560px){.preview{position:static!important}.sheet{max-height:95dvh}}
@media(prefers-reduced-motion:reduce){.art.loading{animation:none}}
`;
