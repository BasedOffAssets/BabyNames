import {LookSheet} from "./social";
import {useEffect,useRef,useState} from "react";
import {Shirt,ArrowLeft,ArrowUpRight,Check,MessageCircle,Send,Shield,UserPlus,Users,Flag,Reply,X,MoreHorizontal} from "lucide-react";
import {csrf,live} from "./account";
type Person={thread:string,name:string,state:"friend"|"incoming"|"sent",at:number,unread:number,preview?:string};
type Box={friend?:any,profile?:any,name:string,open:boolean,people:Person[],blocked:string[]};
type Msg={fit?:any,mine:boolean,text:string,at:number,reply?:string,id:string};
const clock=(t:number)=>new Date(t).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"});
async function api(action:string,fields:Record<string,string>={}){
 const response=await fetch("/studio/friends",{method:"POST",cache:"no-store",redirect:"error",
   body:new URLSearchParams({_csrf:csrf,action,...fields})});
 const data=await response.json().catch(()=>null);
 if(!response.ok||!data){
   if(response.status===401)window.dispatchEvent(new Event("locker-expired"));
   throw Object.assign(Error(data?.error||"Session changed. Reload Locker."),{status:response.status});
 }
 return data;
}
function Badge({name,thread}:{name:string,thread:string}){
 const version=Math.floor(Date.now()/120000);
 const [failed,fail]=useState(-1);
 return <span aria-hidden className={"friendBadge hue"+(name.charCodeAt(0)%4)}>{name.slice(0,2).toUpperCase()}{failed!==version&&<img alt="" loading="lazy" referrerPolicy="no-referrer" src={"/studio/friend-portrait/"+thread+"?v="+version} onError={()=>fail(version)}/>}</span>
}
export default function Friends(props:any){
 if(live.controls?.linked||live.controls?.chat)return <section className="panel"><h2>Friends</h2><p>{live.controls.linked?"Switch to your registered profile to open Friends.":"Messaging is paused for this account."}</p></section>;
 return <Inbox {...props}/>;
}
function Inbox({looks,current,preview,target}:any){
 const [sheet,present]=useState<any>(null);
 useEffect(()=>{if(target)open(target.id)},[target]);
 const [box,setBox]=useState<Box|null>(null),[thread,select]=useState(""),[messages,setMessages]=useState<Msg[]>([]);
 const [name,edit]=useState(""),[draft,write]=useState(""),[busy,saving]=useState(false),[note,say]=useState(""),[error,fail]=useState("");
 const [menu,options]=useState(false),[pending,ask]=useState<{op:string,thread:string,message?:string}|null>(null);
 const [quote,replyTo]=useState<Msg|null>(null);
 const [search,find]=useState("");
 const drafts=useRef(new Map<string,string>());
 const pane=useRef<HTMLElement>(null);
 const seq=useRef(0),feed=useRef<HTMLDivElement>(null),follow=useRef(true);
 const people=box?.people||[],friends=people.filter(x=>x.state==="friend"),active=friends.find(x=>x.thread===thread);
 useEffect(()=>{
   const vv=window.visualViewport;
   const resize=()=>{if(vv&&vv.scale===1)pane.current?.style.setProperty("--viewport24",vv.height+"px")};
   resize();vv?.addEventListener("resize",resize);
   return ()=>vv?.removeEventListener("resize",resize);
 },[]);
 function open(id:string){
   if(thread&&thread!==id)drafts.current.set(thread,draft);
   if(id===thread&&id){options(false);return}
   present(null);replyTo(null);seq.current++;select(id);setMessages([]);write(drafts.current.get(id)||"");options(false);ask(null);say("");fail("");follow.current=true;
 }
 function problem(e:any){
   if(e.status===401||e.status===403){setBox(null);open("")}
   fail(e.message||"Cannot connect. Try again.");
 }
 async function refresh(id:string){
   const token=++seq.current;
   try{
     const next=await api("list",id?{thread:id}:{});
     if(token!==seq.current)return;
     if(id&&!next.people.some(p=>p.thread===id&&p.state==="friend")){
       open("");setBox(next);return;
     }
     if(!box)fail("");
     if(id)setMessages(prev=>prev.length===next.messages?.length&&prev.at(-1)?.id===next.messages?.at(-1)?.id?prev:next.messages||[]);
     setBox(next);
   }catch(e){if(token===seq.current)problem(e)}
 }
 useEffect(()=>{
   if(busy)return;
   let timer:number,alive=true;
   async function tick(){
     if(!document.hidden)await refresh(thread);
     if(alive){clearTimeout(timer);timer=window.setTimeout(tick,thread?4500:11000)}
   }
   const wake=()=>{if(!document.hidden){clearTimeout(timer);tick()}};
   document.addEventListener("visibilitychange",wake);
   tick();
   return ()=>{document.removeEventListener("visibilitychange",wake);alive=false;seq.current++;clearTimeout(timer)}
 },[thread,busy]);
 useEffect(()=>{
   if(feed.current&&follow.current)feed.current.scrollTop=feed.current.scrollHeight;
 },[messages.at(-1)?.id]);
 async function act(op:string,fields:Record<string,string>={}){
   if(busy)return;
   seq.current++;saving(true);fail("");say("");ask(null);
   try{
     const result=await api(op,fields);
     if(op==="send"&&!fields.fit){drafts.current.delete(thread);write("");follow.current=true}
     if(op==="request"){edit("");say(result.sent?"Request sent to @"+fields.name.trim().replace(/^@/,"")+".":"No new request. Check the name, pending requests and whether your friend allows requests.")}
     if(op==="profile")say("Profile saved.");
     if(op==="accept"){find("");open(fields.thread)}
     if(op==="remove"||op==="block"){if(thread===fields.thread)open("");drafts.current.delete(fields.thread);say(op==="block"?"Blocked.":"Removed.")}
     if(op==="report")say("Message reported to the administrator.");
     if(op==="unblock")say("Unblocked. A new request is required to chat.");
   return true;
   }catch(e){problem(e);present(null);return false}
   finally{saving(false)}
 }
 useEffect(()=>{if(!draft){const el=pane.current?.querySelector("textarea");if(el)el.style.height=""}},[draft]);
 const send=(e:any)=>{e.preventDefault();if(draft.trim()&&active)act("send",{thread,text:draft,...(quote?{reply:quote.id}:{})})};
 const confirm=pending&&<div className="friendConfirm" role="alert">
   <p>{pending.op==="report"?"Share this message and both usernames with the administrator for review?":pending.op==="block"?"Block this member and clear the chat for both of you?":"Remove this friend and clear the chat for both of you?"}</p>
   <button onClick={()=>ask(null)}>Cancel</button>{" "}<button className="hot" onClick={()=>act(pending.op,{thread:pending.thread,...(pending.message?{message:pending.message}:{})})}>Confirm</button>
 </div>;
 return <section ref={pane} className={"friends24"+(active?" chatting":"")} aria-label="Friends">
   <div className="friendTitle"><div><small>LOCKER MESSAGES</small><h1>Friends<em>.</em></h1></div>
    {box&&<button onClick={()=>present({edit:true})}>My profile</button>}

    {box&&<b><Users size={16}/>{friends.length}</b>}</div>
   {sheet&&box&&<LookSheet {...{box,looks,current,thread,act,preview}} mode={sheet} close={()=>present(null)}/>}
   {error&&<p role="alert">{error} <button onClick={()=>fail("")}>Dismiss</button></p>}
   {note&&<p role="status">{note}</p>}
   {!box&&!error&&<div className="skeleton10" role="status">Opening inbox…</div>}
   {box&&<div className="inbox24">
    <aside>
     <form className="add24" onSubmit={e=>{e.preventDefault();act("request",{name})}}>
      <label htmlFor="friendName"><UserPlus size={17}/> Add a friend</label>
      <div><input id="friendName" placeholder="@exact_username" value={name} autoCapitalize="none" spellCheck={false} maxLength={129} onChange={e=>edit(e.target.value)}/>
      <button className="hot" aria-label="Send friend request" disabled={busy||!/^@?[a-zA-Z0-9_]{1,128}$/.test(name.trim())}><ArrowUpRight/></button></div>
      <label><input type="checkbox" checked={box.open} disabled={busy} onChange={()=>act("privacy",{open:box.open?"no":"yes"})}/> Allow requests to @{box.name}</label>
      <small>{box.open?"Switching off clears incoming requests. Friends see your Bitmoji.":"Requests are off. Only accepted friends see your Bitmoji here."}</small>
     </form>
     {(!active||pending&&pending.thread!==thread)&&confirm}
     {friends.length>1&&<input className="chatSearch26" type="search" aria-label="Search friends" placeholder="Search friends" value={search} onChange={e=>find(e.target.value)}/>}
     {search&&!friends.some(p=>p.name.toLowerCase().includes(search.toLowerCase().replace(/^@/,"")))&&<p>No matching friends.</p>}
     {(["incoming","friend","sent"] as const).map(state=>{
       const rows=people.filter(p=>p.state===state&&(state!=="friend"||p.name.toLowerCase().includes(search.toLowerCase().replace(/^@/,""))));
       if(!rows.length)return null;
       return <section key={state}><h3>{{incoming:"Requests",friend:"Chats",sent:"Sent"}[state]} · {rows.length}</h3>
        {rows.map(p=>state==="friend"?<button key={p.thread} className="person24" aria-pressed={thread===p.thread} disabled={busy} onClick={()=>open(p.thread)}>
          <Badge name={p.name} thread={p.thread}/><span className="friendMeta26"><strong>@{p.name}</strong><small>{p.preview||"Start a conversation"}</small></span>{p.unread>0&&p.thread!==thread?<b>{p.unread}</b>:<small>{clock(p.at)}</small>}
        </button>:<div key={p.thread} className="req24"><strong>@{p.name}</strong>
          {state==="incoming"&&<button disabled={busy} onClick={()=>act("accept",{thread:p.thread})}><Check size={15}/>Accept</button>}
          <button disabled={busy} onClick={()=>act("remove",{thread:p.thread})}>{state==="sent"?"Cancel":"Decline"}</button>
          {state==="incoming"&&<button disabled={busy} onClick={()=>ask({op:"block",thread:p.thread})}>Block</button>}</div>)}
       </section>
     })}
     {!!box.blocked.length&&<details><summary>Blocked · {box.blocked.length}</summary>{box.blocked.map(n=><div className="req24" key={n}>@{n}<button disabled={busy} onClick={()=>act("unblock",{name:n})}>Unblock</button></div>)}</details>}
     <a href="/contact">Report a safety concern ↗</a>
    </aside>
    {active?<article className="conversation24">
      <div className="who24"><button disabled={busy} aria-label="Back to friends" onClick={()=>open("")}><ArrowLeft/></button>
       <Badge name={active.name} thread={active.thread}/><span className="friendMeta26"><strong>@{active.name}</strong>{box.friend?<button className="view10" onClick={()=>feed.current?.querySelector(".profile10")?.scrollIntoView({block:"center"})}>View profile ↗</button>:<small>Private chat</small>}</span><button disabled={busy} aria-expanded={menu} aria-label="Chat options" onClick={()=>options(!menu)}>{menu?<X/>:<MoreHorizontal/>}</button></div>
      {menu&&!pending&&<div className="req24"><button onClick={()=>ask({op:"remove",thread})}>Remove friend</button><button onClick={()=>ask({op:"block",thread})}>Block</button><a href="/contact">Get help ↗</a></div>}
      {pending?.thread===thread&&confirm}
      <div ref={feed} className="feed24" role="log" aria-label="Messages" onScroll={e=>{const el=e.currentTarget;follow.current=el.scrollHeight-el.scrollTop-el.clientHeight<90}}>
       <small><Shield size={15}/> Only share what you're comfortable sending. Keep passwords and account links private.</small>
       <div className="hello26"><Badge name={active.name} thread={active.thread}/><h2>@{active.name}</h2><p>{messages.length?"Beginning of this chat":"You're friends. Say hello!"}</p></div>
       {box.friend&&<section className="profile10" style={{borderColor:box.friend.accent}}>
        <b>@{active.name}</b><p>{box.friend.bio}</p>
        {box.friend.fits.map((fit:any,i:number)=><button key={i} onClick={()=>present({fit})}>Try featured look {i+1}</button>)}
       </section>}
       {messages.map((m,i)=><div className={m.mine?"mine24":"theirs24"} key={m.id}>
         {(!i||new Date(m.at).toDateString()!==new Date(messages[i-1].at).toDateString())&&<time>{new Date(m.at).toLocaleDateString("en-GB",{day:"numeric",month:"short"})}</time>}
         <div>{m.reply&&<blockquote dir="auto">{messages.find(x=>x.id===m.reply)?.text||"Original message unavailable"}</blockquote>}
         <p dir="auto">{m.text}</p>{m.fit&&<button className="hot" onClick={()=>present({fit:m.fit})}>Try outfit ↗</button>}<small>{clock(m.at)}
         <button aria-label="Reply to message" onClick={()=>{replyTo(m);pane.current?.querySelector("textarea")?.focus()}}><Reply size={15}/></button>{!m.mine&&<button aria-label="Report message" title="Report message" onClick={()=>ask({op:"report",thread,message:m.id})}><Flag size={14}/></button>}</small></div>
       </div>)}
      </div>
      {quote&&<div className="reply26"><div><strong>Replying to {quote.mine?"yourself":"@"+active.name}</strong><span>{quote.text}</span></div><button aria-label="Cancel reply" onClick={()=>replyTo(null)}><X size={16}/></button></div>}
      <form className="compose24" onSubmit={send}><button type="button" aria-label="Send outfit" disabled={busy} onClick={()=>present({name:active.name})}><Shirt size={19}/></button><textarea aria-label="Message" placeholder="Write a message…" rows={1} maxLength={500} readOnly={busy} value={draft}
       onChange={e=>{write(e.target.value);e.target.style.height="auto";e.target.style.height=Math.min(112,e.target.scrollHeight+2)+"px"}} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing)send(e)}}/>
       <button className="hot" aria-label="Send message" onPointerDown={e=>e.preventDefault()} disabled={!draft.trim()||busy}><Send size={18}/></button></form>
     </article>:<div className="empty24"><div><MessageCircle/><MessageCircle/></div>
       <h2>{friends.length?"Your chats":"Your inbox"}</h2><p>{friends.length?"Select a friend to open your conversation.":"Ask a friend to allow requests, then enter their Locker username. Chat starts when they accept."}</p>
       <small>Text & outfits · Last 100 messages · 30 days</small></div>}
   </div>}
 </section>
}
