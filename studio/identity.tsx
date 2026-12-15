import { useEffect,useState } from "react";
import { Art } from "./art";
import { dna, type Fit } from "./model";
import { live } from "./account";

const finishes=[
 ["original","Locker","Graphite & lemon","Sharp type and compact controls","#131316","#ffea22"],
 ["orbit","Opal","Porcelain & cobalt","Light glass panels and floating controls","#e6edf8","#2056de"],
 ["mint","Crown","Evergreen & champagne","Fine brass frames and serif headlines","#092b25","#edcc82"],
 ["heat","Sunset","Mulberry & guava","Warm gradients and angled typography","#411851","#ff907f"],
 ["flash","Signal","Carbon & chartreuse","Technical grid and squared controls","#101614","#bafd46"]
];
export function Themes(){
 const [active,set]=useState(document.documentElement.dataset.finish||"original");
 return <div className="themes8">{finishes.map(([id,name,palette,detail,surface,accent])=>
  <button key={id} aria-pressed={active===id} onClick={()=>{
    set(id);document.documentElement.dataset.finish=id;
    try{localStorage.setItem("locker.finish",id)}catch{}
  }} style={{"--surface":surface,"--accent":accent} as React.CSSProperties}>
    <strong>{name}</strong><span>{palette}</span><small>{detail}</small><b>{active===id?"✓ In use":"Apply ↗"}</b>
  </button>)}</div>
}
type Pose={id:string;fit:string;src:string};
let library:Pose[]=[],waiting:Promise<void>|undefined,seed=Math.floor(Math.random()*30000);
const signal="locker-pose-changed";
function refresh(){seed++;window.dispatchEvent(new Event(signal))}
function storePose(change?:Pose|string){
 return new Promise<void>((resolve,reject)=>{
  const db=indexedDB.open("locker-poses-"+live.style,1);
  db.onupgradeneeded=()=>db.result.createObjectStore("images",{keyPath:"id"});
  db.onerror=()=>reject(db.error);
  db.onblocked=()=>reject();
  db.onsuccess=()=>{
    const tx=db.result.transaction("images",change?"readwrite":"readonly"),table=tx.objectStore("images");
    if(typeof change==="string")table.delete(change);else if(change)table.put(change);
    const list=table.getAll();
    tx.oncomplete=()=>{library=list.result;refresh();resolve()};
    tx.onabort=()=>reject(tx.error);
    db.result.close();
  }
 })
}
function useImages(){
 const [,redraw]=useState(seed);
 const [failed,error]=useState(false);
 useEffect(()=>{
  const change=()=>redraw(seed);
  window.addEventListener(signal,change);
  (waiting??=storePose()).then(change).catch(()=>error(true));
  return ()=>window.removeEventListener(signal,change)
 },[]);
 return failed
}
export function PoseArt({v,position,r}:{v:Fit;position:number;r?:number}){
 useImages();
 const exact=library.filter(x=>x.fit===dna(v)),pool=exact.length?exact:library.filter(x=>!x.fit);
 const cursor=seed+position;
 if(!pool.length)return <Art v={v} r={r??[7,0,1][cursor%3]} eager/>;
 return <img className="art pose8" src={pool[cursor%pool.length].src} alt="Saved Snapchat pose" draggable={false}/>
}
export function Poses({fit,pick}:{fit:Fit;pick?:Fit}){
 const failed=useImages(),[status,note]=useState(""),[scope,choose]=useState(""),[busy,lock]=useState(false);
 async function add(files:File[]){
  lock(true);
  try{
   for(const file of files){
    if(library.length>=16)throw Error("The pose library holds 16 images.");
    if(!/^image\/(png|webp|jpeg)$/.test(file.type)||file.size>8000000)throw Error("Choose a PNG, WebP or JPEG under 8 MB.");
    const bitmap=await createImageBitmap(file),scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));
    const c=document.createElement("canvas");c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));
    c.getContext("2d")!.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
    await storePose({id:crypto.randomUUID(),fit:scope,src:c.toDataURL("image/webp",.92)});
   }
   note("Saved on this device.");
  }catch(e){note(e instanceof Error?e.message:"Could not save this image.")}finally{lock(false)}
 }
 return <><p>Share your pose from your Snapchat profile and save the image. A transparent image fits the cover best. These images stay in this browser.</p>
 <label>Use new images for<select value={scope} onChange={e=>choose(e.target.value)}><option value="">Any artwork and Made for you</option><option value={dna(fit)}>This outfit only</option>{pick&&<option value={dna(pick)}>Current Made for you look</option>}</select></label>
 <input disabled={busy||failed} aria-label="Add saved poses" type="file" multiple accept="image/png,image/webp,image/jpeg" onChange={e=>{add(Array.from(e.target.files||[]));e.target.value=""}}/>
 <p role="status">{failed?"Device storage unavailable":status}</p>
 <button onClick={refresh}>Shuffle photographs ↻</button>
 <p>Photos keep their original clothing. Try on uses the actual outfit. Without photos the avatar turns between viewing angles.</p>
 <div className="lx-grid">{library.map(x=><div key={x.id}><img src={x.src} alt="Your pose"/><small>{x.fit||"Any look"}</small><button onClick={()=>storePose(x.id).catch(()=>note("Removal failed"))}>Remove</button></div>)}</div></>
}
