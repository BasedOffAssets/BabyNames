import React,{useState,useEffect,useRef} from "react";
import {ScanLine,Play,Pause,ArrowUpRight,History,ChevronRight,Check,ChevronDown,X} from "lucide-react";
import {live,csrf} from "./account";

const number16=(n:number)=>n.toLocaleString("en-US");
const status16={complete:"Complete",running:"Running",paused:"Paused",pausing:"Pausing",replaced:"Partial"};
const when16=new Intl.DateTimeFormat(undefined,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
function ScanHistory({rows,names}){
 const ref=useRef<HTMLDialogElement>(null);
 const [filter,pick]=useState("All");
 const [limit,more]=useState(10);
 const range=row=>row.last==null?"Start #"+number16(row.first):
   "#"+number16(row.first)+(row.first===row.last?"":" – #"+number16(row.last));
 const label=row=>row.scope==="all"?"Full wardrobe":row.keys.map(names).join(" + ");
 const entries=rows.filter(r=>filter==="All"||(filter==="Complete"?r.status==="complete":r.status!=="complete"));
 return <>
   <button className="history16" onClick={()=>{pick("All");more(10);ref.current?.showModal();if(ref.current)ref.current.scrollTop=0}}>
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
       <p>Latest 50 sessions for this avatar style. Resuming a scan continues its entry.</p>
       {!entries.length&&<p>{rows.length?"No matching sessions.":"Run your first scan to see its ID range and finds here."}</p>}
       {entries.slice(0,limit).map((row,i)=>{
         const state=row.status==="replaced"&&!row.pos?"Stopped":status16[row.status];
         return <article key={[row.scope,row.startedAt,i].join(":")} className={row.status}>
           <div><time>{row.updatedAt?when16.format(row.updatedAt):"Earlier checkpoint"}</time><b>{state}</b></div>
           <strong>{range(row)}</strong><div className="name16">{label(row)}</div>
           {row.status!=="complete"&&<progress aria-label="Range progress" value={row.pos} max={row.total}/>}
           {!row.pos?<small>No IDs checked</small>:row.partial>0?<small>Last ID covered {row.keys.slice(0,row.partial).map(names).join(", ")} only.</small>:null}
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
 const list=scope==="all"?keys:scope.split(","),max=scope==="bag"?2147483647:16777215;
 const valid=/^\d+$/.test(first)&&+first<=max&&(continuous||(/^\d+$/.test(length)&&+length>0&&+length<=1000&&+first+(+length)-1<=max));
 const match=job&&job.style===live.style&&job.first===+first&&job.scope===scope&&continuous===job.continuous&&(continuous||job.length===+length);
 const shown=match||active?job:null,pos=shown?.pos||0,complete=shown?.done;
 const currentId=(shown?.first??Number(first))+Math.floor(pos/(shown?.keys||list).length);
 const cool=active&&job?.retry>Date.now();
 async function command(action:string,initial=false){
   const turn=++seq.current;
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
     const rows=data.checkpoints||{};
     warn("");setHistory(data.history||[]);store(rows);run(data.running);stop(data.stopping);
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
     if(j.style===live.style)for(const {key,id} of [...j.recent].reverse()){
       if(!live.itemFinds?.[key]?.includes(id))found(key,id);
     }
     if(!data.running){rate(0);return}
     if(!tick.current.time||action!=="status"){
       tick.current={time:Date.now(),count:j.tested};rate(0);
     }else if(Date.now()-tick.current.time>1500){
       rate(Math.max(0,Math.round((j.tested-tick.current.count)*60000/(Date.now()-tick.current.time))));
     }
   }catch(e){if(turn===seq.current){pending.current="";warn(e instanceof SyntaxError?"Status unavailable. Sign in again.":e.message)}}
   finally{if(turn===seq.current){wait(false);bump(n=>n+1)}}
 }
 useEffect(()=>{command("status",true);return ()=>{seq.current++}},[]);
 useEffect(()=>{
   if(!active||loading)return;
   const timer=setTimeout(()=>command("status"),stopping?450:cool?5000:2400);
   return ()=>clearTimeout(timer);
 },[active,loading,job,error,cool,round,stopping]);
 function marker(key:string){
   const row=saved[key];
   if(!row)return "";
   return row.done?" · Finished":" · #"+(row.first+Math.floor(row.pos/row.keys.length));
 }
 const results:{key:string,id:number}[]=[];
 for(const [key,ids] of Object.entries(live.itemFinds||{})){
   if(!list.includes(key))continue;
   for(const id of ids.slice(0,8-results.length))results.push({key,id});
   if(results.length===8)break;
 }
 return <section className="idRunner" aria-label="ID tester">
   <div className="runHeading"><ScanLine size={26}/><h2>ID tester</h2><small>{cool?"Cooling down":active?"Testing":complete?"Finished":match?"Paused":"Ready"}</small></div>
   <p>Pick one or more categories. Each selection saves its own progress.</p>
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
     <button className="hot" disabled={loading||stopping||(!valid&&!active)} onClick={()=>{
       if(active)command("pause");
       else if(complete)setFirst(String(currentId>max?1:currentId));
       else command(match?"resume":"start");
     }}>{active?<Pause/>:<Play/>}{stopping?"Pausing…":active?"Pause":complete?"Next range":match?"Resume":"Start testing"}</button>
   </div>
   <label className="auto26"><input type="checkbox" checked={continuous} disabled={active||loading} onChange={e=>auto(e.target.checked)}/>Run for up to 12 hours</label>
   <p>One scan runs at a time, for up to 12 hours. Pause before signing out to stop it.</p>
   {!valid?<p>Choose a valid starting ID and a batch of 1–1,000 IDs per category.</p>:<>
     <div className="runMeter"><strong>{complete?"Range complete":names((shown?.keys||list)[pos%(shown?.keys||list).length])+" · #"+currentId}</strong>
     <span>{pos} / {continuous?"∞":shown?.total??Number(length)*list.length}</span></div>
     {!continuous&&<progress aria-label="Test progress" value={pos} max={shown?.total??Number(length)*list.length}/>}
     <div className="runMeter"><span>{shown?.tested||0} tested · {shown?.skipped||0} known · {shown?.cached||0} cached · {shown?.added||0} added</span><span>{speed&&shown?speed+" checks/min":"— checks/min"}</span></div>
   </>}
   {shown?.message&&<p role="status">{shown.message} {cool?"Retry at "+new Date(job.retry).toLocaleTimeString():""}</p>}
   {job&&!match&&!active&&!job.done&&<p>A new range replaces only this selection’s progress. <button onClick={()=>select(scope)}>Restore #{job.first+Math.floor(job.pos/job.keys.length)}</button></p>}
   {error&&<p role="alert">{error} <button onClick={()=>command("status",true)}>Refresh status</button></p>}
   <ScanHistory rows={history} names={names}/>
   {results.length>0&&<div className="runResults">{results.map(({key,id})=>
     <button key={key+":"+id} onClick={()=>inspect(key,id)}>{names(key)} #{id}<ArrowUpRight size={15}/></button>)}</div>}
 </section>
}
