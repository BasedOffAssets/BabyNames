"use strict";
const fs=require("node:fs"),path=require("node:path");
const {hash}=require("node:crypto");
const {PNG}=require("pngjs");
const {atomic}=require("./security");
const {mergeFit,dress}=require("./wearables");
const catalog=require("./catalog.json");
const base=require("../studio/base.json");
// A bag render can change the shirt instead. Without a reliable bag
// reference, keep this field out of scans, maintenance and discovery pages.
const parts=["hat","glasses","top","bottom","footwear","outerwear","sock","hair","outfit"];
function keys(style){
  if(!Object.hasOwn(catalog,style))return [];
  return style.endsWith("-5")?[...parts,"dress"]:[...parts];
}
// Only the bundled mannequin is sent. Never attach a user's connection or avatar.
function url(style,key,id,rotation){
  const [gender,version]=style.split("-");
  const edits=id===null?{}:key==="outfit"&&id===-1?{clothing_type:3}:key==="dress"?{top:id,bottom:id}:key==="outfit"?{outfit:id,clothing_type:3}:{[key]:id};
  const fit=mergeFit(base,edits);
  const params=new URLSearchParams({scale:1,gender,style:version,rotation,...fit});
  return "https://preview.bitmoji.com/avatar-builder-v3/preview/body?"+params;
}
function sample(bytes){
  if(bytes.length<32||bytes.readUInt32BE(0)!==0x89504e47||bytes.readUInt32BE(16)>1600||bytes.readUInt32BE(20)>1600)
    throw Error("Unsupported preview image. Nothing added.");
  const {width,height,data}=PNG.sync.read(bytes);
  if(width<64||height<64)throw Error("Preview too small.");
  const step=Math.max(1,Math.ceil(height/480));
  const pixels=new Uint8Array(Math.ceil(width/step)*Math.ceil(height/step)*4);
  let ink=0,offset=0;
  for(let y=0;y<height;y+=step)for(let x=0;x<width;x+=step){
    const i=4*(y*width+x),a=data[i+3]/255;
    if(a>.5)ink++;
    pixels[offset++]=data[i]*a;pixels[offset++]=data[i+1]*a;
    pixels[offset++]=data[i+2]*a;pixels[offset++]=data[i+3];
  }
  if(ink<80||ink>=pixels.length*.249)return null;
  return {width,height,data:pixels};
}
// Require a cluster of high contrast pixels at the item's location.
// Tiny lighting and antialiasing differences alone are not equipment.
function visible(a,b,key){
  if(!distinct(a,b))return false;
  const step=Math.max(1,Math.ceil(a.height/480));
  const w=Math.ceil(a.width/step),h=Math.ceil(a.height/step);
  const [top,bottom]=({
    hat:[0,.28],glasses:[.09,.34],hair:[0,.39],footwear:[.72,1],sock:[.61,1],
    top:[.25,.67],bottom:[.43,.93],outerwear:[.24,.72],
    outfit:[.23,.95],dress:[.26,.92]
  })[key]||[0,1];
  // Large garments need more than a small patch at a cuff or a shoe.
  const threshold=key==="hat"?90:["outfit","dress"].includes(key)?Math.max(90,Math.ceil(w*h*.004)):38;
  let strong=0,adjacent=0;
  for(let y=Math.floor(top*h);y<Math.floor(bottom*h);y++){
    let streak=0;
    for(let x=Math.floor(.12*w);x<Math.ceil(.88*w);x++){
      const i=(y*w+x)*4;
      let diff=0;
      for(let j=i;j<i+4;j++)diff+=Math.abs(a.data[j]-b.data[j]);
      if(diff>112){
        strong++;if(++streak>=3)adjacent++;
        if(strong>=threshold&&adjacent>=threshold/4)return true;
      }else streak=0;
    }
  }
  return false;
}
function distinct(a,b){
  if(!a||!b||a.width!==b.width||a.height!==b.height)return false;
  let count=0;
  for(let i=0;i<a.data.length;i+=4){
    let diff=0;
    for(let j=i;j<i+4;j++)diff+=Math.abs(a.data[j]-b.data[j]);
    if(diff>56)count++;
  }
  return count>=8 && count<a.data.length*.15;
}
async function render(address){
  const res=await fetch(address,{redirect:"error",signal:AbortSignal.timeout(8500),headers:{Accept:"image/png"}});
  if([400,404,422].includes(res.status)){await res.body?.cancel();return null}
  if(!res.ok){
    await res.body?.cancel();
    const e=Error("Preview service paused ("+res.status+"). Try later.");
    if(res.status===429||res.status>=500){
      const delay=res.headers.get("retry-after");
      e.status=res.status;
      e.retry=Math.max(60,Number(delay)||(Date.parse(delay)-Date.now())/1000||60);
    }
    throw e;
  }
  const chunks=[];
  let length=0;
  for await(const chunk of res.body){
    if((length+=chunk.length)>3000000)throw Error("Preview too large.");
    chunks.push(chunk);
  }
  const decoded=sample(Buffer.concat(chunks));
  if(!decoded)throw Error("Unsupported preview content. Check the service.");
  return decoded;
}
function create(root=process.env.DATA_DIR||"/data",preview=render,interval=800){
  let index,busy=0,after=0,cooldown=0,reviewing=false;
  const store=()=>index??=require("./discoveries").open(root);
  const cooldownFile=path.join(root,"preview-cooldown.json");
  // A background retry must not immediately reclaim the first available
  // preview after a shared cooldown, including across service restarts.
  const reviewAfter=()=>cooldown?cooldown+15*60000:0;
  const reasons=["rate","service","network"];
  const stages=["reference","item","comparison"];
  let reason="",source="",blocked=false,stage="",status=0;
  const safeStatus=n=>Number.isInteger(n)&&n>=400&&n<=599?n:0;
  try{
    const saved=JSON.parse(fs.readFileSync(cooldownFile,"utf8"));
    cooldown=saved.until;
    if(stages.includes(saved.stage))stage=saved.stage;
    status=safeStatus(saved.status);
    if(reasons.includes(saved.reason))reason=saved.reason;
    if(["review","test"].includes(saved.source))source=saved.source;
    if(!Number.isSafeInteger(cooldown)||cooldown<0)throw Error();
  }catch(e){if(e.code!=="ENOENT")blocked=true}
  function hold(seconds,kind,review,error){
    const until=Date.now()+Math.ceil(seconds*1000);
    if(until<=cooldown)return;
    cooldown=until;
    reason=kind;source=review?"review":"test";
    stage=stages.includes(error?.previewStage)?error.previewStage:"";
    status=safeStatus(error?.status);
    // Never log the URL, avatar, item ID or provider response body.
    if(stage)console.warn("Locker preview failure",stage,status||kind);
    try{atomic(cooldownFile,{until,reason,source,stage,status})}catch{blocked=true}
  }
  function ready(){
    try{store().health("");return true}
    catch{return false}
  }
  function health(style){
    try{const info=store().health(style);return {...info,blocked:blocked||info.corrupt,cooldown,reason,source,stage,status,reviewAfter:reviewAfter(),reviewing,serverNow:Date.now()}}
    catch{return {blocked:true,cooldown}}
  }
  function pending(style){
    return store().pending(style).filter(r=>keys(style).includes(r.key))
      .sort((a,b)=>Number(b.key==="outfit")-Number(a.key==="outfit"));
  }
  const controls=new Map();
  const items=style=>store().all(style).items;
  const dates=style=>store().all(style).dates;
  const active=(style,key,id)=>key!=="bag"&&!!store().get(style,key,id)?.visible;
  function lookup(style,id){
    const matches=[];
    for(const key of keys(style)){
      const row=store().get(style,key,id);
      if(row?.visible)matches.push({key,id,at:row.found});
    }
    const prior=store().recoveredShirt(style,id);
    if(prior)matches.push({key:"top",id,at:prior.found,recovered:true});
    return matches;
  }
  function named(style,tags){
    const matches=[];
    for(const t of tags){
      const [key,value]=t.split(":"),id=Number(value);
      const row=store().get(style,key,id);
      if(row?.visible)matches.push({key,id,at:row.found});
      else if(key==="top"){
        const prior=store().recoveredShirt(style,id);
        if(prior)matches.push({key,id,at:prior.found,recovered:true});
      }
    }
    return matches;
  }
  function firstPage(style){
    const itemFinds={},foundAt={},findCursors={},recoveredShirts={};
    for(const key of keys(style)){
      const {ids,dates,cursor,recovered}=store().page(style,key);
      for(const id of recovered||[])recoveredShirts[id]=true;
      if(ids.length)itemFinds[key]=ids;
      if(cursor)findCursors[key]=cursor;
      Object.assign(foundAt,dates);
    }
    return {itemFinds,foundAt,findCursors,recoveredShirts};
  }
  // Only background jobs reuse a recent visual comparison. Manual tests stay fresh.
  const misses=new Map();
  function recent(style,key,id){
    const tag=style+":"+key+":"+id;
    if(misses.get(tag)>Date.now())return true;
    misses.delete(tag);
    return false;
  }
  async function check(form,allowed){
    const style=form.get("style"),k=form.get("key"),raw=form.get("id"),id=Number(raw);
    if(!allowed()||!keys(style).includes(k)||!/^\d{1,10}$/.test(raw)||id>16777215)
      return {error:"Choose a supported category and ID."};
    if(index?.corrupt)return {error:"Catalogue integrity check failed."};
    if(blocked)return {error:"Check cooldown storage before continuing."};
    if(busy>=(reviewing?4:3))return {error:"Another test is running."};
    if(cooldown>Date.now())return {retry:cooldown,error:"Preview cooling down. Try later."};
    const tag=style+":"+k+":"+id;
    const review=form.get("review")==="yes";
    function miss(candidate,reason){
      if(!candidate||reason==="no-control"||reason==="partial"||reason==="dimensions")return {status:"miss",classification:"inconclusive",reason};
      if(candidate&&allowed()){
        if(store().get(style,k,id))store().set(style,k,id,"invalid");
        if(misses.size>=4096)misses.delete(misses.keys().next().value);
        misses.set(tag,Date.now()+300000);
      }
      return {status:"miss",classification:"invalid",reason};
    }
    misses.delete(tag);
    busy++;
    async function image(key,n,angle,cache=false){
      const address=url(style,key,n,angle);
      if(cache && controls.has(address)){
        const entry=controls.get(address);
        if(entry.until>Date.now())return entry.pending;
        controls.delete(address);
      }
      // Reserve a start time before yielding so slow renders can overlap
      // without exceeding the site-wide request rate.
      async function load(){
        const at=Math.max(after,Date.now());
        after=at+interval;
        if(at>Date.now())await new Promise(r=>setTimeout(r,at-Date.now()));
        if(!allowed())throw Error("Session ended.");
        if(cooldown>Date.now())throw Error("Preview cooling down. Try later.");
        try{return await preview(address)}
        catch(error){
          if(error instanceof Error&&Object.isExtensible(error))
            error.previewStage=n===null?"reference":cache||key!==k?"comparison":"item";
          throw error;
        }
      }
      if(!cache)return load();
      if(controls.size>=80)controls.delete(controls.keys().next().value);
      const pending=load();
      controls.set(address,{pending,until:Date.now()+900000});
      try{
        const value=await pending;
        if(n===null&&!value)controls.delete(address);
        return value;
      }catch(e){controls.delete(address);throw e}
    }
    try{
      const stored=store().get(style,k,id);
      if(review&&!stored)return {error:"Only saved discoveries can be reviewed."};
      if(!review&&(stored?.visible||catalog[style][k]?.includes(id)||k==="dress"&&id===dress))return {status:"known"};
      let front;
      for(const angle of [0,1]){
        const plain=await image(k,null,angle,true);
        if(!plain)throw Error("Could not load the reference avatar.");
        const candidate=await image(k,id,angle);
        if(!candidate)return miss(null,"missing");
        if(!angle)front=candidate;
        if(candidate.width!==plain.width||candidate.height!==plain.height)return miss(candidate,"dimensions");
        if(!visible(candidate,plain,k))return miss(candidate,angle?"partial":"unchanged");
        const fallback=await image(k,2147483647,angle,true);
        // Some renderer versions reject nonexistent IDs with HTTP 400.
        // Others return a default avatar which must not become a discovery.
        if(fallback&&(fallback.width!==candidate.width||fallback.height!==candidate.height))return miss(candidate,"dimensions");
        if(fallback&&!visible(candidate,fallback,k))return miss(candidate,angle?"partial":"fallback");
        // An out-of-range sentinel can return 400 even when a smaller invalid
        // ID renders a default item. Compare a second, in-range control too.
        let comparable=!!fallback;
        const controlsToTry=k==="outfit"?[-1,16777214]:[16777214];
        for(const n of controlsToTry){
          const control=await image(k,id===n?16777213:n,angle,true);
          if(!control)continue;
          comparable=true;
          if(control.width!==candidate.width||control.height!==candidate.height)return miss(candidate,"dimensions");
          if(!visible(candidate,control,k))return miss(candidate,angle?"partial":"default");
        }
        if(k==="outfit"){
          // The other avatar's outfit IDs can all produce the same grey sweats.
          // Require two different cross-style examples to agree before using them.
          const other=catalog[(style[0]==="1"?"2":"1")+style.slice(1)]?.outfit||[];
          const probes=other.filter(n=>n>0&&n!==id&&!catalog[style].outfit?.includes(n));
          if(probes.length>1){
            const a=await image(k,probes[0],angle,true);
            if(a&&a.width===candidate.width&&a.height===candidate.height){
              const b=await image(k,probes.at(-1),angle,true);
              if(b&&b.width===a.width&&b.height===a.height&&!visible(a,b,k)){
                comparable=true;
                if(!visible(candidate,a,k)&&!visible(candidate,b,k))
                  return miss(candidate,angle?"partial":"style-default");
              }
            }
          }
          if(!comparable)return miss(candidate,"no-control");
        }
        if(k==="dress"){
          for(const part of ["top","bottom"]){
            const single=await image(part,id,angle);
            if(single&&(single.width!==candidate.width||single.height!==candidate.height))return miss(candidate,"dimensions");
            if(single&&!distinct(candidate,single))return miss(candidate,"single");
          }
        }
      }
      if(!allowed())return {error:"Session ended."};
      if(!stored&&active(style,k,id))return {status:"known"};
      // Reuse the existing sampled front pixels. Group comparisons run on an idle snapshot.
      const fingerprint=front.width+"x"+front.height+":"+hash("sha256",front.data,"hex").slice(0,32);
      const at=store().set(style,k,id,"verified",Date.now(),fingerprint);
      return {status:"found",classification:"verified",at};
    }catch(e){
      if(e.retry)hold(e.retry,e.status===429?"rate":"service",review,e);
      else if(e.name==="TimeoutError"||e.name==="AbortError"||e.message==="fetch failed")hold(60,"network",review,e);
      return {retry:cooldown>Date.now()?cooldown:0,error:/^(Preview |Unsupported preview|Session ended|Could not load)/.test(e.message)?e.message:"Preview or storage unavailable. Retry this ID."};
    }finally{busy--}
  }
  function recentMisses(style){
    const now=Date.now(),prefix=style+":";
    return Object.fromEntries([...misses].filter(([tag,until])=>tag.startsWith(prefix)&&until>now).slice(-200).map(([tag,until])=>[tag.slice(prefix.length),until]));
  }
  // A single pass per process, sharing the scanner's pacing and backoff.
  // No user avatar or connection is sent. Leave uncertain entries for later.
  function snapshots(idle){
    const copies=setInterval(()=>{if(index&&!busy&&idle())void index.snapshot(idle)},60000);
    copies.unref();
    return ()=>clearInterval(copies);
  }
  function maintain(idle,initialDelay=20000){
    // Walk the pending index in small batches. An inconclusive result is
    // revisited only on a later pass, never in a tight retry loop.
    let stopped=false,timer,afterSeq=0;
    const queue=[];
    const groups=Object.keys(catalog).flatMap(style=>keys(style).map(key=>({style,key})))
      .sort((a,b)=>Number(a.key==="outfit")-Number(b.key==="outfit"));
    function refill(){
      while(!queue.length&&groups.length){
        const {style,key}=groups.at(-1);
        const rows=store().reviewBatch(style,key,afterSeq);
        if(!rows.length){groups.pop();afterSeq=0;continue}
        afterSeq=rows.at(-1).seq;
        for(const {id} of rows.reverse())queue.push({style,key,id});
      }
      return queue.length;
    }
    function later(delay){if(!stopped){timer=setTimeout(step,delay);timer.unref()}}
    async function step(){
      if(stopped||blocked||index?.corrupt)return;
      try{
        if(!idle()||busy||reviewAfter()>Date.now())return later(30000);
        while(refill()){
          const row=queue.at(-1);
          if(store().get(row.style,row.key,row.id)?.decision){queue.pop();continue}
          reviewing=true;
          const result=await check(new URLSearchParams({...row,review:"yes"}),()=>!stopped&&idle());
          if(!result.error&&idle())queue.pop();
          else if(!result.retry&&idle()&&result.error!=="Session ended.")queue.pop();
          return later(result.error?60000:3200);
        }
      }catch{console.warn("Discovery review paused.");later(60000)}
      finally{reviewing=false}
    }
    later(initialDelay);
    return ()=>{stopped=true;clearTimeout(timer)};
  }
  return {ready,snapshots,maintain,pending,dates,items,active,lookup,named,firstPage,page:(style,key,before)=>key==="bag"?{ids:[],dates:{},cursor:null}:store().page(style,key,before),close:()=>index?.close(),keys,check,recent,recentMisses,health,deadline:()=>cooldown};
}
module.exports={create,sample,distinct,visible,url};
