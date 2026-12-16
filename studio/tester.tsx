import React,{useState,useEffect,useRef} from "react";
import {ScanLine,Play,Pause,ArrowUpRight} from "lucide-react";
import {live,csrf} from "./account";

export default function Tester({keys,names,known,found,inspect}){
  const [first,setFirst]=useState("1"),[scope,choose]=useState("all");
  const [active,run]=useState(false),[error,warn]=useState("");
  const [stats,show]=useState({tested:0,skipped:0,added:0,speed:0,pos:0});
  const [length,setLength]=useState("10");
  const [pausing,drain]=useState(false);
  const stop=useRef(false);
  const current=useRef<AbortController|null>(null);
  const list=scope==="all"?keys:[scope];
  const total=Number(length)*list.length;
  const valid=/^\d+$/.test(first)&&/^\d+$/.test(length)&&+length>0&&+length<=1000&&+first+(+length)-1<=(scope==="bag"?2147483647:16777215);
  const complete=valid&&stats.pos===total;
  const currentId=Number(first)+Math.floor(stats.pos/list.length);
  function reset(){
    show({tested:0,skipped:0,added:0,speed:0,pos:0});warn("");
  }
  useEffect(()=>()=>{current.current?.abort();current.current=null},[]);
  async function start(){
    if(!valid||current.current)return;
    const job=new AbortController();
    current.current=job;
    run(true);warn("");
    const start=performance.now(),snapshot={...stats,speed:0};
    const initial=stats.tested;
    stop.current=false;
    async function check(pos:number){
      const key=list[pos%list.length],id=Number(first)+Math.floor(pos/list.length);
      if(known(key,id))return "known";
      const res=await fetch("/studio/test-item",{method:"POST",signal:job.signal,
        body:new URLSearchParams({_csrf:csrf,style:live.style,key,id:String(id)})});
      if(res.status===401||res.status===403)throw Error("Sign in as Main and reopen Code index.");
      const data=await res.json();
      if(data.error)throw Error(data.error);
      if(!res.ok||!["found","miss","known"].includes(data.status))throw Error("Check interrupted. Resume to retry.");
      if(data.status==="found"&&!job.signal.aborted)found(key,id);
      return data.status;
    }
    try{
      while(snapshot.pos<total&&!job.signal.aborted&&!stop.current){
        const results=await Promise.allSettled(Array.from({length:Math.min(3,total-snapshot.pos)},(_,i)=>check(snapshot.pos+i)));
        if(job.signal.aborted)return;
        for(const row of results){
          if(row.status==="rejected")throw row.reason;
          if(row.value==="known")snapshot.skipped++;
          else snapshot.tested++;
          if(row.value==="found")snapshot.added++;
          snapshot.pos++;
          snapshot.speed=performance.now()-start>2000?Math.round(60000*(snapshot.tested-initial)/(performance.now()-start)):0;
          show({...snapshot});
        }
        if(snapshot.pos%30===0)await new Promise(r=>setTimeout(r,0));
      }
    }catch(e){
      if(!job.signal.aborted)warn(e instanceof SyntaxError?"No result. Reload and sign in again.":e.message);
    }finally{
      if(current.current===job){current.current=null;run(false);drain(false)}
    }
  }
  const results=Object.entries(live.itemFinds||{}).flatMap(([key,ids])=>ids.map(id=>({key,id})));
  return <section className="idRunner" aria-label="ID tester">
    <div className="runHeading"><ScanLine size={26}/><h2>ID tester</h2><small>{active?"Testing":complete?"Finished":stats.pos||error?"Paused":"Ready"}</small></div>
    <p>Checks each ID across the selected categories. Two matching preview angles add an item to the shared catalogue. Keep this tab open.</p>
    <div className="runInputs">
      <label>Category<select disabled={active} value={scope} onChange={e=>{reset();choose(e.target.value)}}>
        <option value="all">All categories ({keys.length})</option>
        {keys.map(k=><option key={k} value={k}>{names(k)}</option>)}
      </select></label>
      <label>Start ID<input disabled={active} inputMode="numeric" value={first} maxLength={10} onChange={e=>{reset();setFirst(e.target.value)}}/></label>
      <label>IDs per category<input disabled={active} inputMode="numeric" value={length} maxLength={4} onChange={e=>{reset();setLength(e.target.value)}}/></label>
      <button className="hot" disabled={!valid||pausing} onClick={()=>{
        if(active){stop.current=true;drain(true)}
        else if(complete){reset();setFirst(String(currentId))}
        else start();
      }}>{active?<Pause/>:<Play/>}{pausing?"Pausing…":active?"Pause":complete?"Next range":stats.pos||error?"Resume":"Start testing"}</button>
    </div>
    {!valid?<p>Choose a start ID from 0 and a batch of 1–1,000 IDs within the category limit.</p>:<>
      <div className="runMeter"><strong>{complete?"Range complete":names(list[stats.pos%list.length])+" · #"+currentId}</strong><span>{stats.pos} / {total}</span></div>
      <progress aria-label="Test progress" value={stats.pos} max={total}/>
      <div className="runMeter"><span>{stats.tested} tested · {stats.skipped} known · {stats.added} added</span><span>{stats.speed>0?stats.speed+" checks/min":"— checks/min"}</span></div>
    </>}
    {error&&<p role="alert">{error}</p>}
    {results.length>0&&<div className="runResults">{results.slice(0,8).map(({key,id})=>
      <button key={key+":"+id} onClick={()=>inspect(key,id)}>{names(key)} #{id}<ArrowUpRight size={15}/></button>)}</div>}
  </section>
}
