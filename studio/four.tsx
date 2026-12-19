import {useState,useEffect,useRef} from "react";
import {Shirt,Layers,Users,UserRound,Check,Copy,ArrowLeftRight,SlidersHorizontal,Shuffle,ChevronRight} from "lucide-react";
import {live,storageStyle,csrf,request} from "./account";
import {src,canon,change,title,clean,hex,resolveLook} from "./model";
import {isDress} from "./palette";
const pref="locker.four."+storageStyle;
export const four=(()=>{try{return localStorage.getItem(pref)==="yes"}catch{return false}})();
export function switchShell(){
 try{localStorage.setItem(pref,four?"no":"yes");location.reload()}catch{alert("Enable device storage to change the interface.")}
}
if(four&&!live.testerWorkspace){document.documentElement.classList.add("four");document.title="Locker 4.0"}
export function page4(hash:string){
 if(!hash&&new URLSearchParams(location.search).has("connect"))return 4;
 return ({home:0,edit:0,wardrobe:0,portrait:1,studio:1,pieces:2,vault:2,looks:3,editions:3,shelf:3,circle:4,friends:4,account:6,settings:6})[hash]??0
}
export const links4=["edit","portrait","pieces","shelf","circle","edit","account"];
const key=pref+".takes";
const part=(k:string)=>k.replace(/_tone\d+$/,"");
const clothing=["hat","glasses","top","outerwear","bottom","footwear","sock","bag","outfit"];
function slots(a,b){
 return [...new Set(Object.keys({...a,...b}).filter(k=>a[k]!==b[k]&&k!=="clothing_type").map(part))] as string[]
}
function linked(a,b){
 return a.outfit>=0||b.outfit>=0||isDress(a.top)||isDress(b.top)||a.clothing_type!==b.clothing_type
}
function group(a,b,k){
 return linked(a,b)&&["top","bottom","outerwear","footwear","sock","outfit","is_tucked","clothing_type"].includes(k)?"outfit":k
}
export function mix(a,b,keys){
 const result={...a}
 for(const k of Object.keys({...a,...b})){
   if(!keys.includes(group(a,b,part(k))))continue
   if(b[k]===undefined)delete result[k];else result[k]=b[k]
 }
 return result
}
function groups(a,b){return [...new Set(slots(a,b).map(k=>group(a,b,k)))]}
const serial=()=>crypto.randomUUID();
export function loadTakes(s){
 const start=s.history?.[0]?.name==="Last device draft"?s.history[0].v:live.current
 try{
   const saved=JSON.parse(localStorage.getItem(key)||"null")
   if(saved?.schema===1&&saved.rows?.[saved.index]&&saved.rows.every(t=>t.id&&t.v&&t.base&&Array.isArray(t.locks))){
     if(!saved.rows.every(t=>typeof t.name==="string"&&typeof t.v==="object"&&typeof t.base==="object"&&Object.values(t.v).every(Number.isSafeInteger)))throw Error()
     return saved
   }
 }catch{}
 return {schema:1,index:0,light:"Auto",single:false,rows:[start,live.current].map((v,i)=>({id:serial(),name:"Take 0"+(i+2),base:live.current,v,locks:s.locks}))}
}
export function useTakes(book,setBook,s,next,reset,toast){
 const row=book.rows[book.index]
 const rows=book.rows.map((t,i)=>i===book.index?{...t,v:s.v,locks:s.locks}:t)
 useEffect(()=>{
   if(!four)return
   try{localStorage.setItem(key,JSON.stringify({...book,rows}))}catch{toast("Device storage full. Download a backup before leaving.")}
 },[book,s.v,s.locks])
 function pick(index,items=rows){
   reset();setBook({...book,index,rows:items});next({v:items[index].v,locks:items[index].locks})
 }
 function create(v,base=row.base,locks=s.locks){
   const index=rows.length
   let n=index+2
   while(rows.some(t=>t.name==="Take "+String(n).padStart(2,"0")))n++
   pick(index,[...rows,{id:serial(),name:"Take "+String(n).padStart(2,"0"),v,base,locks}])
 }
 function patch(fields){setBook({...book,rows:rows.map((t,i)=>i===book.index?{...t,...fields}:t)})}
 function applied(){
   const updated=rows.map((t,i)=>i===book.index?{...t,base:s.v}:t)
   localStorage.setItem(key,JSON.stringify({...book,rows:updated}))
 }
 return {book,rows,row,pick,create,patch,applied,update:fields=>setBook({...book,rows,...fields})}
}
export function Dock({pg,go,children}){
 return <header className="dock4">
   <button className="identity4" aria-label="Open profile" onClick={()=>go("Settings")}><span><img alt="" src={src(live.current)}/></span><b>{live.profileName}</b></button>
   <nav aria-label="Locker 4.0">{[[0,"Edit","Wardrobe",Shirt],[3,"Shelf","Looks",Layers],[4,"Circle","Friends",Users],[6,"Account","Settings",UserRound]].map(([n,label,target,Icon]:any)=>
     <button key={n} aria-current={(pg===1?0:pg===2?3:pg)===n?"page":undefined} onClick={()=>go(target)}><Icon size={18}/>{label}</button>)}</nav>
   <div className="row">{children}</div>
 </header>
}
export function Takes({takes,compare,peek,show,v,go,face}){
 const {book,rows,pick,create}=takes
 return <div className="rail4">
   <div className="line"><div className="pair4">{["Parts","Portrait"].map((name,i)=><button key={name} aria-pressed={face===!!i} onClick={()=>go(i?"Face studio":"Wardrobe")}>{name}</button>)}</div>
    <button aria-label="Manage takes" onClick={()=>show("Takes")}><SlidersHorizontal size={18}/> Takes</button></div>
   <div className="takes4" role="group" aria-label="Outfit takes">
     <button aria-pressed={!!peek} onClick={()=>compare(peek?null:live.current)}>01 · Live</button>
     {rows.map((t,i)=>book.single&&i!==book.index?null:<button key={t.id} aria-pressed={!peek&&i===book.index} onClick={()=>{compare(null);if(i!==book.index)pick(i)}}>{i===book.index&&!peek&&<Check size={15}/>}{t.name||"Untitled"}</button>)}
     <button aria-label="Duplicate take" onClick={()=>create(v)}><Copy size={16}/></button>
   </div>
 </div>
}
export function TakeSheet({takes,s,all,apply,close,toast}){
 const {book,rows,pick,patch,create,update}=takes
 const [from,setFrom]=useState(-1),[keys,choose]=useState<string[]>([]),[ideas,suggest]=useState<any[]>([])
 const source=rows[from]?.v||live.current
 const fit=mix(s.v,source,keys)
 const options=clothing.filter(k=>k!=="outfit"&&!s.locks.includes(k)&&all[k]?.some(n=>n>0&&n!==s.v[k]))
 function shuffle(){
   const pool=[]
   for(let i=0;i<12&&pool.length<2;i++){
     let next=s.v
     for(const k of options){
       const ids=all[k].filter(n=>n>0&&n!==s.v[k])
       const trial=change(next,k,ids[Math.floor(Math.random()*ids.length)],s.locks)
       if(!slots(s.v,trial).some(k=>s.locks.includes(k)))next=trial
     }
     if(canon(s.v)!==canon(next)&&!pool.some(v=>canon(v)===canon(next)))pool.push(next)
   }
   suggest(pool)
   if(!pool.length)toast("No compatible alternatives. Unlock another piece.")
 }
 return <div className="form4">
   <label>Active take<select value={book.index} onChange={e=>{pick(+e.target.value);close()}}>{rows.map((t,i)=><option key={t.id} value={i}>{t.name||"Untitled"}</option>)}</select></label>
   <label>Take name<input maxLength={30} value={takes.row.name} onChange={e=>patch({name:e.target.value})}/></label>
   <div className="pair4"><button onClick={()=>{create(s.v);close()}}>Duplicate</button><button onClick={()=>{create(live.current,live.current,[]);close()}}>From live</button></div>
   <div className="line"><h3>Borrow parts</h3><select aria-label="Borrow from" value={from} onChange={e=>{setFrom(+e.target.value);choose([])}}><option value={-1}>01 · Live</option>{rows.map((r,i)=>i!==book.index&&<option value={i} key={r.id}>{r.name}</option>)}</select></div>
   <div className="duo4"><img alt="Source" src={src(source)}/><img alt="Proposed outfit" src={src(fit)}/></div>
   {groups(s.v,source).map(k=><label key={k}><input type="checkbox" checked={keys.includes(k)} onChange={e=>choose(e.target.checked?[...keys,k]:keys.filter(x=>x!==k))}/>{title(k)} {k==="outfit"?"· linked pieces":""}</label>)}
   {!groups(s.v,source).length&&<p>These outfits match.</p>}
   <p>{slots(s.v,fit).map(k=>title(k)+" "+(s.v[k]??"–")+" → "+(fit[k]??"–")).join(" · ")}</p>
   {slots(s.v,fit).some(k=>s.locks.includes(k))&&<p>Unlock affected parts before borrowing them.</p>}
   <button className="hot" disabled={!keys.length||slots(s.v,fit).some(k=>s.locks.includes(k))} onClick={()=>{if(apply(fit)!==false)close()}}>Keep changes</button>
   <h3>Shuffle unlocked</h3><p>{s.locks.length?"Locked · "+s.locks.map(title).join(", "):"No locked pieces"}</p>
   <button disabled={!options.length} onClick={shuffle}><Shuffle/> {options.length?"Build two alternatives":"Unlock a piece to shuffle"}</button>
   <div className="duo4">{ideas.map(v=><button key={canon(v)} onClick={()=>{if(apply(v)!==false)close()}}><img alt="Alternative" src={src(v)}/>Keep · {slots(s.v,v).map(title).join(", ")}</button>)}</div>
   <label>Stage lighting<select value={book.light} onChange={e=>update({light:e.target.value})}>{["Auto","Fixed","Off"].map(x=><option key={x}>{x}</option>)}</select></label>
   <label><input type="checkbox" checked={book.single} onChange={()=>update({single:!book.single})}/>Single take view</label>
   <button disabled={rows.length<2} onClick={()=>{if(confirm("Discard this take on this device?")){pick(0,rows.filter((_,i)=>i!==book.index));close()}}}>Discard this take</button>
 </div>
}
export function Light({v,k,mode,freeze}){
 const [layers,set]=useState(["#a5a6b3","#a5a6b3"]),[index,flip]=useState(0)
 const n=v[k+"_tone1"]??v.outerwear_tone1??v.top_tone1
 const tint=mode==="Auto"&&n!=null&&Math.max(n>>16,(n>>8)&255,n&255)-Math.min(n>>16,(n>>8)&255,n&255)>30?hex(n):"#a5a6b3"
 useEffect(()=>{if(!freeze&&tint!==layers[index]){set(index?[tint,layers[1]]:[layers[0],tint]);flip(1-index)}},[tint,freeze])
 return <div className="light4">{layers.map((color,i)=><i key={i} style={{background:"radial-gradient(ellipse at 50% 36%, "+color+"70,transparent 69%)",opacity:i===index&&mode!=="Off"?1:0}}/>)}</div>
}
export function Preflight({takes,v,eyes,accept,ready}){
 const [read,report]=useState<any>(null),[attempt,retry]=useState(0),[choice,choose]=useState({})
 const base=takes.row.base
 useEffect(()=>{
   let active=true
   ready("");report(null);choose({})
   fetch("/studio/review",{method:"POST",redirect:"error",body:new URLSearchParams({_csrf:csrf,style:live.style}),signal:AbortSignal.timeout(18000)})
     .then(async r=>{if(!r.ok)throw Error();return r.json()})
     .then(data=>{
       if(!active)return
       if(!data.current||!data.base)throw Error()
       report(data)
       if(data.base===live.base&&canon(data.current)===canon(base))ready(canon(v))
     }).catch(()=>{if(active)report({error:true})})
   return()=>{active=false}
 },[attempt,canon(v),eyes.enabled,eyes.saving])
 if(!read)return <p role="status">Checking connected outfit…</p>
 if(read.error)return <button onClick={()=>retry(attempt+1)}>Check connection · Retry</button>
 const now=read.current
 if(dataEqual())return <p>Connected outfit checked · @{live.profileName}</p>
 function dataEqual(){return read.base===live.base&&canon(now)===canon(base)}
 const groupAll=k=>linked(base,v)||linked(base,now)?group({outfit:1},v,k):k
 const touched=(a,b)=>[...new Set(slots(a,b).map(groupAll))]
 const mine=touched(base,v),remote=touched(base,now)
 const conflicts=mine.filter(k=>remote.includes(k)&&touched(now,v).includes(k))
 const use=mine.filter(k=>!conflicts.includes(k)||choice[k]==="draft")
 const merged={...now}
 for(const k of Object.keys({...now,...v}))if(use.includes(groupAll(part(k)))){
   if(v[k]===undefined)delete merged[k];else merged[k]=v[k]
 }
 return <section className="form4">
   <h3>Live outfit changed</h3><p>Other live changes stay in place. Choose which version to keep for each conflict.</p>
   {conflicts.map(k=><fieldset key={k}><legend>{title(k)} · starting ID {base[k]??"–"}</legend>
     <div className="pair4">{["live","draft"].map((x,i)=><button key={x} aria-pressed={choice[k]===x} onClick={()=>choose({...choice,[k]:x})}>{x} · {(i?v:now)[k]??"–"}</button>)}</div></fieldset>)}
   <div className="duo4"><img alt="Live" src={src(now)}/><img alt="Merged preview" src={src(merged)}/></div>
   <button disabled={conflicts.some(k=>!choice[k])||eyes.saving} onClick={()=>accept(read,merged)}>Open merged take · Review again</button>
 </section>
}
export function SaveEdition({s,next,close,toast,initial}){
 const [id,select]=useState(""),[name,rename]=useState(initial),[error,fail]=useState(""),[busy,wait]=useState(false)
 const match=s.saved.find(l=>[l,...(l.versions||[])].some(r=>canon(r.v)===canon(s.v)))
 async function save(){
   if(busy||match)return
   wait(true);fail("")
   try{
     if(id){
       const l=s.saved.find(x=>x.id===id)
       const rows=await organise(l,{op:"version",index:"draft",changes:JSON.stringify(s.v)})
       next({saved:rows.filter(x=>!x.bin)})
     }else{
       const data=await (await request("fit",s.v,{name:name.trim()})).json()
       next({saved:[{id:data.id,v:s.v,name:name.trim(),created:Date.now(),rev:0,color:"#fffc00"},...s.saved]})
     }
     close();toast("Private edition saved to Shelf")
   }catch(e){fail(e.message)}finally{wait(false)}
 }
 return <div className="form4"><img alt="Private preview" className="cover4" src={src(s.v)}/>
   <p>Private · Your connected avatar stays unchanged.</p>
   {match?<p>Already saved in {match.name}. Open Shelf to organise it.</p>:<>
   <select aria-label="Collection" value={id} onChange={e=>select(e.target.value)}><option value="">New collection</option>{s.saved.map(l=><option value={l.id} key={l.id}>Add edition · {l.name}</option>)}</select>
   {!id&&<label>Collection title<input maxLength={40} value={name} onChange={e=>rename(e.target.value)}/></label>}
   <button className="hot" disabled={busy||!id&&!name.trim()} onClick={save}>Save to Shelf</button></>}
   {error&&<p role="alert">{error}</p>}
 </div>
}
async function organise(l,fields){
 const r=await fetch("/studio/organise",{method:"POST",redirect:"error",body:new URLSearchParams({_csrf:csrf,id:l.id,rev:l.rev||0,style:live.style,...fields})})
 const data=await r.json()
 if(!r.ok)throw Error(data.error||"Reload Shelf and try again.")
 return data.looks
}
export function Editions({s,next,takes,go,toast,show}){
 const [id,pick]=useState(""),[index,turn]=useState(0),[flip,reverse]=useState(false),[folder,filter]=useState(""),[text,type]=useState(""),[busy,wait]=useState(false)
 const list=s.saved.filter(l=>!folder||l.folders?.includes(folder))
 const current=list.find(l=>l.id===id)||list[0]
 const versions=current?[{v:current.v,at:current.created},...(current.versions||[])]:[]
 const edition=versions[index]||versions[0]
 const start=useRef(0)
 function select(l){pick(l.id);turn(0);reverse(false);type("")}
 async function file(folders){
   wait(true)
   try{const rows=await organise(current,{op:"folders",folders:JSON.stringify(folders)})
     next({saved:rows.filter(x=>!x.bin)});type("");filter("");pick(current.id)
   }catch(e){toast(e.message)}finally{wait(false)}
 }
 return <section className="editions4"><div className="line"><h1>Editions</h1><button className="hot" onClick={()=>show("Save to Shelf")}>Save take</button></div>
  <div className="takes4"><button aria-pressed={!folder} onClick={()=>{filter("");turn(0)}}>All</button>{[...new Set(s.saved.flatMap(l=>l.folders||[]))].map((f:string)=><button key={f} aria-pressed={folder===f} onClick={()=>{filter(f);turn(0)}}>{f}</button>)}</div>
  {current?<div className="editionGrid4">
    <div className="card4" onTouchStart={e=>start.current=e.touches[0].clientX} onTouchEnd={e=>{
       const dx=e.changedTouches[0].clientX-start.current
       if(Math.abs(dx)>50)select(list[(list.indexOf(current)+list.length+(dx<0?1:-1))%list.length])
    }}>
      <div className="line"><span>PRIVATE</span><span>{versions.length-index} / {versions.length}</span></div>
      {flip?<div className="parts4">{clothing.filter(k=>edition.v[k]>=0).map(k=><p key={k}>{title(k)} · #{edition.v[k]}</p>)}</div>:<img key={index} src={src(edition.v)} alt={current.name}/>}
      <h2>{current.name}</h2><div className="pair4"><button onClick={()=>select(list[(list.indexOf(current)+list.length-1)%list.length])}>Previous</button><button onClick={()=>reverse(!flip)}>Flip</button><button onClick={()=>select(list[(list.indexOf(current)+1)%list.length])}>Next</button></div>
    </div>
    <div className="form4"><div className="covers4">{list.map(l=><button aria-pressed={current.id===l.id} key={l.id} onClick={()=>select(l)}><img loading="lazy" src={src(l.v)} alt=""/>{l.name}<small>Private</small></button>)}</div>
    <label>Edition timeline<select value={index} onChange={e=>turn(+e.target.value)}>{versions.map((r,i)=><option key={i} value={i}>Edition {versions.length-i} · {r.at?new Date(r.at).toLocaleString():"Original"}</option>)}</select></label>
    {index>0&&<div className="duo4"><img src={src(current.v)} alt="Newest"/><img src={src(edition.v)} alt="Selected edition"/></div>}
    <button className="hot" onClick={()=>{takes.create(resolveLook(live.current,edition.v),live.current,[]);go("Wardrobe")}}>Restore a copy into Edit</button>
    <div className="pair4"><input aria-label="Folder name" placeholder="Folder name" maxLength={64} value={text} onChange={e=>type(e.target.value)}/><button disabled={busy||!text.trim()} onClick={()=>file([...(current.folders||[]),text.trim()])}>Add folder</button></div>
    {current.folders?.map(f=><button disabled={busy} key={f} onClick={()=>file(current.folders.filter(x=>x!==f))}>Remove from {f}</button>)}
    </div></div>:<p>Save a take to start your private collection.</p>}
 </section>
}
export function StageImage({url}){
 const [last,set]=useState(""),[failed,fail]=useState(false),[tick,retry]=useState(0)
 useEffect(()=>{
   let fresh=true
   const img=new Image()
   img.referrerPolicy="no-referrer";img.src=url;fail(false)
   img.decode().then(()=>{if(fresh)set(url)}).catch(()=>{if(fresh)fail(true)})
   return()=>{fresh=false}
 },[url,tick])
 return <>{last&&<img alt="Outfit preview" key={last} draggable={false} src={last} data-ready="yes" referrerPolicy="no-referrer"/>}
 {failed&&<button className="failed4" onClick={()=>retry(tick+1)}>{last?"Showing previous preview":"Preview unavailable"} · Retry</button>}</>
}
