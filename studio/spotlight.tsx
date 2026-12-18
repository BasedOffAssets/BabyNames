import {createPortal} from "react-dom";
import {useState,useEffect,useRef} from "react";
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
function Finder({pages,go,close,all,name,title,looks,inspect,apply,target,settings,show}){
 const ref=useRef<HTMLDialogElement>(null);
 const [query,type]=useState(""),[remote,results]=useState<any[]>([]),[offline,fail]=useState(false);
 const q=query.toLowerCase().trim().replace(/^[#@]/,"");
 useEffect(()=>{const d=ref.current!;d.showModal();d.querySelector("input")?.focus();return()=>d.close()},[]);
 useEffect(()=>{
   let mounted=true;results([]);fail(false);
   if(!q||live.controls?.linked||live.controls?.chat)return;
   const timer=setTimeout(()=>social("lookup",{text:q.slice(0,80)}).then(r=>{if(mounted)results(r.hits)}).catch(()=>{if(mounted)fail(true)}),320);
   return()=>{mounted=false;clearTimeout(timer)}
 },[q]);
 const rows:any[]=[];
 function add(kind,text,fn,terms=""){if((text+" "+terms).toLowerCase().includes(q))rows.push({kind,text,fn})}
 for(const p of pages)add("Go to",p==="Friends"?"Connect":p,()=>go(p),p+" "+(p==="Wardrobe"?"fits clothing":p==="Looks"?"saved outfits":""));
 for(const p of ["Account","Security","Privacy","Notifications","Storage","Performance","Accessibility","Data"])
   add("Settings",p,()=>settings(p),({Security:"password passkey login authenticator",Data:"backup restore",Performance:"memory",Accessibility:"motion contrast"})[p]);
 if(live.scanKeys?.length)add("Code index","ID tester",()=>{go("Code index");requestAnimationFrame(()=>document.querySelector(".idRunner")?.scrollIntoView({block:"start"}))},"sessions history discoveries");
 if(!live.controls?.linked&&!live.controls?.chat)for(const panel of ["Feed","My profile","Add a friend"])add("Connect",panel,()=>{target({panel});go("Friends")});
 for(const p of ["Member pass"])add("Open",p,()=>show(p));
 for(const r of remote)rows.push({kind:"Connect",text:r.title+(r.detail?" · "+r.detail:""),fn:()=>{target({id:r.thread,query:r.detail?q:""});go("Friends")}});
 if(q){
   for(const l of looks.filter(l=>l.name.toLowerCase().includes(q)).slice(0,8))add("Preview look",l.name,()=>{go("Wardrobe");apply(resolveLook(live.current,l.v))});
   let labels={};try{labels=JSON.parse(localStorage.getItem("locker19."+storageStyle+".labels")||"{}")}catch{}
   let left=36;
   const exact=/^\d+$/.test(q)?Number(q):-1;
   if(exact>=0)for(const [k,ids] of Object.entries(all) as any){
     if(k.includes("_tone")||!ids.includes(exact))continue;
     const label=labels?.[k+":"+exact]||name(k,exact);
     add(live.itemFinds?.[k]?.includes(exact)||k==="top"&&live.itemFinds?.dress?.includes(exact)?"Discovery":"Item",title(k)+" · "+label+" #"+exact,()=>inspect(k,exact),q);
   }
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
 const choose=r=>{if(r){close();r.fn()}};
 return <dialog className="finder26" aria-label="Spotlight" ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
  <section><header><Search/><input type="search" aria-label="Search everything" placeholder="Search Locker…" maxLength={80} value={query} onChange={e=>type(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")choose(rows[0])}}/><button aria-label="Close search" onClick={close}><X/></button></header>
   {offline&&<p>Connect search unavailable.</p>}
   {!rows.length&&<p>No matches for “{query}”</p>}
   {rows.map((r,i)=><button key={i} onClick={()=>choose(r)}><span><small>{r.kind}</small>{r.text}</span><ArrowUpRight size={16}/></button>)}
  </section>
 </dialog>
}
import {evidence,useQueue,useConfirmedBags,wornBag} from "./evidence";
export function Editorial({looks,day,v,go,inspect,apply,name,setTarget}){
 const {data}=useCommunity("feed",{home:"yes"});
 const reports=useQueue(),bags=useConfirmedBags();
 const latest=Object.entries(live.foundAt||{}).sort((a,b)=>b[1]-a[1]).filter(([t])=>{const [k,n]=t.split(":");return (k!=="bag"||bags.has(+n)||wornBag(+n))&&!reports[(k==="dress"?"top":k)+":"+n]&&live.itemFinds?.[k]?.includes(+n)}).slice(0,6);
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
 {pick&&<button className="dailyPick26" onClick={()=>{go("Wardrobe");apply(resolveLook(v,pick.v))}}>
 <img loading="lazy" src={src(resolveLook(v,pick.v))} alt=""/><span><small>FROM YOUR LOOKS / TODAY</small>{pick.name}</span>↗</button>}
 {featured.length>0&&<section className="edit26"><header><h2>From friends</h2><button onClick={()=>{setTarget({panel:"Feed"});go("Friends")}}>Feed ↗</button></header>
 <div className="strip26">{featured.map(x=><button key={x.name} onClick={()=>{go("Wardrobe");apply(resolveLook(v,x.fit))}}><img loading="lazy" src={src(resolveLook(v,x.fit))} alt="Preview featured outfit"/><span className={x.owner?"owner36":""}>@{x.name}</span></button>)}</div></section>}
 {!!latest.length&&<section className="edit26 finds32"><header><h2>New finds</h2><button onClick={()=>go("Code index")}>Index <ArrowUpRight/></button></header><div className="strip26">{latest.map(item)}</div></section>}
 </div>
}
