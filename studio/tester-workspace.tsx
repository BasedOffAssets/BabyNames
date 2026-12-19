import {useEffect,useRef,useState} from "react";
import {ArrowLeft,ShieldCheck,X} from "lucide-react";
import {live} from "./account";
import {change,src,title} from "./model";
import {evidence,Review,useQueue} from "./evidence";
import Tester from "./tester";

function found(key:string,id:number){
  const recovered=key==="top"&&live.recoveredShirts?.[id];
  if(recovered)delete live.recoveredShirts![id];
  const ids=live.itemFinds?.[key]||[];
  (live.itemFinds||={})[key]=[id,...(recovered?ids.filter(n=>n!==id):ids)];
}

function Study({category,id,close,decisions,record}){
  const ref=useRef<HTMLDialogElement>(null);
  const [image,setImage]=useState("Loading preview…");
  const [reason,type]=useState("")
  const tag=category+":"+id
  const last=decisions[tag]
  const slot=category==="dress"?"top":category;
  const fit=change(live.current,slot,id);
  if(category==="dress")fit.bottom=id;
  useQueue();
  useEffect(()=>{ref.current?.showModal()},[]);
  return <dialog ref={ref} className="studyAdmin" onClose={close} aria-labelledby="studyTitle">
    <div className="line"><h2 id="studyTitle">{title(category)} #{id}</h2>
      <button aria-label="Close inspection" onClick={()=>ref.current?.close()}><X/></button></div>
    <p>Prior status · {evidence(slot,id)}</p>
    <img src={src(fit)} alt={title(category)+" #"+id} referrerPolicy="no-referrer"
      onLoad={()=>setImage("")} onError={()=>setImage("Unresolved · preview unavailable")}/>
    {image&&<p role="status">{image}</p>}
    <Review slot={slot} id={id}/>
    <section className="form4">
      {last&&<p>{last.status} · @{last.by} · {new Date(last.at).toLocaleString()}<br/>{last.reason}</p>}
      <label>Decision reason<input value={reason} maxLength={160} onChange={e=>type(e.target.value)}/></label>
      <div className="pair4">{["Verified","Rejected","Unresolved"].map(status=><button key={status}
        disabled={!reason.trim()||!!image&&status!=="Unresolved"}
        onClick={()=>{if(record(tag,{status,by:live.profileName,at:Date.now(),reason:reason.trim()}))ref.current?.close()}}>{status}</button>)}</div>
      <small>Review log on this device only. The shared catalogue stays unchanged.</small>
    </section>
  </dialog>
}

export default function TesterWorkspace(){
  const storage="locker.review4."+live.style
  const queue=useQueue()
  const [decisions,set]=useState(()=>{try{return JSON.parse(localStorage.getItem(storage)||"{}")||{}}catch{return {}}})
  const [kind,issue]=useState(""),[slot,category]=useState(""),[state,filter]=useState("")
  function record(tag,row){
    try{const next={...decisions,[tag]:row};localStorage.setItem(storage,JSON.stringify(next));set(next);return true}
    catch{alert("Review log unavailable. Decision not saved.");return false}
  }
  const tags=[...new Set([...Object.keys(queue),...Object.keys(decisions)])]
  const [item,inspect]=useState<{category:string,id:number}|null>(null);
  useEffect(()=>{document.title="ID tester · Locker Admin"},[]);
  return <main className="testerAdmin">
    <nav aria-label="Administration"><a href="/security/admin"><ArrowLeft size={17}/> Administration</a>
      <a href="/studio">Locker ↗</a></nav>
    <div className="deskAdmin">
      <div><span className="kicker"><ShieldCheck size={16}/> Admin workspace</span>
        <h1>Catalogue lab</h1></div>
      <small>Style {live.style} · {live.scanKeys!.length} categories</small>
    </div>
    <details className="review4"><summary>Review queue · {tags.length} on this device</summary>
     <div className="pair4">
      <select aria-label="Issue" value={kind} onChange={e=>issue(e.target.value)}><option value="">All issues</option>{["Looks blank","Wrong category","Duplicate"].map(x=><option key={x}>{x}</option>)}</select>
      <select aria-label="Review category" value={slot} onChange={e=>category(e.target.value)}><option value="">All categories</option>{[...new Set(tags.map(t=>t.split(":")[0]))].map(x=><option key={x} value={x}>{title(x)}</option>)}</select>
      <select aria-label="Review state" value={state} onChange={e=>filter(e.target.value)}><option value="">All states</option>{["Unreviewed","Verified","Rejected","Unresolved"].map(x=><option key={x}>{x}</option>)}</select>
     </div>
     {tags.map(tag=>{
       const [category,id]=tag.split(":")
       const status=decisions[tag]?.status||"Unreviewed"
       if(kind&&queue[tag]?.reason!==kind||slot&&category!==slot||state&&state!==status)return null
       return <button key={tag} onClick={()=>inspect({category,id:+id})}>{title(category)} #{id} · {queue[tag]?.reason||"Inspection"} · {status}</button>
     })}
     {!tags.length&&<p>Report a piece from Item study to review it here.</p>}
    </details>
    <Tester keys={live.scanKeys!} names={title} found={found} inspect={(category,id)=>inspect({category,id})}/>
    {item&&<Study {...item} {...{decisions,record}} close={()=>inspect(null)}/>}
  </main>
}
