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

function Study({category,id,close}){
  const ref=useRef<HTMLDialogElement>(null);
  const [image,setImage]=useState("Loading preview…");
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
  </dialog>
}

export default function TesterWorkspace(){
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
    <Tester keys={live.scanKeys!} names={title} found={found} inspect={(category,id)=>inspect({category,id})}/>
    {item&&<Study {...item} close={()=>inspect(null)}/>}
  </main>
}
