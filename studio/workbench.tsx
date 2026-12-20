import {useState,useMemo} from "react";
import {storageStyle,live} from "./account";
import {canon,change,hex,type Fit} from "./model";
import {palette,paint} from "./palette";
import {portraitFit} from "./face-tools";
import {useQueue} from "./evidence";
import {ScanFace,Trash2,Plus} from "lucide-react";

const key=(id:string)=>"locker.workbench."+storageStyle+"."+id;
function read(id:string,initial:any){
  try{
   const x=JSON.parse(localStorage.getItem(key(id))||"null");
   if(id==="tries")return Array.isArray(x)?x.filter(r=>r?.fit&&Number.isFinite(r.at)).slice(0,120):[];
   if(id==="shelf"&&(!Object.keys(initial).every(k=>Array.isArray(x?.[k]))||x.takes.length!==3))return initial;
   return x??initial;
 }catch{return initial}
}
export function remember(id:string,data:any){
  try{localStorage.setItem(key(id),JSON.stringify(data));return true}catch{return false}
}
const groups=["hat","glasses","top","outerwear","bottom","footwear","sock","bag","outfit"];
export const modes={
  "Surprise":[],Streetwear:[0x202023,0x465480,0xede8dc],Luxury:[0x191919,0xc5a577,0xede6cf],
  Casual:[0xbdddf5,0x476495,0xf6f6f0],Monochrome:[0x202020,0x535353,0xf9f9f9],Sportswear:[0xd9273a,0x1d2129,0xffffff]
};
export function coordinate(fit:Fit,k:string,mode:string,locks:string[]){
 const shades=modes[mode];
 if(!shades?.length||!(fit[k]>0))return fit;
 const target=shades[k==="footwear"?2:k==="bottom"||k==="sock"?1:0];
 const distance=n=>[0,8,16].reduce((a,i)=>a+(((n>>i)&255)-((target>>i)&255))**2,0);
 const best=palette(live.gender,live.version,k,fit[k]).reduce((x,y)=>!x||distance(y.primary)<distance(x.primary)?y:x,null);
 return best?paint(fit,k,best.values,locks):fit;
}
export function taste(s){
 const scores=new Map<string,number>();
 function add(tag,n){scores.set(tag,(scores.get(tag)||0)+n)}
 s.stars.forEach(t=>add(t,3));
 s.recent.slice(0,40).forEach(t=>add(t,1));
 s.saved.forEach(l=>groups.forEach(k=>{if(l.v[k]>0)add(k+":"+l.v[k],2)}));
 return [...scores].filter(([t])=>groups.includes(t.split(":")[0])&&+t.split(":")[1]>0).sort((a,b)=>b[1]-a[1]).map(([t])=>t);
}
export function useLockerShelf(){
 const [data,set]=useState(()=>read("shelf",{list:[],palettes:[],faces:[],takes:[null,null,null]}));
 const [notice,say]=useState("");
 function update(patch,msg){
   const next={...data,...patch};
   const ok=remember("shelf",next);set(next);say(ok?msg:"Device storage full. Changes only available this session.");
 }
 return {data,update,notice,say};
}
export function Bench({shelf,v,face,apply,Art,close,title,locks,rotation,spin,category}){
 const {data,update,notice,say}=shelf;
 const [index,select]=useState(-1),[angle,turn]=useState(rotation),[split,divide]=useState(50);
 const [hidden,hide]=useState<string[]>([]),[focus,zoom]=useState(face&&category!=="body"&&category!=="ring");
 const [other,compare]=useState<Fit|null>(null);
 const [colour,choose]=useState("#fffc00");
 const [name,type]=useState("");
 const preview=index<0?v:data.takes[index]?.fit||v;
 const shown=hidden.reduce((out,k)=>change(out,k,-1),preview);
 const [mag,scale]=useState(2.15);
 function use(fit){if(apply(fit)!==false)close();else say("Unlock affected layers in the editor first.")}
 function store(i){
  const takes=data.takes.slice();takes[i]={fit:{...v},at:Date.now()};
  update({takes},"Draft "+(i+1)+" stored on this device.");select(i);compare(null);hide([]);
 }
 const add=(key,fit)=>{
  const row={name:name.trim()||"Preset "+(data[key].length+1),fit};
  update({[key]:[row,...data[key]].slice(0,20)},"Saved on this device.");type("");
 };
 const optional=["hat","glasses","outerwear","bag","sock"].filter(k=>preview[k]>0);
 return <div className="bench32">
   <div className={"canvas32"+(focus?" focus32":"")} style={{"--magnify":mag} as any}>
     <div className="shot"><Art v={shown} r={angle} priority/></div>
     {other&&<div className="shot" style={{clipPath:"inset(0 "+(100-split)+"% 0 0)"}}><Art v={other} r={angle} priority/></div>}
     {other&&<i style={{left:split+"%"}}/>}
     <b>{other?"Before   /   ":""}{index<0?"Current draft":"Draft "+(index+1)}</b>
     <button aria-label="Toggle focus" onClick={()=>zoom(!focus)}><ScanFace/></button>
     <div className="turn32"><button onClick={()=>turn((angle+7)%8)}>↶</button><span>{angle*45}°</span><button onClick={()=>turn((angle+1)%8)}>↷</button></div>
   </div>
   <div className="console32">
    <div className="strip32"><button onClick={()=>compare(other?null:live.current)}>{other?"End comparison":"Compare original"}</button>
     <button onClick={()=>{select(-1);hide([]);compare(null)}}>Current draft</button></div>
    {focus&&<label>Magnification · {mag.toFixed(2)}×<input type="range" aria-label="Magnification" min={1} max={3.5} step={.05} value={mag} onChange={e=>scale(Number(e.target.value))}/></label>}
    {other&&<input type="range" aria-label="Comparison split" min="0" max="100" value={split} onChange={e=>divide(+e.target.value)}/>}
    <h3>Three drafts</h3><small>Saved on this device for this profile. Store copies of the current editor draft below.</small>
    <div className="takes32">{data.takes.map((t,i)=><div key={i}>
      <button disabled={!t} aria-pressed={index===i} aria-label={"Preview draft "+(i+1)} onClick={()=>{select(i);hide([]);compare(null)}}>
       <span className="shot">{t?<Art v={t.fit}/>:<Plus/>}</span>{i+1}</button>
      <button aria-label={(t?"Replace":"Store")+" draft "+(i+1)} onClick={()=>{if(!t||confirm("Replace draft "+(i+1)+" with your current edit?"))store(i)}}>{t?"Replace":"Store"}</button>
      {t&&<><button onClick={()=>compare(t.fit)}>Compare</button><button aria-label={"Delete draft "+(i+1)} onClick={()=>{if(!confirm("Delete this device draft?"))return;update({takes:data.takes.map((v,j)=>j===i?null:v)},"Deleted");select(-1);compare(null);hide([])}}><Trash2 size={14}/></button></>}
    </div>)}</div>
    {optional.length>0&&<><h3>Visible layers</h3><div className="strip32">{optional.map(k=><button key={k} aria-pressed={!hidden.includes(k)} onClick={()=>hide(hidden.includes(k)?hidden.filter(x=>x!==k):[...hidden,k])}>{title(k)}</button>)}</div></>}
    <button className="hot" onClick={()=>use(shown)}>Use preview in editor</button>
    <p role="status">{notice}</p>
    <details open={face}><summary>Face presets</summary>
     <input aria-label="Face preset name" placeholder="Preset name" maxLength={30} value={name} onChange={e=>type(e.target.value)}/>
     <button onClick={()=>add("faces",portraitFit({},v))}>Save current face</button>
     {v.hair_tone>=0&&<button onClick={()=>use({...v,brow_tone:v.hair_tone})}>Match brows to hair</button>}
     {data.faces.map((p,i)=><div className="strip32" key={i}><button onClick={()=>use(portraitFit(v,p.fit))}>{p.name}</button><button aria-label="Delete preset" onClick={()=>update({faces:data.faces.filter((_,j)=>i!==j)},"Removed")}><Trash2 size={14}/></button></div>)}
    </details>
    <details><summary>Colour Lab</summary><small>Save current fabric colours or choose a colour to match with the closest supported tones.</small>
      <input type="color" aria-label="Palette colour" value={colour} onChange={e=>choose(e.target.value)}/>
      <button onClick={()=>update({palettes:[+("0x"+colour.slice(1)),...data.palettes.filter(n=>hex(n).toLowerCase()!==colour)].slice(0,16)},"Swatch saved")}>Save swatch</button>
      <div className="strip32">{Array.from(new Set<number>([...data.palettes,...Object.entries(v).filter(([k,n])=>/_tone1$/.test(k)&&n>=0).map(([,n])=>n as number)])).map(n=><button key={n} style={{borderBottom:"5px solid "+hex(n)}} onClick={()=>choose(hex(n))}>{hex(n)}</button>)}</div>
      <button onClick={()=>{
       const target=parseInt(colour.slice(1),16);
       const distance=n=>[0,8,16].reduce((a,i)=>a+(((n>>i)&255)-((target>>i)&255))**2,0);
       let out=shown;
       for(const k of groups){
        if(!(out[k]>0)||locks.includes(k))continue;
        const best=palette(live.gender,live.version,k,out[k]).reduce((a,b)=>!a||distance(b.primary)<distance(a.primary)?b:a,null);
        if(best)out=paint(out,k,best.values,locks);
       }
       if(canon(out)===canon(shown))return say("No closer supported colours for these items.");
       use(out)
      }}>Match outfit to swatch</button>
    </details>
   </div>
 </div>
}

