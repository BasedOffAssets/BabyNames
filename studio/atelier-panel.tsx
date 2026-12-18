import {useEffect,useState} from "react";
import {decode,families} from "./atelier";
import {Frame,Scene} from "./portrait";
import {Heart,RefreshCw,Check,ChevronRight,ChevronLeft} from "lucide-react";

export function Atelier({api,scene,frame,setScene,setFrame,owner}){
 const [data,set]=useState<any>(),[tab,change]=useState("Live"),[page,turn]=useState(0);
 const [busy,wait]=useState(false),[error,fail]=useState(""),[filter,select]=useState("All");
 const [index,choose]=useState(0);
 async function request(cmd="",code="",vote=""){
  wait(true);fail("");
  try{
   const next=await api("atelier",{cmd,code,vote});
   set(next);
   if(cmd==="regenerate"||cmd==="approve"){
    const fresh=cmd==="approve"?next.queue.find(x=>x.code===code):next.queue.find(x=>!data.queue.some(y=>y.code===x.code));
    if(fresh){
     const i=next.queue.indexOf(fresh);
     select("All");turn(Math.floor(i/4));choose(i%4);
    }
   }
  }
  catch(e){fail(e.message)}
  finally{wait(false)}
 }
 useEffect(()=>{request()},[]);
 const rows=(tab==="Studio"?data?.queue:tab==="Retired"?data?.retired:data?.live)?.filter(x=>
   filter==="All"||(filter==="Favourites"?x.vote===1:decode(x.code).family===filter))||[];
 const last=Math.max(0,Math.ceil(rows.length/4)-1),pos=Math.min(page,last),items=rows.slice(pos*4,pos*4+4);
 const featured=items[Math.min(index,items.length-1)],art=decode(featured?.code);
 const picked=art&&scene===art.code&&frame===art.code;
 function reset(){turn(0);choose(0)}
 return <section className="atelier30" aria-label="Locker Atelier">
  <div className="head30"><strong>Locker Atelier</strong><button aria-label="Refresh collection" disabled={busy} onClick={()=>request()}><RefreshCw size={16}/></button></div>
  {error&&<p role="alert">{error}</p>}
  {!data&&!error&&<p>Opening collection…</p>}
  {data&&<>
   <small>Next drop · {new Date(data.next).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"})} · 00:00 UTC</small>
   {owner&&<div className="row30">{["Live","Studio","Retired"].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>{change(t);select("All");reset()}}>{t}{t==="Studio"?" · "+data.queue.length:""}</button>)}</div>}
   {tab==="Studio"&&<small>10 new ideas daily. Reserve up to three for Monday. Open slots fill automatically by score and variety.</small>}
   <select aria-label="Filter collection" value={filter} onChange={e=>{select(e.target.value);reset()}}>
    {["All",...(tab==="Live"?["Favourites"]:[]),...families].map(f=><option key={f} value={f}>{f==="All"?"All collections":f}</option>)}
   </select>
   {!art?<p>No sets here yet.</p>:<>
    <div className="hero30" style={{background:art.dark}}>
     <Scene scene={art.code}/>
     <div><Frame frame={art.code}><span className="dummy27"/></Frame>
      <div><small style={{color:art.light}}>{art.family} · {art.decoration}</small><strong>{art.title}</strong></div>
      {tab==="Live"&&<button aria-label="Favourite" disabled={busy} aria-pressed={featured.vote===1} onClick={()=>request("vote",art.code,featured.vote===1?"0":"1")}><Heart fill={featured.vote===1?"currentColor":"none"}/></button>}
     </div>
    </div>
    <details><summary>Check small avatar and long name</summary>
      <div className="proofAvatar"><Frame compact frame={art.code}><span className="dummy27"/></Frame><b>@sample_long_display_name</b></div>
    </details>
    <div className="thumbs30">{items.map((x,i)=><button key={x.code} aria-label={decode(x.code).title} aria-pressed={x===featured} onClick={()=>choose(i)}><Scene scene={x.code}/>{x.approved&&<Check/>}</button>)}</div>
    {last>0&&<div className="row30"><button aria-label="Previous sets" disabled={!pos} onClick={()=>{turn(pos-1);choose(0)}}><ChevronLeft/></button><small>{pos+1} / {last+1}</small><button aria-label="Next sets" disabled={pos===last} onClick={()=>{turn(pos+1);choose(0)}}><ChevronRight/></button></div>}
    {tab==="Live"&&<>
     <div className="row30"><button className="use30" onClick={()=>{setScene(art.code);setFrame(art.code)}}>{picked?"✓ Selected":"Try set"}</button><button aria-pressed={scene===art.code} onClick={()=>setScene(art.code)}>Banner</button><button aria-pressed={frame===art.code} onClick={()=>setFrame(art.code)}>Frame</button></div>
     <small>Save profile to equip. Favourites and feedback help shape future collections.</small>
     <div className="row30"><button disabled={busy} aria-pressed={featured.vote===-1} onClick={()=>request("vote",art.code,featured.vote===-1?"0":"-1")}>Less like this</button>
     {owner&&<button disabled={busy} onClick={()=>{if(confirm("Retire this set? Existing wearers keep their look."))request("retire",art.code)}}>Retire</button>}</div>
     {owner&&<small>{featured.worn} wearing · {featured.likes} favourites · {featured.less} less like this</small>}
    </>}
    {tab==="Studio"&&<>
     <small>Rank score {featured.score} · {data.queue.filter(x=>x.approved).length}/3 reserved</small>
     <div className="row30"><button disabled={busy} aria-pressed={!!featured.approved} onClick={()=>request("approve",art.code)}>{featured.approved?"Undo approval":"Approve"}</button><button disabled={busy||featured.approved} onClick={()=>request("regenerate",art.code)}>Regenerate</button></div>
    </>}
    {tab==="Retired"&&<button disabled={busy} onClick={()=>request("restore",art.code)}>Restore set</button>}
   </>}
  </>}
 </section>
}
