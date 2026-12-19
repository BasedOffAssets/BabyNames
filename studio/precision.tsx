import React,{useEffect,useLayoutEffect,useRef,useState} from "react";
import {Activity,RefreshCw} from "lucide-react";

// Keep recently decoded resources reachable without storing private URLs on disk.
// Retain detached image objects only after React releases them, never their parent trees.
const warm=new Map<string,{image:HTMLImageElement,expires:number,bytes:number}>();
const budget=typeof window!=="undefined"&&matchMedia("(max-width:820px)").matches?6*1024**2:16*1024**2;
let bytes=0,loads=0,reuse=0,failures=0,errors=0,stalls=0,lcp=0;
const timings:number[]=[];
function drop(key:string){bytes-=warm.get(key)?.bytes||0;warm.delete(key)}
function clear(){warm.clear();bytes=0}
if(typeof window!=="undefined"){
addEventListener("pagehide",clear);
addEventListener("locker-expired",clear);
setInterval(()=>{for(const [key,row] of warm)if(row.expires<=Date.now())drop(key)},30000);
addEventListener("error",()=>errors++);
addEventListener("unhandledrejection",()=>errors++);
for(const type of ["longtask","largest-contentful-paint"]){
 if(window.PerformanceObserver?.supportedEntryTypes?.includes(type))
 new PerformanceObserver(records=>{
   for(const entry of records.getEntries())if(type==="longtask")stalls++;else lcp=Math.round(entry.startTime)
 }).observe({type,buffered:true});
}
}
function retain(img:HTMLImageElement){
 const key=img.currentSrc||img.src;
 if(warm.has(key))drop(key);
 const size=img.naturalWidth*img.naturalHeight*4;
 if(!size||size>budget/2||document.documentElement.dataset.lite==="true")return;
 const image=img;
 warm.set(key,{image,expires:Date.now()+90000,bytes:size});
 bytes+=size;
 while(bytes>budget||warm.size>32)drop(warm.keys().next().value!);
}
export function CachedShot({url,scale,y}){
 const host=useRef<HTMLSpanElement>(null);
 const [failed,setFailed]=useState("");
 useLayoutEffect(()=>{
   const root=host.current!;
   if((warm.get(url)?.expires??Infinity)<=Date.now())drop(url);
   const cached=warm.get(url);
   setFailed("");
   const image=cached?.image||new Image();
   if(cached){reuse++;drop(url)}
   image.alt="";image.draggable=false;image.referrerPolicy="no-referrer";image.decoding="async";
   image.style.width=scale+"%";image.style.transform="translate(-50%,-"+y+"%)";
   let retried=false;
   image.onload=()=>{loads++;image.dataset.ready="yes"};
   image.onerror=()=>{
     if(!retried){retried=true;image.src=url;return}
     failures++;setFailed(url);image.remove();
   };
   root.append(image);
   if(!cached)image.src=url;
   return()=>{
     image.onload=image.onerror=null;image.remove();
     if(image.dataset.ready&&image.naturalWidth)retain(image);
   };
 },[url,scale,y]);
 return <><span ref={host} style={{display:"contents"}}/>{failed===url&&<span className="fail">Preview unavailable</span>}</>
}
export function statusTiming(ms:number){
 timings.push(ms);if(timings.length>40)timings.shift();
}
export function PerformancePanel(){
 const [,update]=useState(0);
 useEffect(()=>{const t=setInterval(()=>update(x=>x+1),2500);return()=>clearInterval(t)},[]);
 const nav=performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
 const median=[...timings].sort((a,b)=>a-b)[Math.floor(timings.length/2)];
 const ms=n=>n?Math.round(n)+" ms":"—";
 return <section className="pulse44">
  <h3><Activity size={18}/> Performance</h3>
  <p>This tab only · no error messages, addresses or IDs collected.</p>
  <dl>{[["Page load",ms(nav?.loadEventEnd)],["Largest paint",ms(lcp)],["Tester status · median",ms(median)],["Long tasks",window.PerformanceObserver?.supportedEntryTypes?.includes("longtask")?stalls:"—"],["Previews loaded",loads],["Preview cache hits",reuse],["Preview errors",failures],["Script errors",errors]].map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
  <button onClick={()=>{clear();update(x=>x+1)}}><RefreshCw size={16}/> Clear preview memory · {warm.size}</button>
 </section>
}

// Derive row height and column count from the actual responsive CSS grid.
// Keep the focused row mounted during keyboard navigation.
export function WindowGrid({ids,render}){
 const ref=useRef<HTMLDivElement>(null);
 const [win,set]=useState({start:0,end:48,top:0,bottom:0});
 const large=ids.length>80;
 useLayoutEffect(()=>{
   const grid=ref.current;
   if(!grid||!large||!window.ResizeObserver)return;
   let frame=0;
   function measure(){
     frame=0;
     const cell=grid.firstElementChild;
     if(!cell)return;
     const css=getComputedStyle(grid),cols=css.gridTemplateColumns.split(" ").length;
     const pitch=cell.getBoundingClientRect().height+parseFloat(css.rowGap);
     if(!pitch||!Number.isFinite(pitch))return;
     const rows=Math.ceil(ids.length/cols),y=-grid.getBoundingClientRect().top;
     let a=Math.min(rows-1,Math.max(0,Math.floor(y/pitch)-3));
     let b=Math.min(rows,Math.max(a+1,Math.ceil((y+innerHeight)/pitch)+3));
     const focused=grid.contains(document.activeElement)&&document.activeElement.closest(".tile");
     if(focused){
       const i=Array.prototype.indexOf.call(grid.children,focused);
       const row=Math.round(parseFloat(grid.style.paddingTop||"0")/pitch)+Math.floor(i/cols);
       if(row>=0&&row<rows&&row>=a-1&&row<=b){a=Math.min(a,row);b=Math.max(b,row+1)}
     }
     const next={start:a*cols,end:b*cols,top:a*pitch,bottom:(rows-b)*pitch};
     set(old=>old.start===next.start&&old.end===next.end&&old.top===next.top&&old.bottom===next.bottom?old:next);
   }
   const queue=()=>{if(!frame)frame=requestAnimationFrame(measure)};
   const ro=new ResizeObserver(queue);
   ro.observe(grid);if(grid.parentElement)ro.observe(grid.parentElement);
   addEventListener("scroll",queue,true);addEventListener("resize",queue);
   grid.addEventListener("focusout",queue);measure();
   return()=>{ro.disconnect();cancelAnimationFrame(frame);removeEventListener("scroll",queue,true);removeEventListener("resize",queue);grid.removeEventListener("focusout",queue)}
 },[large,ids.length]);
 // When filtering shrinks a deep page, only mount the first window until
 // the layout effect has measured its new height.
 const virtual=large&&!!window.ResizeObserver;
 const range=win.start<ids.length?win:{start:0,end:48,top:0,bottom:0};
 return <div ref={ref} className={"grid"+(large?" window44":"")} style={virtual?{paddingTop:range.top,paddingBottom:range.bottom}:undefined}>
   {(virtual?ids.slice(range.start,range.end):ids).map(render)}
 </div>
}
