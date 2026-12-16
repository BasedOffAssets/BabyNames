import { storageStyle } from "./account";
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
function loadSavedPoses(){
 return new Promise<void>((resolve,reject)=>{
  const db=indexedDB.open("locker-poses-"+storageStyle,1);
  db.onupgradeneeded=()=>db.result.createObjectStore("images",{keyPath:"id"});
  db.onerror=()=>reject(db.error);
  db.onblocked=()=>reject();
  db.onsuccess=()=>{
    const tx=db.result.transaction("images","readonly"),table=tx.objectStore("images");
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
  (waiting??=loadSavedPoses()).then(change).catch(()=>error(true));
  return ()=>window.removeEventListener(signal,change)
 },[]);
 return failed
}
export function PoseArt({v,position,r}:{v:Fit;position:number;r?:number}){
 useImages();
 const exact=library.filter(x=>x.fit===dna(v)),pool=exact.length?exact:library.filter(x=>!x.fit);
 const cursor=seed+position;
 // The wardrobe renderer supplies turns, not skeletal animation.
 // Keep native artwork intact and prioritise a manually selected viewing angle.
 if(!pool.length||r!=null)return <Art v={v} r={r??[7,0,1,2,1,0,7,6][cursor%8]} eager/>;
 return <img className="art pose8" src={pool[cursor%pool.length].src} alt="Saved Snapchat pose" draggable={false}/>
}

