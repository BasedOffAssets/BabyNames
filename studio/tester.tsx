import {Finder} from "./finder";
import {Backup} from "./backup";
import {statusTiming} from "./precision";
import React,{useState,useEffect,useRef} from "react";
import {ScanLine,Play,Pause,ArrowUpRight,History,ChevronRight,Check,ChevronDown,X} from "lucide-react";
import {live,csrf} from "./account";

const number16=(n:number)=>Number.isFinite(n)?n.toLocaleString("en-US"):"—";
const status16={complete:"Complete",running:"Running",paused:"Paused",pausing:"Pausing",replaced:"Partial"};
const when16=new Intl.DateTimeFormat(undefined,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
function Countdown({until}){
 const [now,time]=useState(Date.now);
 useEffect(()=>{const timer=setInterval(()=>time(Date.now()),1000);return()=>clearInterval(timer)},[]);
 const left=Math.max(0,Math.ceil((until-now)/1000));
 return <span>{Math.floor(left/60)}m {String(left%60).padStart(2,"0")}s · {new Date(until).toLocaleTimeString()}</span>
}
function exportReport(rows){
 const link=document.createElement("a");
 link.href=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:"application/json"}));
 link.download=(Array.isArray(rows)?"Locker-sessions-":"Locker-catalogue-")+Date.now()+".json";link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function RunInsights({row,active,cool,stopping}){
 const [samples,record]=useState<{time:number,pos:number,added:number}[]>([]);
 const running=active&&!cool&&!stopping&&!row.done;
 useEffect(()=>{
   if(!running)return;
   const sample={time:Date.now(),pos:row.pos,added:row.added||0};
   record(old=>{
     const last=old.at(-1);
     if(!last||sample.time-last.time>30000||sample.pos<last.pos)return [sample];
     return [...old.filter(x=>x.time>=sample.time-120000),sample].slice(-60);
   });
 },[row,running]);
 const start=samples[0],end=samples.at(-1);
 const ms=end?end.time-start.time:0;
 const checked=end?end.pos-start.pos:0;
 const gained=end?end.added-start.added:0;
 const mins=checked>0?Math.ceil((row.total-row.pos)*ms/(checked*60000)):0;
 const eta=mins>60?Math.floor(mins/60)+"h "+mins%60+"m":mins+" min";
 const points=ms?samples.map(x=>[300*(x.time-start.time)/ms,54-50*(x.added-start.added)/Math.max(1,gained)].join(",")).join(" "):"";
 return <div className="insights31" aria-live="off">
   <strong>{row.done?"Complete":stopping?"Pausing · saving progress":cool?"Waiting for cooldown":!active?"Paused · checkpoint saved":ms<2000?"Measuring discovery rate…":
     (gained*60000/ms).toFixed(1)+" discoveries/min"}</strong>
   {running&&!row.continuous&&ms>=5000&&mins>0&&<span> · About {eta} left</span>}
   {running&&ms>0&&<>
     <svg viewBox="0 0 300 58" preserveAspectRatio="none" role="img" aria-label={gained+" discoveries over "+Math.round(ms/1000)+" seconds"}>
       <path d="M0 4H300M0 29H300M0 54H300" stroke="currentColor" opacity=".14"/>
       <polyline points={points} fill="none" vectorEffect="non-scaling-stroke" stroke="currentColor" strokeWidth="2"/>
     </svg>
     <small>+{gained} verified in the last {Math.round(ms/1000)}s</small>
   </>}
 </div>
}

function Breakdown({row,names}){
 const stats=row?.stats;
 if(!stats?.categories)return null;
 return <details className="break25">
   <summary>Session by category</summary>
   {stats.partial&&<p>Earlier checks predate this breakdown. Counts start when this session resumed.</p>}
   <div className="rows25">{row.keys.map((key,index)=>{
     const c=stats.categories[key];
     const covered=Math.floor(row.pos/row.keys.length)+Number(index<row.pos%row.keys.length);
     const length=row.total/row.keys.length;
     return <div key={key}><b>{names(key)} · {number16(covered)}{!row.continuous&&" / "+number16(length)}
       {!row.continuous&&<progress aria-label={names(key)+" progress"} value={covered} max={length}/>}</b>
       <span>{number16(c?.tested||0)} tested</span>
       <span>{number16(c?.verified||0)} verified</span>
       <span>{number16(c?.uncertain||0)} uncertain</span>
       <span>{number16((c?.known||0)+(c?.cached||0))} known or cached</span>
     </div>
   })}</div>
 </details>
}

