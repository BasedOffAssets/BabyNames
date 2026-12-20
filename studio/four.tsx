import {useState,useRef,useMemo} from "react";
import {ArrowRight,ArrowUpRight,BookmarkPlus,ScanFace,ChevronLeft,ChevronRight,Undo2,Redo2,SlidersHorizontal,Shuffle,Lock,LockOpen,Users,Settings2,ShieldCheck,Hash,Layers,Plus,Sun,Moon,ScanLine} from "lucide-react";
import {live} from "./account";
import {src,change,tag,canon,dna,resolveLook,isDress} from "./model";
import {choicesFor,paint} from "./palette";
import {useQueue} from "./evidence";

export function FourBar({pg,go,show,children,count}){
 return <>
   <header className="vTop" data-home={pg===5}>
     <button className="vBrand" onClick={()=>go("Home")}><img src="/fold.svg" alt=""/>Locker</button>
     <div className="vActions">
       {count>0&&<button className="vCommit" onClick={()=>show("Review changes")} disabled={live.controls?.editing}>Review</button>}
       {children}
       <button className="vMe" aria-label="Profile and settings" onClick={()=>show("My Locker")}><img alt="" referrerPolicy="no-referrer" src={src(live.current)}/></button>
     </div>
   </header>
   <nav className="vDock" aria-label="Locker pages">
    {[["Studio","Home"],["Browse","Wardrobe"],["Saved","Looks"]].map(([name,page],i)=>
      <button key={page} aria-current={([5,0,3][i]===pg||i===1&&[1,2].includes(pg))?"page":undefined} onClick={()=>go(page)}>{name}</button>)}
   </nav>
 </>;
}

export function AccountMenu({go,show,close,sync}){
 const [dark,toggle]=useState(document.documentElement.dataset.shade==="dark"||(!document.documentElement.dataset.shade&&matchMedia("(prefers-color-scheme: dark)").matches));
 const visit=page=>{close();go(page)};
 return <div className="vMenu">
   <button onClick={()=>{close();document.querySelector<HTMLButtonElement>(".accountBar16>button")?.click()}}><Users/> @{live.profileName} · Switch profile <ArrowRight/></button>
   <small>{sync}</small>
   <button onClick={()=>show("Member pass")}><ScanFace/> Identity card</button>
   <button onClick={()=>visit("Friends")}><Users/> Connect</button>
   <button onClick={()=>visit("Code index")}><Hash/> Code index</button>
   <button onClick={()=>visit("Settings")}><Settings2/> Settings</button>
   <button onClick={()=>{
     const shade=dark?"light":"dark";
     document.documentElement.dataset.shade=shade;
     try{localStorage.setItem("locker4.shade",shade)}catch{}
     toggle(!dark);
   }}>{dark?<Sun/>:<Moon/>} {dark?"Light":"Dark"} appearance</button>
   <a href="/security"><ShieldCheck/>Security centre</a>
   {live.isAdmin&&<><a href="/security/tester"><ScanLine/>ID tester</a><a href="/security/admin"><SlidersHorizontal/>Administration</a></>}
   <a href="/v3"><ArrowUpRight/>Return to Locker 3.1</a>
 </div>
}

