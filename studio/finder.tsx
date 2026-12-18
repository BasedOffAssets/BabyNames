import React,{useState} from "react";
import {coverage} from "./coverage.mjs";
import {Radio,Layers,ShieldCheck,ChevronRight} from "lucide-react";
export function Finder({history,health,names,inspect,list,first,last,saved,select,disabled,refresh}){
 const [mode,pick]=useState("Live");
 const seen=new Set();
 const feed=history.flatMap(row=>row.recent||[]).sort((a,b)=>(b.at||0)-(a.at||0)).filter(r=>{
   const id=r.key+":"+r.id;
   if(seen.has(id))return false;
   seen.add(id);return true;
 }).slice(0,24);
 const time=t=>t?new Date(t).toLocaleString(undefined,{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}):"Earlier";
 const failures=history.flatMap(r=>r.stats?.deferred||[]).sort((a,b)=>b.at-a.at);
 const [limit,more]=useState(12);
 const paused=Object.values<any>(saved).filter(r=>!r.done).sort((a,b)=>b.updatedAt-a.updatedAt);
 return <section className="finder44" aria-label="ID Finder">
  <div role="group" aria-label="Discovery views">{["Live","Coverage","Checkpoints","Health","Failed previews"].map(m=>
   <button key={m} aria-pressed={m===mode} onClick={()=>pick(m)}>{m}</button>)}</div>
  {mode==="Live"&&<>
    <h3><Radio/> Recent discoveries</h3>
    <p>{history.reduce((s,r)=>s+r.added,0).toLocaleString()} finds across {history.length} recent sessions · latest saved highlights</p>
    <div className="feed44">{feed.length?feed.map(row=><button key={row.key+row.id} onClick={()=>inspect(row.key,row.id)}>
     <small>{names(row.key)}</small><b>#{row.id}</b><time>{time(row.at)}</time>
    </button>):<p>New finds will appear here as testing progresses.</p>}</div>
  </>}
  {mode==="Failed previews"&&<>
    <h3>Failed previews</h3>
    <p>Unverified at the time of testing. These errors do not remove items or mark them invalid. Up to 100 recent skips per session across the latest 50 sessions.</p>
    {!failures.length&&<p>No skipped previews recorded.</p>}
    {failures.slice(0,limit).map((r,i)=><div className="map44" key={i}>
      <div><b>{names(r.key)} #{r.id}</b><span>HTTP 500</span></div>
      <small>Unverified · {time(r.at)}</small>
    </div>)}
    {limit<failures.length&&<button onClick={()=>more(n=>n+12)}>Show more</button>}
  </>}
  {mode==="Coverage"&&<>
    <h3><Layers/> Range coverage</h3>
    {first==null?<p>Enter a valid range to see coverage.</p>:<>
     <p>#{first} – #{last} · Last 50 sessions, including known, cached and unverified positions. Gaps are unrecorded here.</p>
     {list.map(k=>{
       const {count,merged,gap}=coverage(history,k,first,last),span=last-first+1;
       return <div key={k} className="map44">
         <div><b>{names(k)}</b><span>{count.toLocaleString()} / {span.toLocaleString()}</span></div>
         <div className="track44">{merged.map(([a,b])=><i key={a} title={"#"+a+" – #"+b} style={{left:100*(a-first)/span+"%",width:100*(b-a+1)/span+"%"}}/>)}</div>
         <small>{gap==null?"Range covered":"First gap · #"+gap}</small>
       </div>
     })}
    </>}
  </>}
  {mode==="Checkpoints"&&<>
    <h3>Saved checkpoints</h3>
    <p>Choose a checkpoint to restore its controls. Testing starts only when you press Resume.</p>
    {!paused.length&&<p>No unfinished sessions.</p>}
    {paused.map(r=><button className="resume44" key={r.scope} disabled={disabled} onClick={()=>{select(r.scope);pick("Live")}}>
     <span>{r.scope==="all"?"All categories":r.keys.map(names).join(", ")}<small>Next · {names(r.keys[r.pos%r.keys.length])} #{r.first+Math.floor(r.pos/r.keys.length)} · {time(r.updatedAt)}</small></span><ChevronRight/>
    </button>)}
  </>}
  {mode==="Health"&&<>
    <h3><ShieldCheck/> Catalogue health</h3>
    <p>{health.corrupt?"Integrity check failed. Previous snapshot retained.":health.recovered?"Review storage warnings before continuing.":health.checkedAt?"Snapshot verified · "+time(health.checkedAt):"Waiting for the first idle snapshot."}</p>
    <p>{health.pending??"—"} older items unreviewed · Automatic preview reviews off · {health.matches?.total??0} possible duplicate groups</p>
    <p>Matching front previews from newly verified items only. Up to eight examples. Both IDs stay available.</p>
    {health.matches?.pairs.map(g=><div className="pair44" key={g.key+g.a}>{names(g.key)} · {g.n} matches
     {[g.a,g.b].map(id=><button key={id} onClick={()=>inspect(g.key,id)}>#{id}</button>)}</div>)}
    <button disabled={disabled} onClick={refresh}>Refresh status</button>
  </>}
 </section>
}
