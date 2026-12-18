import {useSyncExternalStore} from "react";
import {live,storageStyle} from "./account";

const key="locker.review.1."+storageStyle;
const reasons=["Looks blank","Wrong category","Duplicate"];
type Queue=Record<string,{reason:string,at:number}>;
function read():Queue{
  try{
    const rows=JSON.parse(localStorage.getItem(key)||"{}");
    return Object.fromEntries(Object.entries(rows).filter(([tag,r]:any)=>
      /^[a-z0-9_]+:\d+$/i.test(tag)&&reasons.includes(r?.reason)&&Number.isFinite(r.at)));
  }catch{return {}}
}
// A renderer accepting bag=ID is not proof of a bag. Only independent
// wardrobe evidence or an explicit review can promote a scan-only result.
const bagKey="locker.confirmedBags.1."+storageStyle;
function readBags(){
  try{
    const ids=JSON.parse(localStorage.getItem(bagKey)||"[]");
    return new Set<number>(ids.filter((id:number)=>Number.isSafeInteger(id)&&id>0&&id<=2147483647));
  }catch{return new Set<number>()}
}
let confirmed=readBags();
export function useConfirmedBags(){return useSyncExternalStore(subscribe,()=>confirmed)}
export function confirmBag(id:number){
  const next=readBags();
  if(next.has(id))next.delete(id);
  else next.add(id);
  try{
    localStorage.setItem(bagKey,JSON.stringify([...next]));
    confirmed=next;
    listeners.forEach(fn=>fn());
  }catch{alert("Device storage unavailable. Bag review was not saved.")}
}
export function wornBag(id:number){
  return live.current.bag===id||live.extra.bag?.includes(id)||live.history?.some(look=>look.v.bag===id);
}
let queue=read();
const listeners=new Set<()=>void>();
function publish(next:Queue){queue=next;listeners.forEach(fn=>fn())}
window.addEventListener("storage",e=>{if(e.key===bagKey||!e.key){confirmed=readBags();listeners.forEach(fn=>fn())}
  if(e.key===key||!e.key)publish(read())});
function subscribe(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn)}}
export const useQueue=()=>useSyncExternalStore(subscribe,()=>queue);
function report(tag:string,reason?:string){
  const next=read();
  if(reason)next[tag]={reason,at:Date.now()};
  else delete next[tag];
  try{localStorage.setItem(key,JSON.stringify(next));publish(next)}
  catch{alert("Device storage unavailable. Review was not saved.")}
}
export function evidence(k:string,n:number){
  const tag=k+":"+n;
  const found=live.itemFinds?.[k]?.includes(n)?tag:k==="top"&&live.itemFinds?.dress?.includes(n)?"dress:"+n:"";
  const worn=k==="bag"?wornBag(n):live.current[k]===n||live.extra[k]?.includes(n);
  const at=queue[tag]?.at||(!worn&&found&&live.foundAt?.[found]);
  const status=queue[tag]?"Needs review":worn?"Previously worn":k==="bag"?(confirmed.has(n)?"Confirmed on this device":"Needs review"):found?"Preview verified":"Needs review";
  return status+" · "+live.style+" · "+(at?new Date(at).toLocaleDateString():live.current[k]===n?"loaded today":"date unknown");
}
export function Review({slot,id}:{slot:string,id:number}){
  const rows=useQueue(),tag=slot+":"+id;
  return <details><summary>Review on this device {rows[tag]?.reason}</summary>
    {reasons.map(reason=><button key={reason} onClick={()=>report(tag,reason)}>{reason}</button>)}
    {rows[tag]&&<button onClick={()=>report(tag)}>Clear report</button>}
  </details>
}
export function ReviewQueue({inspect}){
  const rows=Object.entries(useQueue());
  return <details><summary>Review queue · {rows.length} on this device · style {live.style}</summary>
    <p>Reports hide suggestions here. Saved items and original IDs stay available.</p>
    {rows.map(([tag,r])=><div key={tag}><button onClick={()=>inspect(...tag.split(":").map((x,i)=>i?+x:x))}>{tag} · {r.reason}</button>
      <button onClick={()=>report(tag)}>Restore suggestion</button></div>)}
  </details>
}
