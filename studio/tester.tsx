import React,{useState,useEffect,useRef} from "react";
import {ScanLine,Play,Pause,ArrowUpRight} from "lucide-react";
import {live,csrf} from "./account";

export default function Tester({keys,names,found,inspect}){
 const [first,setFirst]=useState("1"),[scope,choose]=useState("all"),[length,setLength]=useState("10");
 const [continuous,auto]=useState(false),[job,save]=useState<any>(null),[active,run]=useState(false);
 const [round,bump]=useState(0);
 const [loading,wait]=useState(true),[error,warn]=useState(""),[speed,rate]=useState(0);
 const seq=useRef(0),tick=useRef({time:0,count:0});
 const list=scope==="all"?keys:[scope],max=scope==="bag"?2147483647:16777215;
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
     warn("");save(data.job);run(data.running);
     const j=data.job;
     if(!j)return;
     if((initial||data.running)&&j.style===live.style){
       setFirst(String(j.first));choose(j.scope);auto(j.continuous);setLength(String(j.length||10));
     }
     if(j.style===live.style)for(const {key,id} of [...j.recent].reverse()){
       if(!live.itemFinds?.[key]?.includes(id))found(key,id);
     }
     if(!tick.current.time||action!=="status"){
       tick.current={time:Date.now(),count:j.tested};rate(0);
     }else if(Date.now()-tick.current.time>1500){
       rate(Math.max(0,Math.round((j.tested-tick.current.count)*60000/(Date.now()-tick.current.time))));
     }
   }catch(e){if(turn===seq.current)warn(e instanceof SyntaxError?"Status unavailable. Sign in again.":e.message)}
   finally{if(turn===seq.current){wait(false);bump(n=>n+1)}}
 }
 useEffect(()=>{command("status",true);return ()=>{seq.current++}},[]);
 useEffect(()=>{
   if(!active||loading)return;
   const timer=setTimeout(()=>command("status"),cool?5000:2400);
   return ()=>clearTimeout(timer);
 },[active,loading,job,error,cool,round]);
 const results:{key:string,id:number}[]=[];
 for(const [key,ids] of Object.entries(live.itemFinds||{})){
   if(!keys.includes(key))continue;
   for(const id of ids.slice(0,8-results.length))results.push({key,id});
   if(results.length===8)break;
 }
 return <section className="idRunner" aria-label="ID tester">
   <div className="runHeading"><ScanLine size={26}/><h2>ID tester</h2><small>{cool?"Cooling down":active?"Testing":complete?"Finished":match?"Paused":"Ready"}</small></div>
   <p>Each find needs a visible change from two angles. Progress saves on the server. Repeat runs reuse unchanged previews for five minutes. You can close this tab.</p>
   <div className="runInputs">
     <label>Category<select disabled={active||loading} value={scope} onChange={e=>choose(e.target.value)}>
       <option value="all">Wardrobe ({keys.length})</option>
       {keys.map(k=><option key={k} value={k}>{names(k)}</option>)}
     </select></label>
     <label>Start ID<input disabled={active||loading} inputMode="numeric" value={first} maxLength={10} onChange={e=>setFirst(e.target.value)}/></label>
     <label>IDs per category<input disabled={active||loading||continuous} inputMode="numeric" value={continuous?"Continuous":length} maxLength={4} onChange={e=>setLength(e.target.value)}/></label>
     <button className="hot" disabled={loading||job?.stopping||(!valid&&!active)} onClick={()=>{
       if(active)command("pause");
       else if(complete)setFirst(String(currentId>max?1:currentId));
       else command(match?"resume":"start");
     }}>{active?<Pause/>:<Play/>}{job?.stopping?"Pausing…":active?"Pause":complete?"Next range":match?"Resume":"Start testing"}</button>
   </div>
   <label className="auto26"><input type="checkbox" checked={continuous} disabled={active||loading} onChange={e=>auto(e.target.checked)}/>Run for up to 12 hours</label>
   <p>One background job at a time · up to 12 hours per run. Jobs resume after restarts. Pause here before signing out if you want to stop.</p>
   {!valid?<p>Choose a valid starting ID and a batch of 1–1,000 IDs per category.</p>:<>
     <div className="runMeter"><strong>{complete?"Range complete":names((shown?.keys||list)[pos%(shown?.keys||list).length])+" · #"+currentId}</strong>
     <span>{pos} / {continuous?"∞":shown?.total??Number(length)*list.length}</span></div>
     {!continuous&&<progress aria-label="Test progress" value={pos} max={shown?.total??Number(length)*list.length}/>}
     <div className="runMeter"><span>{shown?.tested||0} tested · {shown?.skipped||0} known · {shown?.cached||0} cached · {shown?.added||0} added</span><span>{speed&&shown?speed+" checks/min":"— checks/min"}</span></div>
   </>}
   {shown?.message&&<p role="status">{shown.message} {cool?"Retry at "+new Date(job.retry).toLocaleTimeString():""}</p>}
   {job&&!match&&!active&&!job.done&&<p>Starting a different scan replaces the saved checkpoint at #{job.first+Math.floor(job.pos/job.keys.length)}.</p>}
   {error&&<p role="alert">{error} <button onClick={()=>command("status",true)}>Refresh status</button></p>}
   {results.length>0&&<div className="runResults">{results.map(({key,id})=>
     <button key={key+":"+id} onClick={()=>inspect(key,id)}>{names(key)} #{id}<ArrowUpRight size={15}/></button>)}</div>}
 </section>
}
