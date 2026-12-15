// @ts-nocheck
import { useEffect,useState } from "react";
import { Art } from "./art";
import { src, dna, type Fit } from "./model";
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
 if(!pool.length)return <Editorial v={v} turn={r} index={cursor%8}/>;
 return <img className="art pose8" src={pool[cursor%pool.length].src} alt="Saved Snapchat pose" draggable={false}/>
}

// Work from the exact wardrobe render. Only articulate arms with a clear
// transparent seam so long coats, bags and wide sleeves stay intact.
function Editorial({v,turn,index}:{v:Fit;turn?:number;index:number}){
 const rotation=turn??[0,7,0,1,0,6,0,2][index],url=src(v,rotation);
 const [pose,setPose]=useState({key:"",url:""}),key=url+"#"+index;
 useEffect(()=>{
   if(rotation!==0)return;
   const photo=new Image();photo.crossOrigin="anonymous";
   photo.onload=()=>{
    try{
     const c=document.createElement("canvas"),w=c.width=photo.width,h=c.height=photo.height;
     const g=c.getContext("2d")!;g.drawImage(photo,0,0);
     const pixels=g.getImageData(0,0,w,h).data;
     const solid=(x:number,y:number)=>pixels[4*(y*w+x)+3]>80;
     let top=h,bottom=0;
     for(let i=3;i<pixels.length;i+=4)if(pixels[i]>80){const y=Math.floor(i/4/w);top=Math.min(top,y);bottom=y}
     const size=bottom-top;
     if(size<120)return;
     let changed=false;
     for(const side of [-1,1]){
       const angle=([[36,0],[0,57],[30,32],[65,18]][index>>1])[side===1?1:0];
       if(!angle)continue;
       const mid=Math.floor(w/2);
       const seams:number[][]=[];
       for(let y=Math.floor(top+size*.45);y<top+size*.72;y++){
        let x=mid;
        if(!solid(x,y))continue;
        while(x>1&&x<w-2&&solid(x,y))x+=side;
        const inner=x;
        while(x>1&&x<w-2&&!solid(x,y))x+=side;
        if(x<=1||x>=w-2||Math.abs(inner-mid)<size*.055)continue;
        const start=x;
        while(x>1&&x<w-2&&solid(x,y))x+=side;
        if(Math.abs(x-start)>size*.095)continue;
        seams.push([inner,y,x]);
       }
       if(seams.length<size*.07)continue;
       const [x,y,outer]=seams[0],joint=(outer+x)/2,shoulder=Math.max(top+size*.39,y-size*.09);
       const path=new Path2D();path.moveTo(x,shoulder);
       for(const [u,t] of seams)path.lineTo(u,t);
       const end=seams.at(-1)!;
       path.lineTo(end[0],end[1]+size*.024);path.lineTo(side===1?w:0,end[1]+size*.024);
       path.lineTo(side===1?w:0,shoulder);path.closePath();
       g.save();g.clip(path);g.clearRect(0,shoulder+size*.025,w,h);g.restore();
       g.save();g.translate(joint,shoulder+size*.025);g.rotate(-side*angle*Math.PI/180);
       g.translate(-joint,-shoulder-size*.025);g.clip(path);g.drawImage(photo,0,0);g.restore();
       changed=true;
     }
     if(changed)setPose({key,url:c.toDataURL()});
    }catch{/* Restricted image origins retain the original preview. */}
   };
   photo.src=url;
   return ()=>{photo.onload=null};
 },[key]);
 return pose.key===key?<img className="art" alt="" draggable={false} src={pose.url}/>:<Art v={v} r={rotation} eager/>;
}
