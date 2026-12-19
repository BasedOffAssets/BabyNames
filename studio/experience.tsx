import {ProfileName} from "./portrait";
import {X,ArrowUpRight,UserRoundPlus,Check,ArrowRightLeft} from "lucide-react";
import {src} from "./model";
import {useRef,useEffect,useState} from "react";
import {Frame,Scene} from "./portrait";
import {live,csrf,storageStyle,useAppearance} from "./account";

let queue=Promise.resolve();
export function syncDisplay(p,notify){
 const body=new URLSearchParams({_csrf:csrf,room:String(p.room),finish:String(p.finish)});
 queue=queue.then(async()=>{
   const response=await fetch("/studio/display",{method:"POST",body,redirect:"error"});
    if(response.status===401)window.dispatchEvent(new Event("locker-expired"));
   if(!response.ok)throw Error();
 }).catch(()=>notify("Saved locally. Display sync unavailable."));
}
export function AccountBar({sync,eyes,localTake}){
 const style=useAppearance();
 const [online,set]=useState(navigator.onLine),[expired,expire]=useState(false);
 const [switching,choose]=useState(false);
 const [query,search]=useState("");
 const favKey="locker.preferred."+storageStyle;
 const [fav,pin]=useState(()=>{try{return localStorage.getItem(favKey)||""}catch{return ""}});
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
   <button onClick={()=>{choose(true);sheet.current?.showModal()}} aria-label={"Switch profile · "+(live.profileName||"Profile")}><Frame frame={style.frame} compact><span className="mini18"><img alt="" referrerPolicy="no-referrer" src={src(live.current,0)}/></span></Frame><ProfileName as="b" owner={live.isAdmin}>@{live.profileName||"Profile"}</ProfileName> ⇄</button>
   <a href="/security">Security</a>
   {live.isAdmin&&<a href="/security/admin">Admin</a>}
   <a href="/privacy" target="_blank" rel="noopener">Privacy &amp; terms</a>
   <small role="status">{online?sync:"Offline · changes on this device"}</small>
   {expired&&<aside role="alert">Session expired. <a href="/" target="_blank" rel="noopener">Sign in ↗</a><button onClick={()=>expire(false)}>Dismiss</button></aside>}
   <dialog ref={sheet} className="switch16 pass11" aria-label="Switch profile" onClose={()=>choose(false)} onClick={e=>{if(e.target===sheet.current)sheet.current.close()}}>
    {switching&&<section>
     <div className="heading11"><div><small>LOCKER / ACCOUNTS</small><h2>Switch profile</h2></div><button aria-label="Close switcher" onClick={()=>sheet.current?.close()}><X/></button></div>
     <div className="cover11 art28"><Scene scene={style.scene}/>
       <div className="identity29">
         <ProfileName as="b" owner={live.isAdmin}>@{live.profileName}</ProfileName>
         {live.isAdmin&&<span>Administrator</span>}
         <small><Check size={14}/> ACTIVE</small>
         {!live.isAdmin&&<span>{live.controls?.linked?"Linked profile":"Member"}</span>}
       </div>
       <Frame frame={style.frame}><Face11 name={live.profileName||"L"} url={src(live.current)}/></Frame>
     </div>
     {live.switchable?.some(r=>r.id!==(live.profile||"main"))&&<>
       <h3>Linked profiles</h3>
       <input type="search" className="search22" placeholder="Find a profile" aria-label="Find a profile" value={query} onChange={e=>search(e.target.value)}/>
       {live.switchable.filter(r=>r.id!==(live.profile||"main")&&r.name.toLowerCase().includes(query.trim().toLowerCase().replace(/^@/,""))).sort((a,b)=>Number(b.id===fav)-Number(a.id===fav)).map(row=><form key={row.id} method="post" action="/accounts/switch" onSubmit={e=>{
         if(!confirm("Switch from @"+live.profileName+" to @"+row.name+"? The linked avatar opens first. Only @"+row.name+"’s matching device draft can be resumed. Your current draft stays on this device."))e.preventDefault()
       }}>
        <input type="hidden" name="_csrf" value={csrf}/><input type="hidden" name="account" value={row.id}/>
        <button className="member11">
         <Frame frame={row.appearance.frame}><Face11 name={row.name} url={row.connected?"/security/linked-portrait/"+row.id:""}/></Frame>
         <span><ProfileName as="strong" owner={row.id==="main"}>@{row.name}</ProfileName><small>{row.connected?"Switch to this profile":"Reconnect needed"}</small></span><ArrowRightLeft size={18}/>
        </button>
       <button type="button" aria-pressed={fav===row.id} onClick={()=>{const next=fav===row.id?"":row.id;pin(next);try{localStorage.setItem(favKey,next)}catch{}}}>{fav===row.id?"★ Pinned · Unpin":"☆ Pin to top"}</button>
       </form>)}</>}
     <div className="links11">
       <a href="/signin?switch=1"><ArrowRightLeft size={19}/>Sign in to another account<ArrowUpRight size={17}/></a>
       <a href="/connection"><UserRoundPlus size={19}/>Manage connections<ArrowUpRight size={17}/></a>
     </div>
     <p>{localTake?localTake+" stays on this device. Switching never applies a take. "+(eyes?.enabled?"RGB is running on @"+live.profileName+". Stop it in Account to end rotation.":""):"Save your look before switching."}</p>
    </section>}
   </dialog>
 </div>
}
export function Face11({url,name}:{url:string,name:string}){
 const [ready,show]=useState("");
 return <span aria-hidden className="face11">{(!url||ready!==url)&&name.slice(0,2).toUpperCase()}
 {url&&<img src={url} alt="" referrerPolicy="no-referrer" onLoad={()=>show(url)} style={{opacity:ready===url?1:0}}/>}</span>
}
