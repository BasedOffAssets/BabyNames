import {useEffect,useState} from "react";
import {live,csrf,storageStyle} from "./account";
export async function request(op:string,extra={}){
 const r=await fetch("/studio/collection",{signal:typeof AbortSignal.timeout==="function"?AbortSignal.timeout(12000):undefined,method:"POST",redirect:"error",body:new URLSearchParams({_csrf:csrf,style:live.style,op,...extra})});
 if(!r.ok&&r.status!==409)throw Error();
 return {...await r.json(),conflict:r.status===409}
}
export function Relay({v,apply,go,show,changed}){
 const [remote,set]=useState<any>(),[busy,wait]=useState(false),[msg,note]=useState("");
 const key="locker.home."+storageStyle;
 const [hidden,toggle]=useState(()=>{try{return localStorage.getItem(key)==="1"}catch{return false}});
 useEffect(()=>{let active=true;
 const read=()=>{if(!document.hidden)request("draft").then(r=>{if(active)set(old=>old?.revision>r.revision?old:r)}).catch(()=>{})};
 read();window.addEventListener("focus",read);window.addEventListener("online",read);
 const id=setInterval(read,30000);return()=>{active=false;clearInterval(id);window.removeEventListener("focus",read);window.removeEventListener("online",read)}},[]);
 async function save(){
 wait(true);
 try{const r=await request("saveDraft",{revision:String(remote.revision),data:JSON.stringify(v)});
 set(r);note(r.conflict?"Another device saved first. Preview its draft before replacing it.":"Saved to your account.")}
 catch{note("Unable to sync. Your local preview is unchanged.")}finally{wait(false)}
 }
 return <section className="relay22"><header><b>@{live.profileName} · Workspace</b><button aria-expanded={!hidden} onClick={()=>{toggle(!hidden);try{localStorage.setItem(key,hidden?"0":"1")}catch{}}}>{hidden?"Show":"Hide"}</button></header>
 {!hidden&&<><div><button onClick={()=>go("Face studio")}>{changed?"Continue editing":"Face studio"} ↗</button>
 <button onClick={()=>show("Photo Booth")}>Photo booth</button>
 <button disabled={busy||!remote} onClick={save}>{busy?"Saving…":remote?.v?"Replace cloud draft":"Save cloud draft"}</button>
 {remote?.v&&<button onClick={()=>{apply(remote.v);note("Preview loaded. Your linked avatar is unchanged.")}}>Preview draft · {new Date(remote.updated).toLocaleString()}</button>}</div>
 <small role="status">{msg||(!remote?"Waiting for connection":remote.v?"One shared draft across your devices.":"Save a draft here to open it on another device.")}</small></>}
 </section>
}
