import {useEffect,useState,useRef} from "react";
import {storageStyle} from "./account";
import {hex,canon,type Fit} from "./model";
import {jewels} from "../src/jewellery";

const facial=(x:string)=>/^(hair|pupil|eye|brow|eyebrow|ear|nose|mouth|lip|jaw|face|cheek|skin|beard|blush|forehead|chin|freckle|wrinkle|moustache|mustache|facial|head)/.test(x)||Object.hasOwn(jewels,x.split("_tone")[0]);
const extract=(fit:Fit)=>Object.fromEntries(Object.entries(fit).filter(([x])=>facial(x)));
export const portraitFit=(v:Fit,from:Fit)=>({...Object.fromEntries(Object.entries(v).filter(([x])=>!facial(x))),...extract(from)});
export function usePortraitHistory(v:Fit){
  const previous=useRef(extract(v));
  const [steps,record]=useState<Fit[]>([]);
  useEffect(()=>{
    const before=previous.current,after=extract(v);
    if(canon(before)===canon(after))return;
    previous.current=after;
    record(old=>[before,...old.filter(x=>canon(x)!==canon(before))].slice(0,12));
  },[v]);
  return steps;
}

function swatches(key:string){
  try{
    const values=JSON.parse(localStorage.getItem(key)||"[]");
    return values.filter(n=>Number.isInteger(n)&&n>=0&&n<=0xffffff).slice(0,16);
  }catch{return []}
}
function rgb(h:number,s:number,b:number){
  const channel=(n:number)=>{
    const k=(n+h/60)%6;
    return Math.round(255*b*(1-s*Math.max(0,Math.min(k,4-k,1))));
  };
  return (channel(5)<<16)|(channel(3)<<8)|channel(1);
}
function hsv(n:number){
  const r=n>>16,g=n>>8&255,b=n&255,hi=Math.max(r,g,b),d=hi-Math.min(r,g,b);
  const h=!d?0:hi===r?(g-b)/d:hi===g?(b-r)/d+2:(r-g)/d+4;
  return [(h*60+360)%360,hi?d/hi:0,hi/255];
}
export function Wheel({value,on,toast}){
  const base="locker31."+storageStyle+".";
  const [saved,save]=useState<number[]>(()=>swatches(base+"saved"));
  const [recent,remember]=useState<number[]>(()=>swatches(base+"recent"));
  const [[h,s,b],set]=useState(()=>hsv(value>=0?value:0xffffff));
  const ink=rgb(h,s,b),angle=h*Math.PI/180;
  function store(key,items){
    try{localStorage.setItem(base+key,JSON.stringify(items))}catch{toast("Colours available for this session only")}
  }
  useEffect(()=>{
    if(!(value>=0))return;
    set(hsv(value));
    const list=[value,...swatches(base+"recent").filter(n=>n!==value)].slice(0,8);
    remember(list);store("recent",list);
  },[value]);
  function point(e){
    const rect=e.currentTarget.getBoundingClientRect();
    const x=2*(e.clientX-rect.left)/rect.width-1,y=2*(e.clientY-rect.top)/rect.height-1;
    set([(Math.atan2(x,-y)*180/Math.PI+360)%360,Math.min(1,Math.hypot(x,y)),b||1]);
  }
  return <details className="wheel31"><summary>Colour wheel & swatches</summary>
    <div className="picker31">
      <div className="disc31" aria-hidden="true" style={{filter:"brightness("+b+")"}}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);point(e)}}
        onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))point(e)}}>
        <i style={{left:50+50*s*Math.sin(angle)+"%",top:50-50*s*Math.cos(angle)+"%"}}/>
      </div>
      <div>{["Hue","Saturation","Brightness"].map((label,i)=><label key={label}>{label}
        <input type="range" min="0" max={i?100:359} value={Math.round([h,s*100,b*100][i])}
          onChange={e=>{const n=+e.target.value;set(i===0?[n,s,b]:i===1?[h,n/100,b]:[h,s,n/100])}}/>
      </label>)}</div>
    </div>
    <div className="tools31"><button onClick={()=>on(ink)}><i className="dot" style={{background:hex(ink)}}/>Use {hex(ink)}</button>
      <button onClick={()=>{
        const list=saved.includes(ink)?saved.filter(n=>n!==ink):[ink,...saved].slice(0,16);
        save(list);store("saved",list)
      }}>{saved.includes(ink)?"Unsave":"Save colour"}</button></div>
    {[saved,recent].map((list,i)=>list.length?<div key={i} className="swatches31">{i?"Recent":"Saved"}
      {list.map(n=><button key={n} aria-label={(i?"Recent ":"Saved ")+hex(n)} style={{background:hex(n)}} onClick={()=>{set(hsv(n));on(n)}}/>)}
    </div>:null)}
  </details>;
}