export function Canvas({v,s,go,show,Art,title,spin,rotation,undo,redo,apply,pins,broadcast}){
 const [scale,zoom]=useState(1),[expanded,expand]=useState(false);
 const start=useRef<any>(),pinch=useRef<any>(),sheetY=useRef<number>();
 const outfit=v.outfit>=0?"outfit":isDress(v.top)?"dress":null;
 const slots=[...(outfit?[outfit]:["outerwear","top","bottom"]),"footwear","hat","glasses","bag","sock"].filter(k=>k==="dress"||v[k]>=0);
 const open=(k:string)=>go(k==="pupil_tone"?"Face studio":"Wardrobe",k);
 const pinned=s.saved.filter(l=>pins.includes(dna(l.v)));
 const gap=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
 return <section className="vStudio">
   <div className="vSet">
    <div className="vActor" aria-label="Rotate or tap your avatar" role="group"
      onTouchStart={e=>{if(e.touches.length===2){start.current=null;pinch.current={distance:gap(e),scale}}}}
      onTouchMove={e=>{if(e.touches.length===2&&pinch.current)zoom(Math.min(2.3,Math.max(1,gap(e)*pinch.current.scale/Math.max(pinch.current.distance,1))))}}
      onTouchEnd={()=>{pinch.current=null}}
      onPointerDown={e=>{
        if(!e.isPrimary)return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current={x:e.clientX,y:e.clientY,anchor:e.clientX,turned:false}
      }}
      onPointerMove={e=>{
        const state=start.current;
        if(state&&e.isPrimary&&Math.abs(e.clientX-state.anchor)>42){
          spin(e.clientX>state.anchor?1:-1);state.anchor=e.clientX;state.turned=true
        }
      }}
      onPointerCancel={()=>start.current=null}
      onPointerUp={e=>{
        const state=start.current;
        start.current=null;
        if(!state||state.turned)return;
        const dy=e.clientY-state.y;
        if(Math.abs(dy)>48){expand(dy<0);return}
        if(Math.abs(e.clientX-state.x)>12||Math.abs(dy)>12)return;
        const rect=e.currentTarget.querySelector("img")?.getBoundingClientRect();
        if(!rect)return;
        const y=(e.clientY-rect.top)/rect.height;
        open(y<.38?"pupil_tone":y>.83?"footwear":outfit||(y<.61?v.outerwear>=0?"outerwear":"top":"bottom"))
      }}>
      <div className="vFigure" style={{transform:"scale("+scale+")"}}><Art v={v} r={rotation} priority/></div>
    </div>
    <div className="vSpin"><button aria-label="Rotate left" onClick={()=>spin(-1)}><ChevronLeft/></button>
     <button aria-label={scale>1?"Reset zoom":"Zoom in"} onClick={()=>zoom(scale>1?1:1.65)}>{rotation*45}°</button>
     <button aria-label="Rotate right" onClick={()=>spin(1)}><ChevronRight/></button></div>
   </div>
   <section className="vTray" data-expanded={expanded}>
    <button className="vHandle" aria-label="Expand outfit tools" aria-expanded={expanded}
      onPointerDown={e=>{sheetY.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerUp={e=>{if(sheetY.current!=null&&Math.abs(e.clientY-sheetY.current)>12)expand(e.clientY<sheetY.current)}}
      onClick={e=>{if(!e.detail||sheetY.current==null||Math.abs(e.clientY-sheetY.current)<=12)expand(!expanded)}}><i/></button>
    <div className="vRow"><h1>Your fit</h1><button aria-label="Undo" disabled={!undo} onClick={undo||undefined}><Undo2/></button>
      {redo&&<button aria-label="Redo" onClick={redo}><Redo2/></button>}
      <button aria-label="Save look" onClick={()=>show("Save look")}><BookmarkPlus/></button>
    </div>
    <div className="vRail">{slots.map(k=><button key={k} aria-label={"Edit "+title(k)} onClick={()=>open(k)}>
       <span className="shot"><Art v={v} k={k==="dress"?"":k}/></span>{title(k)}
    </button>)}<button onClick={()=>go("Wardrobe")}><span className="vAdd"><Plus/></span>Browse</button></div>
    <div className="vTrayActions">
     <button onClick={()=>open("pupil_tone")}><ScanFace/>Face</button>
     <button onClick={()=>show("Mix a fit")}><Shuffle/>Mix</button>
     <button onClick={()=>show("Equipped IDs")}><Layers/>Layers</button>
    </div>
    {!!pinned.length&&<div className="vPins"><h3>Pinned outfits</h3>{pinned.map(l=><button key={dna(l.v)} onClick={()=>apply(resolveLook(v,l.v))}><img src={src(l.v)} alt="" referrerPolicy="no-referrer"/>{l.name}</button>)}</div>}
    {broadcast&&<p role="status">{broadcast}</p>}
   </section>
 </section>
}

// Generate variations from known wardrobe pieces, preserving user locks.
const groups=["top","bottom","footwear","outerwear","hat","glasses","bag"];
export function Variations({v,all,locks,title,apply,close,Art,go}){
 const reports=useQueue();
 const [held,hold]=useState<string[]>([]),[round,roll]=useState(0),[choice,choose]=useState(0);
 const fixed=[...locks,...held];
 const [palette,setPalette]=useState(0);
 const items=useMemo(()=>groups.map(slot=>(all[slot]||[]).filter(n=>n>0&&!isDress(n)&&!reports[tag(slot,n)]&&!(live.recentMisses?.[tag(slot,n)]>Date.now())&&!(slot==="top"&&live.recoveredShirts?.[n]))),[all,reports]);
 const looks=useMemo(()=>{
   const seen=new Set([canon(v)]),next=[];
   const inks=[0x2a49ed,0xfc945c,0x90ae96,0x252532];
   for(let i=0;i<12&&next.length<3;i++){
     let fit=v;
     groups.forEach((slot,j)=>{
       if(!items[j].length||fixed.includes(slot)||((v.outfit>=0&&fixed.includes("outfit")||isDress(v.top)&&(fixed.includes("top")||fixed.includes("bottom")))&&["top","bottom","footwear","outerwear"].includes(slot))||(j>2&&(i+j)%3!==0))return;
       const n=items[j][Math.floor(Math.random()*items[j].length)];
       fit=change(fit,slot,n,fixed);
       if(fit[slot]!==n)return;
       const colours=choicesFor(live.gender,live.version,slot,n);
       const target=inks[palette],distance=c=>[0,8,16].reduce((a,b)=>a+(((c.primary>>b)&255)-((target>>b)&255))**2,0);
       const best=colours.slice().sort((a,b)=>distance(a)-distance(b))[0];
       if(best)fit=paint(fit,slot,best.values,fixed);
     });
     const id=canon(fit);
     if(seen.has(id)||fixed.some(k=>fit[k]!==v[k]))continue;
     seen.add(id);next.push(fit);
   }
   return next;
 },[v,items,round,held,locks,palette]);
 const selected=looks[choice]||looks[0];
 return <div className="vMix">
  <div className="vOptions">{["Cobalt","Apricot","Sage","Graphite"].map((name,i)=><button key={name} aria-pressed={palette===i} onClick={()=>{setPalette(i);choose(0)}}>{name}</button>)}</div>
  <div className="vVariations">{looks.map((fit,i)=><button key={i} aria-pressed={fit===selected} aria-label={"Variation "+(i+1)} onClick={()=>choose(i)}><Art v={fit}/></button>)}</div>
  {!selected&&<p>Unlock a layer or browse more pieces to create a variation.</p>}
  <h3>Keep from your current fit</h3>
  <div className="vOptions">{[...groups,"outfit"].filter(k=>v[k]>=0).map(k=><button key={k} disabled={locks.includes(k)} aria-pressed={fixed.includes(k)} onClick={()=>{hold(held.includes(k)?held.filter(x=>x!==k):[...held,k]);choose(0)}}>{fixed.includes(k)?<Lock/>:<LockOpen/>}{title(k)}</button>)}</div>
  <div className="vRow"><button onClick={()=>{roll(round+1);choose(0)}}><Shuffle/> Remix</button>
   <button className="hot" disabled={!selected} onClick={()=>{if(apply(selected)!==false){close();go("Home")}}}>Keep fit <ArrowRight/></button></div>
 </div>
}
