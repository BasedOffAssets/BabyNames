import React,{useState,useEffect,useRef} from "react";
import {live,csrf} from "./account";
import {src,resolveLook} from "./model";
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
export function Sound({track}){
 const context=useRef<AudioContext|null>(null),[playing,play]=useState(false);
 useEffect(()=>()=>{context.current?.close();context.current=null},[track]);
 if(!track||track==="Off")return null;
 return <button type="button" onClick={()=>{
   if(context.current){context.current.close();context.current=null;play(false);return}
   const audio=context.current=new AudioContext();play(true);
   const tune=track==="Coast"?[0,4,7,11,9,7,4,2]:track==="Neon"?[0,7,12,10,3,7,14,12]:[0,3,7,10,14,12,7,3];
   for(let i=0;i<32;i++){
     const osc=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime+i*.31;
     osc.frequency.value=220*Math.pow(2,tune[i%8]/12);osc.connect(gain).connect(audio.destination);
     gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.065,at+.035);gain.gain.exponentialRampToValueAtTime(.0001,at+.72);
     osc.start(at);osc.stop(at+.75);
     if(i===31)osc.onended=()=>{if(context.current===audio){audio.close();context.current=null;play(false)}}
   }
 }}>{playing?"Stop":"▶ Play"} · {track}</button>
}
export function banner(p){
 return {className:"identity26 "+p.layout+" "+p.effect,style:p.banner?{background:"linear-gradient(125deg,"+p.banner+",#141423 95%)",color:"white",textShadow:"0 1px 5px #000"}:{}};
}
export function Feed({box,looks,current,preview,clothes,back}){
 const {data,error,busy,send,refresh}=useCommunity("feed");
 const [scope,pick]=useState("All"),[limit,more]=useState(10),[post,repost]=useState<any>(null);
 const form=useRef<HTMLFormElement>(null);
 const people=box.people.filter(x=>["friend","group"].includes(x.state));
 const fits=[{name:"Current preview",v:current},...looks];
 const rows=(data.posts||[]).filter(p=>scope==="All"||(scope==="Following"?p.following:p.mine));
 return <section className="feed26">
  <header><button onClick={back}>← Chats</button><h2>Outfit feed</h2><button onClick={refresh}>Refresh</button></header>
  {error&&<p role="alert">{error}</p>}
  <form className="composer26" ref={form} onSubmit={async e=>{
    e.preventDefault();const f=new FormData(form.current!);
    if(await send("publish",{text:f.get("text"),audience:f.get("audience"),...(post?{post:post.id}:{fit:JSON.stringify(clothes(fits[Number(f.get("look"))].v))})})){form.current?.reset();repost(null);pick("All")}
  }}>
    {post?<button type="button" onClick={()=>repost(null)}>Reposting @{post.author} · Cancel</button>:<select name="look" aria-label="Outfit">{fits.map((l,i)=><option key={i} value={i}>{l.name}</option>)}</select>}
    <input name="text" maxLength={240} aria-label="Caption" placeholder="What inspired this look?"/>
    <select name="audience" aria-label="Who can see this post"><option value="only">Only me</option><option value="friends">My friends</option>{people.map(p=><option key={p.thread} value={p.thread}>{p.state==="group"?"Group · ":"Only @"}{p.name}</option>)}</select>
    <button className="hot" disabled={busy}>Publish</button>
  </form>
  {!!data.collections?.length&&<details><summary>Collections you follow · {data.collections.length}</summary>{data.collections.map(c=><div key={c.name}><b>@{c.name} · {c.title}</b><div className="strip26">{c.fits.map((f,i)=><button key={i} onClick={()=>preview(f)}><img loading="lazy" src={src(resolveLook(current,f))} alt="Try this look"/></button>)}</div></div>)}</details>}
  <div className="tools22">{["All","Following","Mine"].map(s=><button key={s} aria-pressed={scope===s} onClick={()=>pick(s)}>{s}</button>)}</div>
  {!rows.length&&<p>{scope==="Following"?"Follow a collection from a friend’s chat details.":"No outfits here yet."}</p>}
  <div className="posts26">{rows.slice(0,limit).map(p=><article key={p.id}>
    <header><b>@{p.author}</b><small>{p.audience} · {new Date(p.at).toLocaleDateString()}</small></header>
    {p.source&&<small>Reposted from @{p.source}</small>}
    <button className="portrait26" onClick={()=>preview(p.fit)}><img loading="lazy" src={src(resolveLook(current,p.fit))} alt="Preview outfit"/><span>Try on ↗</span></button>
    <p>{p.text}</p>
    <div className="tools22">{["🔥","❤️","👏"].map(icon=><button disabled={busy} key={icon} aria-pressed={p.reactions.some(r=>r.mine&&r.icon===icon)} onClick={()=>send("votePost",{post:p.id,text:icon})}>{icon} {p.reactions.filter(r=>r.icon===icon).length}</button>)}
    {p.repostable&&<button onClick={()=>{repost(p);form.current?.scrollIntoView({block:"center"})}}>Repost</button>}
    {p.mine&&<button onClick={()=>confirm("Remove this post and its reposts?")&&send("unpost",{post:p.id})}>Remove</button>}</div>
    <details><summary>Comments · {p.comments.length}</summary>{p.comments.map(c=><p key={c.id}><b>@{c.by}</b> {c.text} {(c.mine||p.mine)&&<button onClick={()=>send("removeComment",{post:p.id,comment:c.id})}>Remove</button>}</p>)}</details>
    <form onSubmit={async e=>{e.preventDefault();const el=e.currentTarget;if(await send("comment",{post:p.id,text:el.elements.namedItem("comment").value}))el.reset()}}>
      <input name="comment" required maxLength={240} placeholder="Add a comment" aria-label="Comment"/><button disabled={busy}>Send</button>
    </form>
  </article>)}</div>
  {rows.length>limit&&<button onClick={()=>more(n=>n+10)}>Show more</button>}
 </section>
}
