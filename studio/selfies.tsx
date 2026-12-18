import {useState} from "react";
import {ScanFace,Copy,Check,ChevronRight,Search,ChevronLeft} from "lucide-react";
import sheet from "./selfies.json";

// Preserve the row/column of every portrait, including the shorter final rows.
const entries=sheet.flatMap((row,y)=>row.map((id,x)=>({id,x,y})));
const cdn="https://cf-st.sc-cdn.net/3d/render/";
function parseLink(raw:string){
  try{
    const url=new URL(raw.trim());
    if(url.origin!=="https://cf-st.sc-cdn.net"||url.username||url.password)return;
    const match=/^\/3d\/render\/(\d{1,10})(-[a-zA-Z0-9_-]{3,150}\.(?:webp|png))$/.exec(url.pathname);
    if(match)return {id:match[1],suffix:match[2]};
  }catch{}
}
export function SelfieButton({open}){
 return <button type="button" className="selfieOpen" onClick={open} aria-label="Selfie IDs">
   <ScanFace/><span>Selfie IDs</span><small>{entries.length} previews</small><ChevronRight/>
 </button>
}
function Portrait({entry}){
 return <span className="selfieThumb" aria-hidden="true" style={{
   backgroundPositionX:(6+106*entry.x)*100/(960-48)+"%",
   backgroundPositionY:(5+58*entry.y)*100/(585-53)+"%"
 }}/>;
}
export function Selfies(){
 const [query,search]=useState(""),[selected,pick]=useState(entries[0]);
 const [raw,type]=useState(""),[link,set]=useState<ReturnType<typeof parseLink>>();
 const [error,warn]=useState(""),[failed,fail]=useState(""),[copied,mark]=useState("");
 const filter=query.trim().replace(/^#/,"");
 const rows=entries.filter(r=>r.id.includes(filter));
 const current=rows.includes(selected)?selected:rows[0];
 const index=rows.indexOf(current);
 const src=link&&current?cdn+current.id+link.suffix+"?scale=1":"";
 function choose(row){pick(row);mark("")}
 async function copy(id:string){
   try{await navigator.clipboard.writeText(id);mark(id)}
   catch{mark("manual")}
 }
 return <section className="selfieBrowser">
   <details>
     <summary>Preview with my Bitmoji</summary>
     <p>Paste your Snapchat selfie image link from cf-st.sc-cdn.net/3d/render/. Only the selected pose loads from Snapchat. The link is cleared when you close this viewer.</p>
     <form onSubmit={e=>{
       e.preventDefault();
       const next=parseLink(raw);
       if(!next){warn("Use a direct Snapchat 3D selfie image link ending in .webp or .png.");return}
       set(next);warn("");fail("");type("");search("");
       choose(entries.find(r=>r.id===next.id)||entries[0]);
     }}>
       <input aria-label="Selfie image URL" type="url" autoComplete="off" required maxLength={2048} placeholder="https://cf-st.sc-cdn.net/3d/render/…" value={raw} onChange={e=>type(e.target.value)}/>
       <button type="submit">Preview</button>
     </form>
     {error&&<p role="alert">{error}</p>}
   </details>
   {link&&<button className="selfieReset" onClick={()=>{set(undefined);fail("");warn("")}}>Linked selfie #{link.id} · Use references instead</button>}
   <div className="selfieTools">
    <label><Search size={17}/><input type="search" aria-label="Search selfie IDs" placeholder="Search selfie IDs" maxLength={12} value={query} onChange={e=>{search(e.target.value);mark("")}}/><small>{rows.length} / {entries.length}</small></label>
    {current&&<div className="selfieFocus">
      {src&&failed!==src?<img key={src} src={src} alt={"Selfie "+current.id} referrerPolicy="no-referrer" onError={()=>fail(src)}/>:<Portrait entry={current}/>}
      <div>
       <small>{!src?"Reference selfie":failed===src?"Unavailable · Reference shown":"Linked preview"}</small>
       <strong>#{current.id}</strong>
       <button onClick={()=>copy(current.id)}>{copied===current.id?<Check/>:<Copy/>}{copied===current.id?"Copied":"Copy ID"}</button>
       {copied==="manual"&&<p role="status">Select the number above to copy it.</p>}
      </div>
      <div className="selfieNav" role="group" aria-label="Browse selfies">
       <button aria-label="Previous selfie" disabled={rows.length<2} onClick={()=>choose(rows[(index+rows.length-1)%rows.length])}><ChevronLeft/></button>
       <button aria-label="Next selfie" disabled={rows.length<2} onClick={()=>choose(rows[(index+1)%rows.length])}><ChevronRight/></button>
      </div>
    </div>}
   </div>
   {!current&&<p role="status">No matching selfie IDs. <button onClick={()=>search("")}>Clear search</button></p>}
   <div className="selfieGrid">
    {rows.map(r=><button key={r.id} aria-label={"Selfie "+r.id} aria-pressed={current===r} onClick={()=>choose(r)}>
       <Portrait entry={r}/><span>{r.id}</span>
    </button>)}
   </div>
   <p>Reference images from the supplied chart. Viewing a selfie doesn’t change your account.</p>
 </section>
}
