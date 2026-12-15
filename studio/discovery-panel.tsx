"use client";
import {useEffect,useRef,useState} from "react";
import {makeIndex} from "./discovery";
type IDs=Record<string,number[]>;
type Fit=Record<string,number>;
type Row={tag:string;k:string;id:number;sources:string[];badges:string[];fresh:boolean};
type Stats={checked:number;total:number;count:number;unique:number;duplicates:number;invalid:number};
const zero={checked:0,total:0,count:0,unique:0,duplicates:0,invalid:0};
type Config={catalog:IDs;groups:Record<string,string>;extra:IDs;style:string;fits:{v:Fit}[];current:Fit;history:{v:Fit}[];discoveries:IDs;badges:Record<string,string[]>;csrf?:string};
export function useDiscovery(c:Config){
 const [phase,setPhase]=useState("idle"),[stats,setStats]=useState(zero),[message,note]=useState(""),[items,list]=useState<Row[]>([]),[indexed,update]=useState<IDs>({}),[last,time]=useState("");
 const paused=useRef(false),active=useRef(false),mounted=useRef(true),wake=useRef<()=>void>(()=>{});
 const key="locker.discovery.v1."+c.style;
 useEffect(()=>{
  mounted.current=true;
  try{
   const prev=JSON.parse(localStorage.getItem(key)||"null");
   if(prev&&Array.isArray(prev.rows)&&prev.stats){
    if(prev.indexed){
      const known=Object.fromEntries(Object.keys(c.groups).map(k=>[k,
        Array.isArray(prev.indexed[k])?prev.indexed[k].filter((n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=2147483647):[]]));
      update(known);
    }
    time(prev.last);list(prev.rows);setStats(prev.stats);setPhase("done");note("Last scan on this device");
   }
  }catch{}
  return ()=>{mounted.current=false;wake.current()};
 },[key]);
 const pause=()=>{paused.current=!paused.current;setPhase(paused.current?"paused":"running");if(!paused.current)wake.current()};
 async function run(){
  if(active.current)return;
  active.current=true;paused.current=false;setStats(zero);list([]);setPhase("running");
  const started=performance.now();
  let remote:IDs={},info=c.csrf?"":"Preview · local wardrobe only";
  async function wait(){
   while(paused.current&&mounted.current)await new Promise<void>(resolve=>{wake.current=resolve});
  }
  try{
   if(c.csrf){
    note("Reading the public catalogue and saved index…");
    try{
     const res=await fetch("/studio/discover",{method:"POST",body:new URLSearchParams({_csrf:c.csrf})});
     if(!res.ok)throw Error();
     const data=await res.json();
     remote=data.ids;
     info=data.partial?"Public refresh unavailable · checked the saved index":data.read.toLocaleString()+" public records checked · "+data.added+" new in server index";
    }catch{info="Public refresh unavailable · checked local data only"}
   }
   if(!mounted.current)return;
   await wait();
   if(!mounted.current)return;
   note("Comparing category and ID pairs…");
   const scan:any=makeIndex(c.catalog,Object.fromEntries(Object.keys(c.groups).map(k=>[k,[...(c.extra[k]||[]),...(indexed[k]||[])]])),c.groups,[
    ["Current",c.current],...c.fits.map(l=>["Saved fit",l.v]),...c.history.map(l=>["History",l.v]),
    ["Saved index",c.discoveries],["Server index",remote],["Wardrobe",c.extra],["Catalogue",c.catalog]
   ],c.badges);
   let result;
   do{
    await wait();if(!mounted.current)return;
    result=scan.step(512);setStats(result);
    if(scan.rows.length)list(scan.rows.slice(0,12).map(format));
    if(!result.done)await new Promise(r=>setTimeout(r,0));
   }while(!result.done);
   function format(r:any):Row{return {...r,sources:Array.from(r.sources)}}
   const rows:Row[]=scan.rows.length?scan.rows.slice(0,60).map(format):Array.from(scan.seen.values()).slice(0,8).map(format);
   list(rows);
   const combined:IDs=Object.fromEntries(Object.keys(c.groups).map(k=>[k,[...new Set<number>([...(indexed[k]||[]),...(scan.added[k]||[])])]]));
   if(result.count)update(combined);
   const stamp=new Date().toLocaleString()+" · "+Math.round(performance.now()-started)+" ms";
   time(stamp);setPhase("done");
   try{localStorage.setItem(key,JSON.stringify({rows,stats:result,last:stamp,indexed:combined}))}catch{info+=" · Report only available this session"}
   note(info);
  }catch{setPhase("idle");note("Could not finish this scan. Try again.")}
  finally{active.current=false}
 }
 return {phase,stats,message,items,indexed,last,run,pause};
}
export function DiscoveryPanel({scan,names}:{scan:ReturnType<typeof useDiscovery>;names:Record<string,string>}){
 const {phase,stats:s,message,items,last}=scan, busy=phase==="running"||phase==="paused";
 const [expand,toggle]=useState(false);
 return <div className="discover-run">
  <style>{css}</style>
  <div className="dr-top"><div><small>LOCKER　/　ACCESSORY INDEX</small><h2>Discovery</h2></div>
  <button type="button" onClick={busy?scan.pause:scan.run}>{phase==="paused"?"Resume":busy?"Pause":"Start Discovery"}</button></div>
  <div role="status">{phase==="paused"?"Paused · An in-flight public refresh can finish.":message||"Compare catalogue IDs with your wardrobe, saved fits and history. No avatar changes."}</div>
  {phase!=="idle"&&<>
   <progress aria-label="Local checks" max={s.total||1} value={s.checked}/>
   <div className="dr-numbers">{[[s.checked,"Checked"],[s.unique,"Unique"],[s.duplicates,"Repeated"],[s.count,"New to Vault"]].map(([n,k])=><div key={k}><b>{n.toLocaleString()}</b>{k}</div>)}</div>
   {!busy&&<p>{last} · {s.invalid} empty or invalid · {s.count?"Added to Discoveries":"No new IDs"}</p>}
   {!!items.length&&<details open={expand} onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>{s.count?"New finds":"Checked sample"} · {items.length}</summary>
    {items.map(r=><div className="dr-item" key={r.tag}><b>{names[r.k]} #{r.id}</b><span>{r.sources.join(" · ")}<br/>{r.badges.length?r.badges.join(" · "):"Preview unverified"}</span></div>)}
   </details>}
  </>}
  <p>Matches use category and ID. Account access and compatibility may be unknown. Pause affects local checks.</p>
 </div>
}
const css=`
.discover-run{background:radial-gradient(ellipse at 100% 0,#29352a,transparent 68%),#151618;border:1px solid #ffffff25;padding:clamp(16px,3vw,30px);border-radius:20px;margin:14px 0 24px;color:#d2d4d3;font-size:14px;line-height:1.5}
.dr-top,.dr-item{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:12px}
.discover-run .dr-top h2{font:400 40px/1.15 Anton,Impact,sans-serif;color:white;text-transform:uppercase;margin:5px 0 0}
.dr-top small{font:700 11px monospace;letter-spacing:.1em;color:#cbff40}
.discover-run .dr-top button{border:0;background:#cbff40;color:#141615;border-radius:30px;font-weight:850;min-height:46px;padding:10px 21px;cursor:pointer}
.discover-run progress{width:100%;height:8px;accent-color:#cbff40;margin:16px 0}
.dr-numbers{display:grid;grid-template-columns:repeat(4,1fr);font-size:12px;gap:8px}
.dr-numbers b{display:block;color:white;font-size:clamp(17px,3vw,27px);font-variant-numeric:tabular-nums}
.dr-numbers div:last-child b{color:#cbff40}.discover-run p{font-size:12px;color:#b5b6bd;margin:10px 0 0}
.discover-run summary{cursor:pointer;padding:12px 0;color:white;font-weight:800}
.dr-item{padding:10px 0;border-top:1px solid #ffffff1a;margin:0}.dr-item span{font-size:12px}
@media(max-width:520px){.dr-numbers{grid-template-columns:1fr 1fr}.discover-run .dr-top button{width:100%}}
`;
