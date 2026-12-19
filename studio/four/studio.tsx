import {useEffect,useState,useRef} from "react"
import {Shirt,Footprints,Glasses,Layers3,Bookmark,Shuffle,LockKeyhole,LockKeyholeOpen,Undo2,Redo2,Heart,ArrowUpRight,Search,X,Check,SlidersHorizontal,Trash2,Columns2,Download,ZoomIn,ZoomOut,Plus,ChevronLeft,PanelLeft,Star,Sun,Palette} from 'lucide-react'

const sections={outerwear:['Jackets',Layers3],top:['Tops',Shirt],bottom:['Bottoms',PanelLeft],footwear:['Shoes',Footprints],hat:['Hats',Star],glasses:['Glasses',Glasses]}
function read(key,fallback){
 try{return JSON.parse(localStorage.getItem(key)||'null')||fallback}catch{return fallback}
}
function Button({label,icon:Glyph,...rest}){
 return <button type="button" aria-label={label} title={label} {...rest}><Glyph size={18}/></button>
}
function overlayColor(id){
 return ['#f7d54a','#b4c5e1','#7588ae','#9778ff','#55dab6','#fc7347','#6195ff','#e790bc','#b89772','#bdde52','#da425c','#73b2df'][Math.abs(id)%12]
}
export function Four({initial,scope,Art,rows,change,onUse=null,leave=null,initialLocks=[],baseLooks=[],tail=null,swatches=()=>[],recolor=null}:any){
 const key="locker.four.v1."+scope
 const [stored]=useState(()=>read(key,{}))
 const [fit,setFit]=useState(()=>onUse?initial:stored.fit||initial)
 const [page,open]=useState("Studio"),[part,focus]=useState('outerwear')
 const [query,search]=useState(""),[favOnly,filter]=useState(false),[zoom,magnify]=useState(false)
 const [past,undo]=useState<any[]>([]),[future,redo]=useState<any[]>([])
 const [personal,lock]=useState<string[]>(stored.locks||[])
 const locks=Array.from(new Set<string>([...initialLocks,...personal]))
 const [favs,star]=useState<string[]>(stored.favs||[])
 const [looks,save]=useState<any[]>(stored.looks||[])
 const [borrow,fromLook]=useState<any>(null)
 const [picks,pick]=useState<string[]>([]),[view,modal]=useState('')
 const [name,rename]=useState(''),[toast,say]=useState(''),[limit,more]=useState(18)
 const [glow,light]=useState(stored.glow||'Auto'),[motion,animate]=useState(stored.motion!==false)
 const [ephemeral,temporary]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null),scroller=useRef<HTMLDivElement>(null),end=useRef<HTMLDivElement>(null)
 const combined=[...looks,...baseLooks.map((l,i)=>({...l,id:"s"+i,linked:true}))]
 const active=locks.includes(part)
 const items=rows[part]||[]
 const visible=items.filter(item=>(!favOnly||favs.includes(part+":"+item.id))&&(!query.trim()||(item.name+" #"+item.id).toLowerCase().includes(query.trim().toLowerCase())))
 const inks=fit[part]>=0?swatches(part,fit[part]):[]
 const selected=items.find(i=>i.id===fit[part])
 const tone=fit.outerwear>=0?fit.outerwear_tone1:fit.top_tone1
 const tint=glow==='Auto'?(onUse||fit.outerwear_tone1!=null?(Number.isInteger(tone)&&tone>=0&&tone<=16777215?"#"+tone.toString(16).padStart(6,"0"):"#aea480"):overlayColor(fit.outerwear??0)):glow==="Moonlight"?"#9fcaff":glow==="Iris"?"#a28aff":"#77777b"
 const pages=[['Studio',Shirt],['Looks',Bookmark],['Compare',Columns2]]
 useEffect(()=>{
  try{localStorage.setItem(key,JSON.stringify({fit:onUse?undefined:fit,looks,locks:personal,favs,glow,motion}))}catch{temporary(true)}
 },[fit,looks,personal,favs,glow,motion])
 useEffect(()=>{if(toast){const t=setTimeout(()=>say(''),2200);return ()=>clearTimeout(t)}},[toast])
 useEffect(()=>{if(view&&!dialog.current?.open)dialog.current?.showModal();else if(!view)dialog.current?.close()},[view])
 useEffect(()=>{scroller.current?.scrollTo(0,0);more(18)},[part,query,favOnly,page])
 useEffect(()=>{
  if(!end.current||!window.IntersectionObserver)return
  const io=new IntersectionObserver(entries=>{if(entries[0].isIntersecting)more(n=>n+18)},{rootMargin:'220px'})
  io.observe(end.current);return ()=>io.disconnect()
 },[limit,visible.length,page,part])
 function set(next){
  if(locks.some(k=>Object.keys({...fit,...next}).some(x=>(x===k||x.startsWith(k+"_tone"))&&fit[x]!==next[x])))return say("Unlock the affected layer first")
  if(!next||JSON.stringify(next)===JSON.stringify(fit))return
  undo([fit,...past].slice(0,50));redo([]);setFit(next)
 }
 function choose(k){
  focus(k);search('');filter(false);open("Studio")
  if(innerWidth<=820)window.scrollTo({top:0,behavior:"instant"})
 }
 function random(){
  let next=fit
  for(const k of Object.keys(rows)){
   if(locks.includes(k))continue
   const list=rows[k].filter(i=>i.id!==next[k]&&i.id>=0)
   if(list.length)next=change(next,k,list[Math.floor(Math.random()*list.length)].id,locks)
  }
  set(next)
 }
 function add(){
  if(!name.trim())return
  const l={id:Date.now().toString(36),name:name.trim(),v:fit}
  save([l,...looks]);pick([l.id,...picks].slice(0,3));modal("");say("Saved to Looks")
 }
 function copy(v){
  for(const k of locks)if(Object.keys({...fit,...v}).some(x=>(x===k||x.startsWith(k+"_tone"))&&v[x]!==fit[x]))return say("Unlock "+(sections[k]?.[0]||k)+" first")
  set(v);open('Studio');window.scrollTo(0,0)
 }
 const gallery=page==='Compare'?[{id:'draft',name:'Current draft',v:fit},...(picks.length?picks.map(id=>combined.find(l=>l.id===id)).filter(Boolean):combined.slice(0,3))]:combined
 function exportLook(l){
  const a=document.createElement("a")
  a.download="Locker-look.json";a.href=URL.createObjectURL(new Blob([JSON.stringify({format:"locker-four",name:l.name,items:l.v},null,2)],{type:"application/json"}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 const saveButton=<button className="f-primary" onClick={()=>{rename("Look "+String(looks.length+1).padStart(2,"0"));modal('Save look')}}><Bookmark/>Save look</button>
 return <div className="four" data-motion={motion} style={{"--tint":tint} as any}>
 <header className="f-head">
  <button className="f-logo" onClick={()=>open("Studio")}><span><i/></span>Locker<sup>4.0</sup></button>
  <nav aria-label="Studio navigation">{pages.map(([p,Icon]:any)=><button key={p} aria-current={page===p?'page':undefined} onClick={()=>{open(p);window.scrollTo(0,0)}}><Icon/>{p}</button>)}</nav>
  <div className="f-actions">{leave?<button onClick={()=>{if(JSON.stringify(initial)===JSON.stringify(fit)||confirm("Leave this draft? Save a look first to keep your changes."))leave()}}><ChevronLeft/>All tools</button>:<small>Preview</small>}<Button label="Studio settings" icon={SlidersHorizontal} onClick={()=>modal("Studio settings")}/></div>
 </header>
 {ephemeral&&<div role="alert">Storage unavailable. Changes will last for this tab only.</div>}
 {page==='Studio'?<main className="f-layout">
  <section className="f-stage" aria-label="Outfit preview">
   <div className="f-orbit"/><div className="f-floor"/><div className="f-word" aria-hidden="true">LKR</div>
   <div className="f-meta"><span><i/> {onUse?"Private draft":"Sample avatar"}</span><div>
   <Button label="Undo" icon={Undo2} disabled={!past.length} onClick={()=>{redo([fit,...future]);setFit(past[0]);undo(past.slice(1))}}/>
   <Button label="Redo" icon={Redo2} disabled={!future.length} onClick={()=>{undo([fit,...past]);setFit(future[0]);redo(future.slice(1))}}/></div></div>
   <div className={'f-model'+(zoom?' enlarged':'')}><Art v={fit}/>
    {['hat','glasses','outerwear','bottom','footwear'].map((k,i)=><button key={k} aria-label={"Edit "+sections[k][0]} title={"Edit "+sections[k][0]} style={{top:[0,16,32,61,85][i]+'%',height:[16,16,29,24,15][i]+'%'}} onClick={()=>choose(k)}/>)}
   </div>
   <div className="f-stage-tools"><Button label={zoom?'Zoom out':'Zoom in'} icon={zoom?ZoomOut:ZoomIn} onClick={()=>magnify(!zoom)}/><Button label="Lighting" icon={Sun} onClick={()=>modal('Studio settings')}/></div>
   <div className="f-toolbar"><button onClick={random} disabled={Object.keys(rows).every(k=>locks.includes(k))}><Shuffle/>Shuffle</button>{saveButton}{onUse&&<button onClick={()=>onUse(fit)} title="Move this draft to Wardrobe for review">Use draft<ArrowUpRight/></button>}</div>
  </section>
  <section className="f-rack">
   <div className="f-title"><h1>Wardrobe</h1><div><Button label="Search items" icon={Search} aria-pressed={view==='Search'} onClick={()=>{modal('Search')}}/><Button label="Favourites" icon={Heart} aria-pressed={favOnly} onClick={()=>filter(!favOnly)}/></div></div>
   <div className="f-tabs">{Object.keys(rows).map(k=>{const [label,Icon]=sections[k];return <button key={k} aria-pressed={part===k} onClick={e=>{choose(k);e.currentTarget.scrollIntoView({block:'nearest',inline:'nearest'})}}><Icon/>{label}{locks.includes(k)&&<LockKeyhole/>}</button>})}</div>
   <div className="f-current"><div><small>{query?'Searching for':"Wearing"}</small><strong>{query||selected?.name||"None"}</strong></div>
   <div className="f-row">{!!inks.length&&<Button label="Edit colour" icon={Palette} disabled={active} onClick={()=>modal("Edit colour")}/>}
   {query?<Button label="Clear search" icon={X} onClick={()=>search('')}/>:<button className="f-lock" aria-pressed={active} disabled={initialLocks.includes(part)} onClick={()=>lock(active?personal.filter(x=>x!==part):[...personal,part])}>{active?<LockKeyhole/>:<LockKeyholeOpen/>}{active?'Locked':'Lock'}</button>}</div></div>
   <div className="f-list" ref={scroller}>
   {visible.slice(0,limit).map(({id,name})=>{
    const tag=part+':'+id,fav=favs.includes(tag)
    return <article key={tag} className={fit[part]===id?'wearing':''}>
     <button title={name} className="f-piece" aria-pressed={fit[part]===id} onClick={()=>active?say('Unlock this category first'):set(change(fit,part,id,locks))}>
     <div>{name.startsWith('No ')?<X/>:<Art v={change(fit,part,id,[])} part={part}/>}</div>
     <span>{name}</span>{fit[part]===id&&<b><Check/></b>}
     </button><Button label={(fav?'Unfavourite ':'Favourite ')+name} icon={Heart} className="f-fav" aria-pressed={fav} onClick={()=>star(fav?favs.filter(x=>x!==tag):[...favs,tag])}/>
    </article>
   })}
   {limit<visible.length&&<div ref={end} className="f-end"/>}
   {tail&&!favOnly&&tail(part,query,limit>=visible.length)}
   {!visible.length&&<div className="f-empty"><Heart/><h2>{favOnly?'No favourites here':'No matches'}</h2><button onClick={()=>{filter(false);search('')}}>Show all {sections[part][0].toLowerCase()}</button></div>}
   </div>
  </section>
 </main>:<main className="f-library">
  <div className="f-title"><h1>{page}</h1>{page==='Looks'?saveButton:<button onClick={()=>open("Looks")}><Plus/>Choose looks</button>}</div>
  <p>{page==='Looks'?'Choose up to three saved looks to compare with your draft.':'Select a look to bring it into the editor.'}</p>
  {gallery.length===0&&<div className="f-empty"><Bookmark/><h2>Your first look starts here</h2><button onClick={()=>open('Studio')}>Open studio</button></div>}
  <div className="f-cards">{gallery.map(l=><article key={l.id}>
   <button className="f-cover" onClick={()=>copy(l.v)}><Art v={l.v}/><b>{l.name}</b></button>
   <div className="f-row">
   {page==="Looks"?<button aria-pressed={picks.includes(l.id)} disabled={picks.length===3&&!picks.includes(l.id)} onClick={()=>pick(picks.includes(l.id)?picks.filter(x=>x!==l.id):[...picks,l.id])}>{picks.includes(l.id)?<Check/>:<Plus/>}Compare</button>:<button onClick={()=>copy(l.v)}>Edit<ArrowUpRight/></button>}
   {page==="Compare"&&l.id!=="draft"&&<Button label={"Borrow from "+l.name} icon={Layers3} onClick={()=>{fromLook(l);modal("Borrow a piece")}}/>}
   <Button label={"Download "+l.name} icon={Download} onClick={()=>exportLook(l)}/>
   {page==="Looks"&&!l.linked&&<Button label={"Delete "+l.name} icon={Trash2} onClick={()=>{if(confirm("Delete "+l.name+"?")){save(looks.filter(x=>x.id!==l.id));pick(picks.filter(x=>x!==l.id))}}}/>}
   </div>
  </article>)}</div>
 </main>}
 <dialog ref={dialog} className="f-sheet" onCancel={()=>modal("")} onClick={e=>{if(e.target===dialog.current)modal('')}} aria-label={view}>
 <div><div className="f-title"><h2>{view}</h2><Button label="Close" icon={X} onClick={()=>modal("")}/></div>
 {view==="Edit colour"&&<><p>{selected?.name}</p><div className="f-inks">{inks.map(({primary,values},i)=>{
 const code="#"+primary.toString(16).padStart(6,"0")
 return <button key={i} aria-label={"Use colour "+code} style={{background:code}} onClick={()=>{set(recolor(fit,part,values,locks));modal("")}}/>
 })}</div></>}
 {view==="Borrow a piece"&&borrow&&<><p>Choose one piece from {borrow.name}. Your draft stays private.</p><div className="f-borrow">
 {Object.keys(rows).filter(k=>Number.isInteger(borrow.v[k])).map(k=><button key={k} disabled={locks.includes(k)||fit[k]===borrow.v[k]} onClick={()=>{
   const tones=Object.fromEntries(Object.entries(borrow.v).filter(([name])=>name.startsWith(k+"_tone")))
   set(change(fit,k,borrow.v[k],locks,tones));modal("");choose(k)
 }}><strong>{sections[k][0]}</strong>{locks.includes(k)?"Locked":fit[k]===borrow.v[k]?"Wearing":rows[k].find(x=>x.id===borrow.v[k])?.name||"#"+borrow.v[k]}</button>)}
 </div></>}
 {view==='Save look'&&<form onSubmit={e=>{e.preventDefault();add()}}><label>Look name<input autoFocus required value={name} maxLength={40} onFocus={e=>e.target.select()} onChange={e=>rename(e.target.value)}/></label><p>Private to this browser. Saving leaves Snapchat unchanged.</p><button className="f-primary" disabled={!name.trim()}>Save to Looks</button></form>}
 {view==='Search'&&<form onSubmit={e=>{e.preventDefault();modal('')}}><label>Search {sections[part][0].toLowerCase()}<input autoFocus type="search" placeholder="Name or ID" value={query} onChange={e=>search(e.target.value)}/></label><button className="f-primary">Show {visible.length} results</button></form>}
 {view==='Studio settings'&&<><p>Stage lighting</p><div className="f-tabs">{['Auto','Moonlight','Iris','Off'].map(x=><button key={x} aria-pressed={glow===x} onClick={()=>light(x)}>{x}</button>)}</div><button aria-pressed={motion} onClick={()=>animate(!motion)}>Motion {motion?'on':'off'}</button><p>{onUse?'Use draft sends your selection to Wardrobe for review. Initial locks can be changed there.':'Sample wardrobe · saved on this device only.'}</p></>}
 </div></dialog>
 {toast&&<div className="f-toast" role="status">{toast}</div>}
 </div>
}
