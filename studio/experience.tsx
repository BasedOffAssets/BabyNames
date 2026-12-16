import {useRef,useEffect,useState} from "react";
import {live,csrf,storageStyle} from "./account";

export function useIssues(){
 const [items,set]=useState(live.prints||[]);
 const [problem,error]=useState(false);
 const [attempt,retry]=useState(0);
 useEffect(()=>{
  let alive=true,busy=false;
  const abort=new AbortController();
  const check=async()=>{
   if(document.hidden||busy)return;
   busy=true;
   try{
    const response=await fetch("/studio/prints/index",{signal:abort.signal,cache:"no-store"});
    if(response.status===401)window.dispatchEvent(new Event("locker-expired"));
    if(!response.ok)throw Error();
    const next=await response.json();
    if(!Array.isArray(next))throw Error();
    if(alive){set(next);error(false)}
   }catch{if(alive)error(true)}
   finally{busy=false}
  };
  check();
  const timer=setInterval(check,60000);
  document.addEventListener("visibilitychange",check);
  return ()=>{alive=false;abort.abort();clearInterval(timer);document.removeEventListener("visibilitychange",check)};
 },[attempt]);
 return {items,problem,reload:()=>retry(n=>n+1)}
}
let queue=Promise.resolve();
export function syncDisplay(p,notify){
 const body=new URLSearchParams({_csrf:csrf,room:String(p.room),finish:String(p.finish)});
 queue=queue.then(async()=>{
   const response=await fetch("/studio/display",{method:"POST",body,redirect:"error"});
    if(response.status===401)window.dispatchEvent(new Event("locker-expired"));
   if(!response.ok)throw Error();
 }).catch(()=>notify("Saved locally. Display sync unavailable."));
}
export function AccountBar({sync}){
 const [online,set]=useState(navigator.onLine),[expired,expire]=useState(false);
 const sheet=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
   const update=()=>set(navigator.onLine),end=()=>expire(true);
   window.addEventListener("online",update);window.addEventListener("offline",update);
   window.addEventListener("locker-expired",end);
   try{
     const owner=localStorage.getItem("locker.offline.owner");
     if(owner&&owner!=="locker.editions.1."+storageStyle){
       localStorage.removeItem("locker.offline.owner");localStorage.removeItem("locker.reader");
       for(const key of Object.keys(localStorage))if(key.startsWith("locker.offline.thumb.")||key.startsWith("locker.reader."))localStorage.removeItem(key);
     }
   }catch{}
   return ()=>{window.removeEventListener("online",update);window.removeEventListener("offline",update);window.removeEventListener("locker-expired",end)}
 },[]);
 return <div className="accountBar16">
   <button onClick={()=>sheet.current?.showModal()}>{live.profileName||"Main"}　⇄</button>
   <a href="/security">Security</a>
   {!live.profile&&<a href="/security/admin">Admin</a>}
   <small role="status">{online?sync:"Offline · changes on this device"}</small>
   {expired&&<aside role="alert">Session expired. <a href="/" target="_blank" rel="noopener">Sign in ↗</a><button onClick={()=>expire(false)}>Dismiss</button></aside>}
   <dialog ref={sheet} className="switch16" aria-label="Switch profile">
    <button onClick={()=>sheet.current.close()}>Close</button>
    <h2>Switch profile</h2>
    <p>Save your look before switching.</p>
    {live.switchable?.map(row=><form key={row.id} method="post" action="/accounts/switch">
      <input type="hidden" name="_csrf" value={csrf}/><input type="hidden" name="account" value={row.id}/>
      <button disabled={row.id===(live.profile||"main")}>{row.name}　{row.id===(live.profile||"main")?"Selected":"→"}</button>
    </form>)}
    <a href="/connection">Manage connections ↗</a>
   </dialog>
 </div>
}