function CategoryFinds({category,ids,names,inspect}){
 const [limit,more]=useState(4);
 return <section className="find25">
   <h4>{names(category)} <span>{number16(ids.length)}{live.findCursors?.[category]?"+":""}</span></h4>
   <div className="runResults">{ids.slice(0,limit).map(id=>
     <button key={id} aria-label={names(category)+" #"+id} onClick={()=>inspect(category,id)}>#{id}<ArrowUpRight size={15}/></button>)}
   </div>
   {ids.length>limit&&<button className="more25" onClick={()=>more(n=>n+12)}>Show more · {number16(ids.length-limit)} left</button>}
   {limit>4&&<button className="more25" onClick={()=>more(4)}>Collapse</button>}
 </section>
}

function ScanHistory({rows,names}){
 const ref=useRef<HTMLDialogElement>(null);
 const [filter,pick]=useState("All");
 const [q,search]=useState(""),[date,day]=useState("");
 const [limit,more]=useState(10);
 const range=row=>row.last==null?"Start #"+number16(row.first):
   "#"+number16(row.first)+(row.first===row.last?"":" – #"+number16(row.last));
 const label=row=>row.scope==="all"?"Full wardrobe":row.keys.map(names).join(" + ");
 const entries=rows.filter(r=>{
   const d=new Date(r.updatedAt||0),term=q.trim().toLowerCase().replace(/^#/,"");
   const local=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
   return (!date||date===local)&&(!term||label(r).toLowerCase().includes(term)||(+term>=r.first&&+term<=(r.last??r.first)));
 }).filter(r=>filter==="All"||(filter==="Complete"?r.status==="complete":r.status!=="complete"));
 return <>
   <button className="history16" onClick={()=>{pick("All");search("");day("");more(10);ref.current?.showModal();if(ref.current)ref.current.scrollTop=0}}>
     <History size={20}/><span>Session history<small>{rows.length?label(rows[0])+" · "+range(rows[0]):"No scans yet"}</small></span>
     <b>{rows.length}</b><ChevronRight/>
   </button>
   <dialog ref={ref} className="log16" aria-labelledby="logTitle16" onClick={e=>{if(e.target===ref.current)ref.current.close()}}>
     <header>
       <div><small>LOCKER / ID TESTER</small><h2 id="logTitle16">Session history</h2></div>
       <button aria-label="Close history" onClick={()=>ref.current?.close()}><X/></button>
       <div role="group" aria-label="Filter sessions">{["All","Complete","Other"].map(f=>
         <button key={f} aria-pressed={f===filter} onClick={()=>{pick(f);more(10)}}>{f==="Other"?"Unfinished":f}</button>)}</div>
     </header>
     <section>
       <div className="report23">
        <input type="search" aria-label="Category or ID" placeholder="Category or ID" value={q} onChange={e=>search(e.target.value)}/>
        <input aria-label="Session date" type="date" value={date} onChange={e=>day(e.target.value)}/>
        <button disabled={!entries.length} onClick={()=>exportReport(entries)}>Export JSON · {entries.length}</button>
       </div>
       {entries.filter(r=>r.tested>0).length>1&&<details className="chart32"><summary>Compare discovery rates</summary>
         <small>Latest six matching sessions with tests. Categories and ranges affect results.</small>
         {entries.filter(r=>r.tested>0).slice(0,6).map((r,i)=><div key={i}><small>{label(r)} · {range(r)} · {r.added}/{r.tested}</small>
          <progress max={r.tested} value={r.added} aria-label={"Discovery rate "+range(r)}/><b>{(r.added*100/r.tested).toFixed(1)}%</b></div>)}
       </details>}
       <p>Latest 50 sessions for this avatar style. Resuming a scan continues its entry.</p>
       {!entries.length&&<p>{rows.length?"No matching sessions.":"Run your first scan to see its ID range and finds here."}</p>}
       {entries.slice(0,limit).map((row,i)=>{
         const state=row.status==="replaced"&&!row.pos?"Stopped":status16[row.status];
         return <article key={[row.scope,row.startedAt,i].join(":")} className={row.status}>
           <div><time>{row.updatedAt?when16.format(row.updatedAt):"Earlier checkpoint"}</time><b>{state}</b></div>
           <strong>{range(row)}</strong><div className="name16">{label(row)}</div>
           {row.status!=="complete"&&<progress aria-label="Range progress" value={row.pos} max={row.total}/>}
           {!row.pos?<small>No IDs checked</small>:row.partial>0?<small>Last ID covered {row.keys.slice(0,row.partial).map(names).join(", ")} only.</small>:null}
           {row.tested>0&&<small>{number16(row.added)} discoveries from {number16(row.tested)} tests · {(100*row.added/row.tested).toFixed(1)}% yield</small>}
           {row.stats&&<small>{row.stats.invalid} no match · {row.stats.inconclusive} uncertain · {row.stats.interruptions} interrupted checks</small>}
     <Breakdown row={row} names={names}/>
           {!!(row.recent?.length||row.stats?.issues?.length)&&<details><summary>Recent finds & issues</summary>
           {row.recent?.map(x=><p key={x.key+x.id}>{names(x.key)} #{x.id} · Found during scan</p>)}
           {row.stats?.issues?.map((x,i)=><p key={i}>{names(x.key)} #{x.id} · {x.reason}</p>)}</details>}
           <footer><span>{number16(row.tested)} tested</span><span>{number16(row.skipped+row.cached)} known or cached</span><span>{number16(row.added)} found</span></footer>
         </article>
       })}
       {entries.length>limit&&<button className="wide" onClick={()=>more(limit+10)}>Show older sessions</button>}
     </section>
   </dialog>
 </>;
}

export default function Tester({keys,names,found,inspect}){
 const [first,setFirst]=useState("1"),[scope,choose]=useState("all"),[length,setLength]=useState("10");
 const [continuous,auto]=useState(false),[job,save]=useState<any>(null),[active,run]=useState(false);
 const [health,monitor]=useState<any>({});
 const [history,setHistory]=useState<any[]>([]);
 const [saved,store]=useState<Record<string,any>>({});
 const [stopping,stop]=useState(false);
 const pending=useRef("");
 function select(next:string,rows=saved){
   const row=rows[next];
   choose(next);save(row||null);rate(0);tick.current={time:0,count:0};
   setFirst(String(row?.first??1));setLength(String(row?.length??10));auto(!!row?.continuous);
 }
 function switchTo(next:string){
   if(active){pending.current=next;command("pause")}
   else select(next);
 }
 const [round,bump]=useState(0);
 const [loading,wait]=useState(true),[error,warn]=useState(""),[speed,rate]=useState(0);
 const seq=useRef(0),tick=useRef({time:0,count:0});
 const picker=useRef<HTMLDialogElement>(null);
 const [draft,setDraft]=useState<string[]>([]);
 const picked=keys.filter(k=>draft.includes(k));
 const group=picked.length===keys.length?"all":picked.join(",");
 const groups=Object.keys(saved).filter(k=>k.includes(","));
 const list=scope==="all"?keys:scope.split(","),max=16777215;
 const valid=/^\d+$/.test(first)&&+first<=max&&(continuous||(/^\d+$/.test(length)&&+length>0&&+length<=1000&&+first+(+length)-1<=max));
 const match=job&&job.style===live.style&&job.first===+first&&job.scope===scope&&continuous===job.continuous&&(continuous||job.length===+length);
 const shown=match||active?job:null,pos=shown?.pos||0,complete=shown?.done;
 const currentId=(shown?.first??Number(first))+Math.floor(pos/(shown?.keys||list).length);
 const offset=health.offset||0;
 const until=Math.max(health.cooldown||0,shown?.retry||0)+offset;

 const reason=({rate:"Preview rate limit",service:"Preview service unavailable",network:"Preview connection failed"})[health.reason]||"Preview cooldown";
 const failedPreview=({reference:"Reference avatar",item:"Item preview",comparison:"Comparison preview"})[health.stage];
 const cool=until>Date.now();
 async function getCatalogue(){
     const r=await fetch("/studio/scan-job",{method:"POST",redirect:"error",body:new URLSearchParams({_csrf:csrf,action:"export",style:live.style})});
     if(!r.ok)throw Error();
     const {catalogue}=await r.json();
     if(!catalogue)throw Error();
     return catalogue;
 }
 async function downloadCatalogue(){
   try{exportReport(await getCatalogue());
   }catch{warn("Could not export catalogue. Check storage and sign-in.")}
 }
 async function command(action:string,initial=false){
   const turn=++seq.current,started=performance.now();
   if(action!=="status")wait(true);
   try{
     const res=await fetch("/studio/scan-job",{method:"POST",cache:"no-store",body:new URLSearchParams({
       _csrf:csrf,action,style:live.style,scope,first,length,continuous:continuous?"yes":"no"
     })});
     if(res.status===401)window.dispatchEvent(new Event("locker-expired"));
     const data=await res.json();
     if(turn!==seq.current)return;
     if(data.error||!res.ok)throw Error(data.error||"Sign in again.");
     if(action!=="status"||initial||data.running!==active)
       window.dispatchEvent(new Event("connect-alerts"));
     if(action==="status")statusTiming(performance.now()-started);
     const rows=data.checkpoints||{};
     monitor({...data.storage,offset:data.storage?.serverNow?Date.now()-data.storage.serverNow:0,damaged:data.damaged});warn("");setHistory(data.history||[]);store(rows);run(data.running);stop(data.stopping);
     const j=data.job;
     if(j)window.dispatchEvent(new CustomEvent("island-job",{detail:{
       running:data.running,stopping:data.stopping,pos:j.pos,total:j.total,continuous:j.continuous,
       done:j.done,cooling:j.retry>Date.now(),added:j.added,updatedAt:j.updatedAt
     }}));
     if(pending.current&&!data.running){
       select(pending.current,rows);pending.current="";
     }else if(data.running||initial){
       if(j?.style===live.style){
         if(initial||scope!==j.scope)select(j.scope,rows);
         else save(j);
       }
       else if(data.running)save(j);
       else select(scope,rows);
     }else save(rows[scope]||null);
     if(!j)return;
     if(j.style===live.style&&!initial)for(const {key,id,at} of [...(j.recent||[])].reverse()){
       if(at)(live.foundAt||={})[key+":"+id]=at;
       if(!live.itemFinds?.[key]?.includes(id)||(key==="top"&&live.recoveredShirts?.[id]))found(key,id);
     }
     if(!data.running){rate(0);return}
     if(!tick.current.time||action!=="status"||j.retry>Date.now()){
       tick.current={time:Date.now(),count:j.tested};rate(0);
     }else if(Date.now()-tick.current.time>1500){
       rate(Math.max(0,Math.round((j.tested-tick.current.count)*60000/(Date.now()-tick.current.time))));
     }
   }catch(e){if(turn===seq.current){pending.current="";warn(e instanceof SyntaxError?"Status unavailable. Sign in again.":e.message)}}
   finally{if(turn===seq.current){wait(false);bump(n=>n+1)}}
 }
 useEffect(()=>{command("status",true);return ()=>{seq.current++}},[]);
 useEffect(()=>{
   if(loading)return;
   if(!active&&!cool)return;
   const timer=setTimeout(()=>command("status"),stopping?450:cool?Math.min(5000,Math.max(500,until-Date.now()+50)):2400);
   return ()=>clearTimeout(timer);
 },[active,loading,job,error,cool,round,stopping,until]);
 function marker(key:string){
   const row=saved[key];
   if(!row)return "";
   return row.done?" · Finished":" · #"+(row.first+Math.floor(row.pos/row.keys.length));
 }
 // Union completed ranges per category, including the partial final ID.
 const overlaps=valid&&!active?list.flatMap(k=>{
   const intervals=history.flatMap(r=>{
     const i=r.keys.indexOf(k);
     if(i<0||r.pos<=i||(match&&!complete&&r.startedAt===job.startedAt&&r.scope===job.scope))return [];
     const start=Math.max(+first,r.first),end=Math.min(continuous?max:+first+(+length)-1,r.first+Math.floor((r.pos-1-i)/r.keys.length));
     return start<=end?[[start,end]]:[];
   }).sort((a,b)=>a[0]-b[0]);
   let last=-1,total=0;
   for(const [a,b] of intervals){total+=Math.max(0,b-Math.max(a,last+1)+1);last=Math.max(last,b)}
   return total?[names(k)+" · "+number16(total)]:[];
 }):[];
 const results=list.filter(key=>live.itemFinds?.[key]?.length);
 return <section className="idRunner" aria-label="ID tester">
   <div className="runHeading"><ScanLine size={26}/><h2>ID tester</h2><small>{cool?"Cooling down":active?"Testing":complete?"Finished":match?"Paused":"Ready"}</small></div>
   <button className="jump44" onClick={()=>document.querySelector(".finder44")?.scrollIntoView({block:"center"})}>Discovery feed & coverage <ChevronDown size={16}/></button>
   <div className="dash23">
     <div className="top23"><b>{active&&!cool&&speed>0?number16(speed)+" checks/min":complete?"Session complete":"Session overview"}</b>
       <span>{shown?.updatedAt?"Saved "+new Date(shown.updatedAt).toLocaleTimeString():"No checkpoint"}</span></div>
     {shown&&<RunInsights key={[shown.startedAt,shown.scope,active,cool].join(":")} row={shown} {...{active,cool,stopping}}/>}
     {shown&&!!shown.pos&&<div className="tiles23">{[["Verified",shown?.added],["No match",shown?.stats?.invalid],["Uncertain",shown?.stats?.inconclusive],["Known + cached",(shown?.skipped||0)+(shown?.cached||0)]].filter(([,value])=>value>0).map(([label,value])=>
       <div key={label}><strong>{shown&&value==null?"—":number16(value||0)}</strong><small>{label}</small></div>)}</div>}
     <div className="top23"><span>{health.count!=null?"Catalogue · "+number16(health.count)+" saved":"Checking catalogue"}</span>
     {!!shown?.stats?.interruptions&&<span>{shown.stats.interruptions} interrupted checks</span>}</div>
     {cool&&<div className="wait23">
       <strong>{failedPreview&&health.status?failedPreview+" · HTTP "+health.status:reason}</strong>{health.source==="review"?" · Background review":""} · <Countdown until={until}/>
       <p>{stopping?"Saving your checkpoint.":active?"Waiting for the preview service.":match&&!complete?"Testing is paused. Press Resume after the countdown.":"No test is running. You can start after the countdown."}</p>
     </div>}
     {(health.blocked||health.damaged)&&<p role="alert">Storage needs attention. Testing paused to protect saved data.</p>}
     {health.recovered&&<p role="alert">Catalogue backup in use or unavailable. Check storage.</p>}
     <Breakdown row={shown} names={names}/>
     <details><summary>Result guide & catalogue export</summary>
       <p>Verified items appeared in both previews. Saving may still fail. Uncertain results need review. Known and cached items skip repeat tests. Old bag results are listed under Shirts and retain their original category in exports.</p>
       <button disabled={active} onClick={downloadCatalogue}>Export catalogue JSON</button>
     </details>
   </div>
   <dialog className="picker14" ref={picker} aria-labelledby="categoryTitle14"
     onClick={e=>{if(e.target===picker.current)picker.current.close()}}>
     <section>
       <div className="head14">
         <h2 id="categoryTitle14">Categories</h2>
         <button aria-label="Close categories" onClick={()=>picker.current?.close()}><X size={19}/></button>
       </div>
       <div className="tools14">
         <strong aria-live="polite">{picked.length} of {keys.length}</strong>
         <button onClick={()=>setDraft(keys)}>Select all</button>
         <button onClick={()=>setDraft([])}>Clear</button>
       </div>
       <div className="options14" role="group" aria-label="Wardrobe categories">
         {keys.map(k=>{
           const on=picked.includes(k);
           return <button key={k} aria-pressed={on} onClick={()=>setDraft(on?picked.filter(x=>x!==k):[...picked,k])}>
             <i>{on&&<Check size={15} strokeWidth={3}/>}</i>
             <span>{names(k)}{saved[k]&&<small>{marker(k).slice(3)}</small>}</span>
           </button>
         })}
       </div>
       {groups.length>0&&<details>
         <summary>Saved groups ({groups.length})</summary>
         {groups.map(k=><button key={k} aria-pressed={k===group} onClick={()=>setDraft(k.split(","))}>
           {k.split(",").map(names).join(", ")}{marker(k)}
         </button>)}
       </details>}
       <div className="apply14">
         <button className="hot" disabled={!group||loading||stopping} onClick={()=>{
           picker.current?.close();
           if(group!==scope)switchTo(group);
         }}>{group===scope?"Done":active?"Pause & switch":"Use selection"}{group!==scope&&marker(group)}</button>
       </div>
     </section>
   </dialog>
   <div className="runInputs">
     <div className="scope14">Categories
       <button aria-haspopup="dialog" disabled={loading||stopping} onClick={()=>{
          setDraft(list);picker.current?.showModal();
          if(picker.current)picker.current.scrollTop=0;
       }}>
         <span>{scope==="all"?"Wardrobe ("+keys.length+")":list.map(names).join(", ")}</span><ChevronDown size={17}/>
       </button>
     </div>
     <label>Start ID<input disabled={active||loading} inputMode="numeric" value={first} maxLength={10} onChange={e=>setFirst(e.target.value)}/></label>
     <label>IDs per category<input disabled={active||loading||continuous} inputMode="numeric" value={continuous?"Continuous":length} maxLength={4} onChange={e=>setLength(e.target.value)}/></label>
     <button className="hot" disabled={loading||stopping||((!valid||health.blocked||health.damaged||cool)&&!active)} onClick={()=>{
       if(active)command("pause");
       else if(complete)setFirst(String(currentId>max?1:currentId));
       else command(match?"resume":"start");
     }}>{active?<Pause/>:<Play/>}{stopping?"Pausing…":active?"Pause":complete?"Next range":match?"Resume":"Start testing"}</button>
   </div>
   {!!overlaps.length&&<details className="overlap26"><summary>Previous sessions overlap this range · {overlaps.length} {overlaps.length===1?"category":"categories"}</summary>
     <p>Completed positions in the latest 50 sessions, including cached and known items. Overlapping ranges count once. No checks are skipped by this notice.</p>{overlaps.map(x=><div key={x}>{x}</div>)}</details>}
   <label className="auto26"><input type="checkbox" checked={continuous} disabled={active||loading} onChange={e=>auto(e.target.checked)}/>Run for up to 12 hours</label>
   <p>One scan runs at a time, for up to 12 hours. Pause before signing out to stop it.</p>
   {!valid?<p>Choose a valid starting ID and a batch of 1–1,000 IDs per category.</p>:<>
     <div className="runMeter"><strong>{complete?"Range complete":names((shown?.keys||list)[pos%(shown?.keys||list).length])+" · #"+currentId}</strong>
     <span>{pos} / {continuous?"∞":shown?.total??Number(length)*list.length}</span></div>
     {!continuous&&<progress aria-label="Test progress" value={pos} max={shown?.total??Number(length)*list.length}/>}
     {shown&&pos>0&&<div className="runMeter"><span>{number16(shown.tested)} tested{!continuous&&!complete&&" · "+number16(shown.total-pos)+" pending"}</span><span>{shown.total&&!continuous?Math.floor(pos*100/shown.total)+"%":""}</span></div>}
   </>}
   {shown?.message&&shown.message!=="Preview cooling down. Progress saved."&&<p role="status">{shown.message} </p>}
   {job&&!match&&!active&&!job.done&&<p>A new range replaces only this selection’s progress. <button onClick={()=>select(scope)}>Restore #{job.first+Math.floor(job.pos/job.keys.length)}</button></p>}
   {error&&<p role="alert">{error} <button onClick={()=>command("status",true)}>Refresh status</button></p>}
   <Finder {...{history,health,names,inspect,list,saved,select}} first={valid?+first:null}
     last={continuous?Math.min(max,Math.max(+first,currentId)+999):+first+Number(length)-1}
     disabled={active||loading||stopping} refresh={()=>command("status")}/>
   <ScanHistory rows={history} names={names}/>
   <Backup {...{getCatalogue,active}}/>
   {results.length>0&&<section className="catalogue25" aria-label="Discoveries by category">
     <h3>Discoveries by category</h3>
     <p>Loaded finds for the selected categories. Export includes every saved page.</p>
     <div>{results.map(key=><CategoryFinds key={key} category={key} ids={live.itemFinds![key]} names={names} inspect={inspect}/>)}</div>
   </section>}
 </section>
}
