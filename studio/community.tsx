import {CatalogueEnd} from "./catalogue-end";
import {ProfileName} from "./portrait";
import React,{useState,useEffect,useRef} from "react";
import {live,csrf} from "./account";
import {src,resolveLook,change} from "./model";
export async function social(action:string,fields={}){
 const r=await fetch("/studio/friends",{method:"POST",redirect:"error",signal:typeof AbortSignal.timeout==="function"?AbortSignal.timeout(15000):undefined,body:new URLSearchParams({_csrf:csrf,action,...fields})});
 const value=await r.json();
 if(!r.ok)throw Error(value.error||"Unable to connect");
 return value;
}
export function useCommunity(action:string,fields={}){
 const [data,set]=useState<any>({}),[error,warn]=useState(""),[busy,wait]=useState(false);
 const seq=useRef(0);
 async function refresh(){
   const turn=++seq.current;
   try{const value=await social(action,fields);if(seq.current===turn){set(value);warn("")}}
   catch(e){if(seq.current===turn)warn("Unable to refresh. Check your connection.")}
 }
 useEffect(()=>{if(!live.controls?.linked&&!live.controls?.chat)refresh();return()=>{seq.current++}},[]);
 async function send(op:string,args={}){
   if(busy)return false;
   wait(true);
   try{await social(op,args);await refresh();return true}
   catch(e){warn(e.message);return false}
   finally{wait(false)}
 }
 return {data,error,send,busy,refresh}
}
import {ArrowLeft, RefreshCw, Repeat2, MessageCircle, ArrowUpRight, RotateCw, Send, LockKeyhole, Users, Trash2, ImagePlus} from "lucide-react";
import {Frame} from "./portrait";
import {useAppearance} from "./account";