export function logTry(fit:Fit){
 const rows=read("tries",[]);
 const at=Date.now();
 const last=rows[0];
 if(last&&at-last.at<30000)rows.shift();
 remember("tries",[{fit,at},...rows.slice(0,119)]);
}
const day=t=>new Date(t).toLocaleDateString("en-GB",{month:"short",day:"numeric",year:"numeric"});
export function Capsule({s,shelf,title,Art,inspect,peek}){
 const [date,pick]=useState("");
 const activity=read("tries",[]);
 const month=new Date().toDateString().slice(4,7);
 const recent=activity.filter(r=>new Date(r.at).toDateString().slice(4,7)===month&&new Date(r.at).getFullYear()===new Date().getFullYear());
 const dates=Array.from(new Set<string>(activity.map(x=>day(x.at))));
 const count=new Map<string,number>();
 for(const row of recent)for(const k of groups)if(row.fit[k]>0){
   const t=k+":"+row.fit[k];count.set(t,(count.get(t)||0)+1);
 }
 const top=[...count].sort((a,b)=>b[1]-a[1]).slice(0,3);
 const tones=Array.from(new Set<number>(recent.flatMap(r=>groups.map(k=>r.fit[k+"_tone1"]).filter(n=>n>=0)))).slice(0,6);
 const show=t=>{const [k,id]=t.split(":");return <button key={t} onClick={()=>inspect(k,+id)}>{title(k)} #{id}</button>};
 return <details className="wrapped32"><summary>Locker Wrapped · {month} <span>{recent.length} snapshots</span></summary>
   <div className="stat32"><b>{s.saved.length} looks</b><b>{s.stars.length} favourites</b><b>{count.size} pieces this month</b></div>
   <small>Private on this device. Up to 120 recent edits, grouped within 30 seconds.</small>
   {top.length>0&&<><h3>Most seen this month</h3><div className="strip32">{top.map(([t])=>show(t))}</div><div className="strip32">{tones.map(t=><i key={t} style={{background:hex(t)}} title={hex(t)}/>)}</div></>}
   <h3>Wishlist · {shelf.data.list.length}</h3>
   <div className="strip32">{shelf.data.list.length?shelf.data.list.map(show):<small>Open an item’s details to add it here.</small>}</div>
   <h3>Time machine</h3>
   {dates.length?<><select aria-label="Snapshot day" value={date||dates[0]} onChange={e=>pick(e.target.value)}>{dates.map(d=><option key={d}>{d}</option>)}</select>
   <div className="film32">{activity.filter(x=>day(x.at)===(date||dates[0])).map(t=><button key={t.at} onClick={()=>peek(t.fit)}><span className="shot"><Art v={t.fit}/></span>{new Date(t.at).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})}</button>)}</div>
   <button onClick={()=>{if(confirm("Clear local outfit snapshots for this profile?")){remember("tries",[]);pick("");shelf.say("Cleared")}}}>Clear snapshots</button></>:<small>Try a piece to begin your timeline.</small>}
 </details>
}
export function IdTray({all,inspect,title,shelf}){
 const [raw,type]=useState("");
 const codes=Array.from(new Set(raw.split(/[\s,;]+/).map(x=>Number(x.replace(/^#/,""))).filter(x=>Number.isSafeInteger(x)&&x>0))).slice(0,20);
 const want=new Set(codes);
 const result=useMemo(()=>Object.entries(all).flatMap(([k,ids]:any)=>want.size?ids.filter(n=>want.has(n)).map(n=>({k,n})):[]),[raw,all]);
 return <details className="wrapped32"><summary>Look up multiple IDs <span>Up to 20</span></summary>
   <input aria-label="Multiple item IDs" placeholder="2869, 304, 788" value={raw} onChange={e=>type(e.target.value.slice(0,300))}/>
   <p>Search loaded items on this profile. Each match opens its own category.</p>
   {codes.map(n=><div className="strip32" key={n}><b>#{n}</b>{result.some(r=>r.n===n)?result.filter(r=>r.n===n).map(r=><button key={r.k} onClick={()=>inspect(r.k,n)}>{title(r.k)}</button>):<small>No loaded match</small>}</div>)}
 </details>
}
export function Fresh({go,show,s,inspect,preview}){
 const [since,mark]=useState(()=>read("seen",0));
 const reports=useQueue();
 const items=useMemo(()=>{
   const pool=new Map();
   let newest=0,first="",count=0;
   for(const [t,at] of Object.entries(live.foundAt||{})){
     if(at<=since)continue;
     const [k,n]=t.split(":");
     if(reports[(k==="dress"?"top":k)+":"+n])continue;
     if(!pool.has(k))pool.set(k,new Set(live.itemFinds?.[k]||[]));
     if(!pool.get(k).has(+n))continue;
     count++;
     if(at>newest){first=t;newest=at}
   }
   return {first,length:count}
 },[since,reports]);
 const suggestion=useMemo(()=>taste(s).find(t=>{
   const [k,n]=t.split(":");
   return !reports[t]&&s.v[k]!==+n&&!((live as any).recentMisses?.[t]>Date.now());
 }),[s,reports]);
 const latest=s.history.find(h=>h.name==="Last device draft");
 const season=["Winter","Spring","Summer","Autumn"][Math.floor((new Date().getMonth()+1)%12/3)];
 return <div className="strip32 fresh32">
   {suggestion&&<button onClick={()=>{const [k,n]=suggestion.split(":");inspect(k,+n)}}>For you · {suggestion.replace(":"," #")} ↗</button>}
   {latest&&<button onClick={()=>preview(latest.v)}>Resume last draft ↗</button>}
   {items.length>0&&<button onClick={()=>{const [k,n]=items.first.split(":");inspect(k==="dress"?"top":k,+n)}}>{items.length} {since?"new":"recent"} finds ↗</button>}
   {items.length>0&&<button onClick={()=>{const t=Date.now();remember("seen",t);mark(t)}}>Mark seen</button>}
   <button onClick={()=>show("Studio deck")}>Compare drafts ↗</button>
   <button onClick={()=>go("Looks")}>{season} · My looks ↗</button>
 </div>
}
