import {createPortal} from "react-dom";
import {Fragment,useState,useEffect,useRef} from "react";
import {live,storageStyle} from "./account";
import {social,useCommunity} from "./community";
import {src,resolveLook,change,names} from "./model";
import {Search,X,ArrowUpRight} from "lucide-react";

export function Spotlight(props){
 const [open,set]=useState(false);
 useEffect(()=>{
   const key=e=>{
     if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"&&!document.querySelector("dialog[open]")){
       e.preventDefault();set(true)
     }
   };
   window.addEventListener("keydown",key);
   return ()=>window.removeEventListener("keydown",key)
 },[]);
 return <><button aria-label="Search Locker" title="Search Locker (Ctrl / ⌘ K)" className="spotButton26" onClick={()=>set(true)}><Search size={18}/></button>
 {open&&createPortal(<Finder {...props} close={()=>set(false)}/>,document.body)}</>
}
function Finder({pages,go,close,all,name,title,looks,inspect,previewLook,target,settings,show,searchIndex,partial}){
 const ref=useRef<HTMLDialogElement>(null);
 const [query,type]=useState(""),[remote,results]=useState<any[]>([]),[offline,fail]=useState(false);
 const idOnly=query.trim().startsWith("#"),people=query.trim().startsWith("@");
 const q=query.toLowerCase().trim().replace(/^[#@]/,"");
 const allowed=!live.controls?.linked&&!live.controls?.chat;
 const lookup=!idOnly&&q&&allowed?(people?"@":"")+q:"";
 const [done,finish]=useState("");
 useEffect(()=>{const d=ref.current!;d.showModal();d.querySelector("input")?.focus();return()=>d.close()},[]);
 useEffect(()=>{
   let mounted=true;results(old=>old.length?[]:old);fail(false);finish("");
   if(!lookup)return;
   const timer=setTimeout(()=>social("lookup",{text:q.slice(0,80),scope:people?"contacts":"all"}).then(r=>{if(mounted)results(r.hits.map(hit=>({...hit,lookup})))}).catch(()=>{if(mounted)fail(true)}).finally(()=>{if(mounted)finish(lookup)}),320);
   return()=>{mounted=false;clearTimeout(timer)}
 },[lookup,people,q]);
 const rows:any[]=[];
 function add(kind,text,fn,terms=""){if((text+" "+terms).toLowerCase().includes(q))rows.push({kind,text,fn})}
 if(!idOnly&&!people){
 for(const p of pages)add("Go to",p==="Friends"?"Connect":p,()=>go(p),p+" "+(p==="Wardrobe"?"fits clothing":p==="Looks"?"saved outfits":""));
 for(const p of ["Account","Security","Privacy","Notifications","Storage","Performance","Accessibility","Data"])
   add("Settings",p,()=>settings(p),({Security:"password login authenticator"+(live.isAdmin?" passkey":""),Data:"backup restore",Performance:"memory",Accessibility:"motion contrast"})[p]);
 if(live.isAdmin)add("Administration","ID tester",()=>location.assign("/security/tester"),"sessions history discoveries");
 if(!live.controls?.linked&&!live.controls?.chat)for(const panel of ["Feed","My profile","Add a friend"])add("Connect",panel,()=>{target({panel});go("Friends")});
 for(const p of ["Member pass"])add("Open",p,()=>show(p));
 }
 const exact=/^\d{1,10}$/.test(q)?Number(q):-1;
 const matches:any[]=[];
 if(q&&!people&&(!idOnly||exact>=0)){
   let labels={};try{labels=JSON.parse(localStorage.getItem("locker19."+storageStyle+".labels")||"{}")}catch{}
   if(exact>=0)for(const [k,ids] of Object.entries(all) as any){
     if(k.includes("_tone")||!ids.includes(exact))continue;
     const label=labels?.[k+":"+exact]||name(k,exact);
     matches.push({kind:"Exact ID",text:title(k)+" · #"+exact+" · "+label,fn:()=>inspect(k,exact)});
   }
   rows.unshift(...matches);
   if(!idOnly){
   for(const l of looks.filter(l=>l.name.toLowerCase().includes(q)).slice(0,8))add("Preview look",l.name,()=>previewLook(l));
   let left=36;
   outer:for(const [k,ids] of Object.entries(all) as any){
     if(k.includes("_tone"))continue;
     for(const n of ids){
       if(n<0||n===exact)continue;
       const label=labels?.[k+":"+n]||name(k,n),text=title(k)+" · "+label+" #"+n;
       if(!text.toLowerCase().includes(q))continue;
       add(live.itemFinds?.[k]?.includes(n)?"Discovery":"Item",text,()=>inspect(k,n));
       if(!--left)break outer;
     }
   }
 }
   if(!rows.length)rows.push({kind:"Items",text:partial?"No matches in loaded items":"No local matches",info:true});
   rows.push({kind:"Catalogue",text:"Search Code index for “"+q+"”",fn:()=>searchIndex(q)});
 }
 // Append asynchronous matches so they never displace the active local choice.
 for(const r of remote)if(lookup&&r.lookup===lookup)rows.push({kind:"Connect",text:r.title+(r.detail?" · "+r.detail:""),fn:()=>{target({id:r.thread,query:r.detail?q:""});go("Friends")}});
 const move=(e,first=false)=>{
   if(e.nativeEvent.isComposing)return;
   if(!first&&e.key!=="ArrowDown"&&e.key!=="ArrowUp")return;
   const buttons=Array.from(ref.current!.querySelectorAll<HTMLButtonElement>("section>button"));
   const i=first?0:buttons.indexOf(e.target)+(e.key==="ArrowDown"?1:-1);
   e.preventDefault();
   if(i<0)ref.current?.querySelector("input")?.focus();
   else buttons[i]?.focus();
 };
 const choose=r=>{if(r){close();r.fn()}};
 return <dialog className="finder26" aria-label="Spotlight" ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
  <section onKeyDown={e=>move(e)}><header><Search/><input type="search" aria-label="Search everything" placeholder="Search Locker…" maxLength={80} value={query} onChange={e=>type(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing){
     e.preventDefault();
     if(matches.length>1)move(e,true);
     else if(q)choose(rows.find(r=>r.fn));
   }}}/><button aria-label="Close search" onClick={close}><X/></button></header>
   {lookup&&offline&&<p>Connect search unavailable.</p>}
   {!rows.length&&!offline&&<p>{people?(!allowed?"Connect search unavailable.":!q?"Enter a name after @.":done===lookup?"No matching contacts.":"Searching contacts…"):"Enter an item number after #."}</p>}
   {matches.length>1&&<p>Choose a category for this ID.</p>}
   {rows.map((r,i)=>r.info?<p key={i}>{r.text}</p>:<Fragment key={i}>
     {rows[i-1]?.kind!==r.kind&&<h3>{r.kind}</h3>}
     <button title={r.text} onClick={()=>choose(r)}><span>{r.text}</span><ArrowUpRight size={16}/></button>
   </Fragment>)}
  </section>
 </dialog>
}
import {evidence,useQueue} from "./evidence";
export function Editorial({looks,day,v,go,inspect,apply,name,setTarget}){
 const {data}=useCommunity("feed",{home:"yes"});
 const reports=useQueue();
 const latest=Object.entries(live.foundAt||{}).sort((a,b)=>b[1]-a[1]).filter(([t])=>{const [k,n]=t.split(":");return !reports[(k==="dress"?"top":k)+":"+n]&&live.itemFinds?.[k]?.includes(+n)}).slice(0,6);
 const featured=data.featured||[];
 const issue=Array.from(live.profileName||"").reduce((n,c)=>n+c.charCodeAt(0),Math.floor(Date.parse(day)/86400000));
 const pick=looks[issue%looks.length];
 const item=([tag,at])=>{
   const [raw,n]=tag.split(":"),k=raw==="dress"?"top":raw;
   const title=raw==="dress"?"Dress":name(k,+n).replace(/\s*#\d+$/,"")||names[k];
   return <button key={tag} className="find32" onClick={()=>inspect(k,+n)}>
    <span><img loading="lazy" referrerPolicy="no-referrer" src={src(change(v,k,+n))} alt="" onError={e=>e.currentTarget.hidden=true}/></span>
    <b><span>{title}</span><ArrowUpRight/></b><strong>#{n}</strong>
    <small>{evidence(k,+n)}</small>
   </button>
 };
 return <div className={"daily26 issue"+issue%2}>
 {pick&&<button className="dailyPick26" onClick={()=>{if(apply(resolveLook(v,pick.v))!==false)go("Wardrobe")}}>
 <img loading="lazy" src={src(resolveLook(v,pick.v))} alt=""/><span><small>FROM YOUR LOOKS / TODAY</small>{pick.name}</span>↗</button>}
 {featured.length>0&&<section className="edit26"><header><h2>From friends</h2><button onClick={()=>{setTarget({panel:"Feed"});go("Friends")}}>Feed ↗</button></header>
 <div className="strip26">{featured.map(x=><button key={x.name} onClick={()=>{if(apply(resolveLook(v,x.fit))!==false)go("Wardrobe")}}><img loading="lazy" src={src(resolveLook(v,x.fit))} alt="Preview featured outfit"/><span className={x.owner?"owner36":""}>@{x.name}</span></button>)}</div></section>}
 {!!latest.length&&<section className="edit26 finds32"><header><h2>New finds</h2><button onClick={()=>go("Code index")}>Index <ArrowUpRight/></button></header><div className="strip26">{latest.map(item)}</div></section>}
 </div>
}