function OutfitPost({p,current,people,Badge,send,busy,share,preview}){
 const [angle,turn]=useState(0);
 const style=useAppearance();
 const friend=people.find(x=>x.state==="friend"&&x.name===p.author);
 const [remix,setRemix]=useState<any>(null);
 const fit=resolveLook(remix?.snapshot||current,remix?.pieces||p.fit);
 function trial(mode:string){
   const snapshot={...current};
   const shoes=(k:string)=>k==="footwear"||k.startsWith("footwear_tone");
   const pieces=Object.fromEntries(Object.entries(p.fit).filter(([k])=>
     mode==="all"?true:mode==="shoes"?!shoes(k):k===mode||k.startsWith(mode+"_tone")));
   if(!remix)history.pushState({lockerRemix:p.id},"",location.href);
   setRemix({snapshot,pieces:mode==="all"||mode==="shoes"?pieces:{...change(snapshot,mode,p.fit[mode]),...pieces,...(snapshot.outfit>=0&&["outerwear","sock","top","bottom","footwear"].includes(mode)?{outfit:-1}:{})}});
 }
 useEffect(()=>{
   if(!remix)return;
   const cancel=()=>setRemix(null);
   window.addEventListener("popstate",cancel);
   return ()=>window.removeEventListener("popstate",cancel);
 },[remix]);
 function cancelRemix(){
   if(history.state?.lockerRemix===p.id)history.back();
   setRemix(null);
 }
 const [large,expand]=useState(false);
 const viewer=useRef<HTMLDialogElement>(null);
 const stamp=new Date(p.at);
 const like=()=>{if(!busy&&!p.reactions.some(r=>r.mine&&r.icon==="❤️"))send("votePost",{post:p.id,text:"❤️"})};
 const comment=useRef<HTMLInputElement>(null);
 return <article className="story36">
   <div className="by36">
    <Frame frame={p.mine?style.frame:(friend?.appearance?.frame||"Bare")} compact>
     {p.mine?<span className="mini18"><img alt="" src={src(live.current)}/></span>:friend?<Badge {...friend}/>:<span className="initial36">{p.author.slice(0,1).toUpperCase()}</span>}
    </Frame>
    <div><ProfileName as="strong" owner={p.owner}>@{p.author}</ProfileName>
     <small><time dateTime={stamp.toISOString()}>{stamp.toLocaleString(undefined,{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</time> · {p.audience}</small>
    </div>
    {p.mine&&<button aria-label="Remove post" disabled={busy} onClick={()=>confirm("Remove this post and its reposts?")&&send("unpost",{post:p.id})}><Trash2/></button>}
   </div>
   {p.source&&<small><Repeat2/> {p.remixed?"Remixed":"Reposted"} from @{p.source}</small>}
   <dialog ref={viewer} onClose={()=>expand(false)} aria-label="Full outfit" className="large32"><div>
    <button onClick={()=>viewer.current?.close()}>Close</button>
    {large&&<img src={src(fit,angle)} alt={"Look by @"+p.author} referrerPolicy="no-referrer"/>}
    <button onClick={()=>turn(a=>(a+1)%8)}>Rotate</button>
   </div></dialog>
   <div className="photo36">
     <button className="expand32" aria-label="View full outfit" onClick={()=>{viewer.current?.showModal();expand(true)}}>⛶</button>
     <img onDoubleClick={like} loading="lazy" referrerPolicy="no-referrer" src={src(fit,angle)} alt={"Outfit by @"+p.author+" on your avatar"}/>
     <small>On your avatar</small>
     <button onClick={()=>turn(a=>(a+1)%8)} aria-label="Rotate outfit"><RotateCw/></button>
     <button className="hot" onClick={()=>preview(remix?.pieces||p.fit)}>{remix?"Use draft":"Try on"} <ArrowUpRight/></button>
   </div>
   {live.experiments&&<details onToggle={e=>{if(!e.currentTarget.open&&remix)cancelRemix()}}>
     <summary>Private remix · @{p.author}</summary>
     {p.fit.hat>0&&<button onClick={()=>trial("hat")}>Take the hat</button>}
     {[["top","shirt"],["bottom","bottoms"],["footwear","shoes"],["glasses","glasses"],["bag","bag"],["outerwear","jacket"],["sock","socks"],["ring","ring"]].map(([key,label])=>p.fit[key]>0&&<button key={key} onClick={()=>trial(key)}>Take the {label}</button>)}
     <button onClick={()=>trial("all")}>Try the whole outfit</button>
     {!(p.fit.outfit>=0)&&<button onClick={()=>trial("shoes")}>Keep my shoes</button>}
     {remix&&p.repostable&&!p.source&&<button onClick={()=>share(fit)}>Compose with credit</button>}
     {remix&&<button onClick={cancelRemix}>Back to feed</button>}
   </details>}
   <div className="react36">{["🔥","❤️","👏"].map(icon=>{
     const votes=p.reactions.filter(r=>r.icon===icon);
     return <button key={icon} disabled={busy} aria-pressed={votes.some(r=>r.mine)} onClick={()=>send("votePost",{post:p.id,text:icon})}>{icon} {votes.length||""}</button>
   })}
   <button aria-label="Comment on post" onClick={()=>comment.current?.focus()}><MessageCircle/> {p.comments.length||""}</button>
   {p.repostable&&<button onClick={()=>share()} aria-label="Repost"><Repeat2/></button>}</div>
   {p.text&&<p><ProfileName as="b" owner={p.owner}>@{p.author}</ProfileName> {p.text}</p>}
   {!!p.comments.length&&<details><summary>View comments ({p.comments.length})</summary>
     {p.comments.map(c=><p key={c.id}><ProfileName as="b" owner={c.owner}>@{c.by}</ProfileName> {c.text} {(c.mine||p.mine)&&<button aria-label="Remove comment" disabled={busy} onClick={()=>send("removeComment",{post:p.id,comment:c.id})}><Trash2/></button>}</p>)}
   </details>}
   <form onSubmit={async e=>{e.preventDefault();const el=e.currentTarget;if(await send("comment",{post:p.id,text:new FormData(el).get("comment")}))el.reset()}}>
     <input ref={comment} name="comment" required maxLength={240} placeholder="Add a comment…" aria-label="Comment"/><button aria-label="Send comment" disabled={busy}><Send/></button>
   </form>
 </article>
}

export function Feed({box,looks,current,preview,clothes,back,Badge}){
 const {data,error,busy,send,refresh}=useCommunity("feed");
 const [scope,pick]=useState("All"),[limit,more]=useState(10),[post,repost]=useState<any>(null);
 const [index,choose]=useState(0),[caption,type]=useState(""),[audience,setAudience]=useState("only");
 const form=useRef<HTMLFormElement>(null);
 const people=box.people.filter(x=>["friend","group"].includes(x.state));
 const fits=[{name:"Current preview",v:current},...looks];
 const fit=post?.fit||clothes((fits[index]||fits[0]).v);
 const rows=(data.posts||[]).filter(p=>scope==="All"||(scope==="Following"?p.following:p.mine));
 return <section className="social36">
  <div className="bar36"><button onClick={back}><ArrowLeft/> Chats</button><h2>Outfit feed</h2><button aria-label="Refresh feed" onClick={refresh}><RefreshCw/></button></div>
  {error&&<p role="alert">{error}</p>}
  <div className="stream36">
   <aside>
    <form className="compose36" ref={form} onSubmit={async e=>{
      e.preventDefault();
      if(await send("publish",{text:caption,audience,...(post?{post:post.id,...(post.remix?{remix:JSON.stringify(fit)}:{})}:{fit:JSON.stringify(fit)})})){
        type("");choose(0);repost(null);setAudience("only");pick("All");
      }
    }}>
      <h3><ImagePlus/> {post?.remix?"Remix":post?"Repost":"Create a post"}</h3>
      <div><img alt="" src={src(resolveLook(current,fit))}/>
        <textarea value={caption} onChange={e=>type(e.target.value)} maxLength={240} aria-label="Caption" placeholder="What inspired this look?"/>
        <small>{caption.length}/240</small>
      </div>
      {post?<button type="button" onClick={()=>repost(null)}>From @{post.author} · Cancel</button>:<select value={index} onChange={e=>choose(Number(e.target.value))} aria-label="Outfit">{fits.map((l,i)=><option key={i} value={i}>{l.name}</option>)}</select>}
      <label>{audience==="only"?<LockKeyhole/>:<Users/>}<select value={audience} onChange={e=>setAudience(e.target.value)} aria-label="Who can see this post"><option value="only">Only me</option><option value="friends">My friends</option>{people.map(p=><option key={p.thread} value={p.thread}>{p.state==="group"?"Group · ":"Only @"}{p.name}</option>)}</select></label>
      <button className="hot" disabled={busy}>Publish · {audience==="only"?"Only me":audience==="friends"?"My friends":people.find(p=>p.thread===audience)?.name||"Check audience"} <Send/></button>
    </form>
    {!!data.collections?.length&&<details><summary>Collections you follow · {data.collections.length}</summary>{data.collections.map(c=><div key={c.name}><b>@{c.name} · {c.title}</b><div className="strip26">{c.fits.map((f,i)=><button key={i} onClick={()=>preview(f)}><img loading="lazy" src={src(resolveLook(current,f))} alt="Try this look"/></button>)}</div></div>)}</details>}
   </aside>
   <div>
    <div className="tabs36">{["All","Following","Mine"].map(s=><button key={s} aria-pressed={scope===s} onClick={()=>pick(s)}>{s}</button>)}</div>
    {!data.posts&&!error?<p role="status">Loading posts…</p>:!rows.length&&!error&&<p className="empty">{scope==="Following"?"Follow a collection from a friend’s chat details.":scope==="Mine"?"You haven’t posted an outfit yet.":"No outfits here yet."}</p>}
    {rows.slice(0,limit).map(p=><OutfitPost key={p.id} {...{p,current,people,Badge,send,busy,preview}} share={draft=>{repost(draft?{...p,remix:true,fit:clothes(draft)}:p);setAudience("only");form.current?.scrollIntoView({block:"center"})}}/>)}
    {rows.length>limit&&<CatalogueEnd key={limit} exact="" loading={false} failed={false} advance={()=>more(n=>n+10)}/>}
   </div>
  </div>
 </section>
}
