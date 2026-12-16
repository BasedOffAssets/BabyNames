import {useState,useEffect,useRef} from "react";
import {Bell,ArrowUpRight,Shirt,X,Check} from "lucide-react";
import {live,csrf,storageStyle} from "./account";
import {src,resolveLook,canon,clean} from "./model";
export function Alerts({go,select}:any){
 const [items,set]=useState<any[]|null>(null),[error,fail]=useState(false);
 const ref=useRef<HTMLDialogElement>(null);
 const key="locker.alerts."+(live.profile||"main");
 const [last,read]=useState(()=>{try{return Number(localStorage.getItem(key)||0)}catch{return 0}});
 useEffect(()=>{
   let alive=true,timer:number;
   async function refresh(){
     if(!document.hidden)try{
       const response=await fetch("/studio/inbox",{method:"POST",body:new URLSearchParams({_csrf:csrf})});
       if(response.status===401||response.status===403){if(alive)set([]);window.dispatchEvent(new Event("locker-expired"));return}
       if(!response.ok)throw Error();
       const data=await response.json();if(alive){set(data.items);fail(false)}
     }catch{if(alive)fail(true)}
     if(alive)timer=window.setTimeout(refresh,30000);
   }
   refresh();return ()=>{alive=false;clearTimeout(timer)};
 },[]);
 const count=items?.filter(x=>x.at>last).length||0;
 return <><button className="bell10" aria-label={"Notifications, "+count+" new"} onClick={()=>ref.current?.showModal()}><Bell size={20}/>{count>0&&<b>{count>9?"9+":count}</b>}</button>
 <dialog className="social10" ref={ref} onClick={e=>{if(e.target===ref.current)ref.current?.close()}}>
 <section className="sheet"><div className="line"><h2>Notifications</h2><button aria-label="Close notifications" onClick={()=>ref.current?.close()}><X/></button></div>
 {count>0&&<button onClick={()=>{const at=items?.[0]?.at||Date.now();read(at);try{localStorage.setItem(key,String(at))}catch{}}}>Mark all seen</button>}
 {error?<p>Couldn't refresh. Retrying shortly.</p>:!items?<div className="skeleton10"/>:!items.length?<p>You’re all caught up.</p>:null}
 {items?.map((x,i)=><button key={i} disabled={x.kind==="Studio"} className="event10" data-new={x.at>last} onClick={()=>{
 ref.current?.close();
 if(x.kind==="Security")location.assign("/security");
 else if(x.kind!=="Studio"){select({id:x.thread||"",at:Date.now()});go("Friends")}
 }}><small>{x.kind} · {new Date(x.at).toLocaleString()}</small><span>{x.text}</span>{x.kind!=="Studio"&&<ArrowUpRight size={18}/>}</button>)}
 </section></dialog></>
}
const clothes=(v:any)=>Object.fromEntries(Object.entries(v).filter(([k,n])=>/^(?:(?:top|bottom|outfit|outerwear|sock|hat|glasses|footwear|bag|watch|belt|necklace|bracelet|ring|accessory)(?:_tone(?:[1-9]|10))?|clothing_type|is_tucked)$/.test(k)&&Number.isInteger(n)));
export function LookSheet({mode,box,looks,current,thread,act,close,preview}:any){
 const dialog=useRef<HTMLDialogElement>(null);
 const profile=box.profile||{};
 const [bio,write]=useState(profile.bio||""),[accent,paint]=useState(profile.accent||"#ffeb24");
 const [visible,toggle]=useState(!!profile.visible),[fits,set]=useState<any[]>(profile.fits||[]);
 const [selected,pick]=useState(0),[pending,wait]=useState(false);
 const choices=[{name:"Current preview",v:current},...looks].map(x=>({...x,v:clothes(x.v)})).filter(x=>Object.keys(x.v).length);
 const raw=mode.fit||choices[selected]?.v;
 let fit;
 try{if(raw)fit=clean(raw)}catch{}
 const index=fits.findIndex(x=>canon(x)===canon(fit||{}));
 useEffect(()=>{const d=dialog.current!;d.showModal();return ()=>d.close()},[]);
 const submit=async(op:string,fields:any)=>{wait(true);const ok=await act(op,fields);wait(false);if(ok)close()};
 return <dialog ref={dialog} className="social10" onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}}><section className="sheet">
 <div className="line"><h2>{mode.edit?"My profile":mode.fit?"Try this look":"Send outfit"}</h2><button onClick={close} aria-label="Close"><X/></button></div>
 {mode.edit&&<><div className="profile10" style={{borderColor:accent}}><b>@{box.name}</b>
 <label>Bio<input maxLength={100} placeholder="Your style in a sentence" value={bio} onChange={e=>write(e.target.value)}/></label>
 <label>Accent <input type="color" value={accent} onChange={e=>paint(e.target.value)}/></label>
 <label><input type="checkbox" checked={visible} onChange={e=>toggle(e.target.checked)}/> Show bio and collection to accepted friends</label></div>
 <h3>Featured looks · {fits.length}/3</h3><div className="row">{fits.map((x,i)=><button key={i} onClick={()=>set(fits.filter(y=>y!==x))}>Remove {i+1} <X size={14}/></button>)}</div></>}
 {!mode.fit&&!!choices.length&&<select aria-label="Choose an outfit" value={selected} onChange={e=>pick(+e.target.value)}>{choices.map((x,i)=><option key={i} value={i}>{x.name}</option>)}</select>}
 {fit?<div className="try10"><img alt="Outfit on your avatar" referrerPolicy="no-referrer" src={src(resolveLook(current,clean(fit)))}/></div>:<p>No clothing available.</p>}
 <p>{mode.fit?"Preview on your avatar. Review changes before saving.":"Only clothing and accessory IDs and colours are shared. Your face and account details stay private."}</p>
 {mode.edit?<><button disabled={!fit||index>=0||fits.length>=3} onClick={()=>set([...fits,fit])}>Feature this look</button>
 <button disabled={pending} className="hot" onClick={()=>submit("profile",{bio,accent,visible:visible?"yes":"no",fits:JSON.stringify(fits)})}>Save profile</button></>:mode.fit?
 <button className="hot" disabled={!fit} onClick={()=>preview(fit)}>Preview in Wardrobe</button>:
 <button className="hot" disabled={!fit||pending} onClick={()=>submit("send",{thread,fit:JSON.stringify(fit)})}><Shirt/> Send to @{mode.name}</button>}
 </section></dialog>
}
