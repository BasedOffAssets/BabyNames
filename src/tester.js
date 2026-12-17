"use strict";
const fs=require("node:fs"),path=require("node:path");
const {PNG}=require("pngjs");
const {atomic}=require("./security");
const {mergeFit,dress}=require("./wearables");
const catalog=require("./catalog.json");
const base=require("../studio/base.json");
// Match the wardrobe tabs. Renderer fields are not necessarily testable clothing.
const parts=["hat","glasses","top","bottom","footwear","outerwear","sock","bag","hair","outfit"];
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
    bag:[.21,.85],outfit:[.23,.95],dress:[.26,.92]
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
  const file=path.join(root,"item-finds.json");
  const timeFile=path.join(root,"discovery-times.json");
  let times={};
  try{times=JSON.parse(fs.readFileSync(timeFile,"utf8"))||{}}catch(e){if(e.code!=="ENOENT")console.warn("Discovery dates unavailable")}
  const dates=style=>times[style]||{};
  let data,busy=0,after=0,cooldown=0,reviewing=false;
  const cooldownFile=path.join(root,"preview-cooldown.json");
  let blocked=false,recovered=false;
  try{
    cooldown=JSON.parse(fs.readFileSync(cooldownFile,"utf8")).until;
    if(!Number.isSafeInteger(cooldown)||cooldown<0)throw Error();
  }catch(e){if(e.code!=="ENOENT")blocked=true}
  function hold(seconds){
    const until=Date.now()+Math.ceil(seconds*1000);
    if(until<=cooldown)return;
    cooldown=until;
    try{atomic(cooldownFile,{until})}catch{blocked=true}
  }
  function catalogue(name){
    const state=JSON.parse(fs.readFileSync(name,"utf8"));
    if(!state||typeof state!=="object"||Array.isArray(state))throw Error("Invalid catalogue");
    for(const [style,rows] of Object.entries(state)){
      if(!/^\d+-\d+$/.test(style)||!rows||typeof rows!=="object"||Array.isArray(rows))throw Error("Invalid catalogue");
      for(const [key,ids] of Object.entries(rows)){
        if(!/^[a-z][a-z0-9_]*$/.test(key)||!Array.isArray(ids)||ids.some(n=>!Number.isSafeInteger(n)||n<0))throw Error("Invalid catalogue");
        rows[key]=[...new Set(ids)];
      }
    }
    return state;
  }
  function health(style){
    try{return {count:Object.values(items(style)).flat().length,limit:5000,pending:pending(style).length,recovered,blocked,cooldown}}
    catch{return {blocked:true,cooldown}}
  }
  // Only generated discoveries are subject to review. Keep original IDs on disk
  // so a renderer change or an interrupted check cannot destroy the old index.
  const reviewFile=path.join(root,"finds-review-v2.json");
  let verdicts={};
  try{verdicts=JSON.parse(fs.readFileSync(reviewFile,"utf8"))||{}}
  catch(e){if(e.code!=="ENOENT")blocked=true}
  function record(tag,value){
    const next={...verdicts,[tag]:value};
    atomic(reviewFile,next);
    verdicts=next;
  }
  function pending(style){
    if(!data)items(style);
    return Object.entries(data[style]||{}).filter(([k])=>keys(style).includes(k)).flatMap(([key,ids])=>
      ids.filter(id=>!verdicts[style+":"+key+":"+id]).map(id=>({key,id}))).sort((a,b)=>Number(b.key==="outfit")-Number(a.key==="outfit"));
  }
  const controls=new Map();
  function items(style){
    if(!data){
      try{data=catalogue(file)}
      catch(e){
        try{data=catalogue(file+".bak");recovered=true}
        catch(other){if(e.code==="ENOENT"&&other.code==="ENOENT")data={};else throw e}
      }
    }
    // Retire a confirmed empty preview from earlier tester results only.
    const row=data[style]||{};
    return Object.fromEntries(Object.entries(row).map(([k,ids])=>[k,ids.filter(id=>{
      if(k==="hat"&&id===2009&&style.endsWith("-5"))return false;
      const decision=verdicts[style+":"+k+":"+id];
      return decision!=="invalid" && (k!=="outfit"||decision==="verified");
    })]));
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
    if(!allowed()||!keys(style).includes(k)||!/^\d{1,10}$/.test(raw)||id>(k==="bag"?2147483647:16777215))
      return {error:"Choose a supported category and ID."};
    if(blocked)return {error:"Check cooldown storage before continuing."};
    if(busy>=(reviewing?4:3))return {error:"Another test is running."};
    if(cooldown>Date.now())return {retry:cooldown,error:"Preview cooling down. Try later."};
    const tag=style+":"+k+":"+id;
    const review=form.get("review")==="yes";
    function miss(candidate,reason){
      if(!candidate||reason==="no-control"||reason==="partial"||reason==="dimensions")return {status:"miss",classification:"inconclusive",reason};
      if(candidate&&allowed()){
        if(data[style]?.[k]?.includes(id))record(tag,"invalid");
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
        return preview(address);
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
      let rows=items(style);
      const stored=data[style]?.[k]?.includes(id);
      if(review&&!stored)return {error:"Only saved discoveries can be reviewed."};
      if(!review&&(rows[k]?.includes(id)||catalog[style][k]?.includes(id)||k==="dress"&&id===dress))return {status:"known"};
      for(const angle of [0,1]){
        const plain=await image(k,null,angle,true);
        if(!plain)throw Error("Could not load the reference avatar.");
        const candidate=await image(k,id,angle);
        if(!candidate)return miss(null,"missing");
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
      rows=items(style);
      if(stored){
        record(tag,"verified");
        return {status:"found",classification:"verified",at:dates(style)[k+":"+id]};
      }
      if(rows[k]?.includes(id))return {status:"known"};
      if(Object.values(rows).flat().length>=5000)return {error:"Review the catalogue before adding more items."};
      const original=data[style]||{};
      const next={...data,[style]:{...original,[k]:[id,...(original[k]||[])]}};
      if(!recovered&&!fs.existsSync(file+".bak")&&fs.existsSync(file))atomic(file+".bak",data);
      record(tag,"verified");
      atomic(file,next);
      data=next;
      try{atomic(file+".bak",next);recovered=false}catch{recovered=true}
      const at=Date.now();
      try{
        times[style]={...dates(style),[k+":"+id]:at};
        atomic(timeFile,times);
      }catch{console.warn("Discovery date could not be saved")}
      return {status:"found",classification:"verified",at};
    }catch(e){
      if(e.retry)hold(e.retry);
      else if(e.name==="TimeoutError"||e.name==="AbortError"||e.message==="fetch failed")hold(60);
      return {retry:cooldown>Date.now()?cooldown:0,error:/^(Preview |Unsupported preview|Session ended|Could not load)/.test(e.message)?e.message:"Preview or storage unavailable. Retry this ID."};
    }finally{busy--}
  }
  function recentMisses(style){
    const now=Date.now(),prefix=style+":";
    return Object.fromEntries([...misses].filter(([tag,until])=>tag.startsWith(prefix)&&until>now).slice(-200).map(([tag,until])=>[tag.slice(prefix.length),until]));
  }
  // A single pass per process, sharing the scanner's pacing and backoff.
  // No user avatar or connection is sent. Leave uncertain entries for later.
  function maintain(idle,initialDelay=20000){
    let stopped=false,timer,queue;
    function later(delay){if(!stopped){timer=setTimeout(step,delay);timer.unref()}}
    async function step(){
      if(stopped||blocked)return;
      try{
        if(!idle()||busy||cooldown>Date.now())return later(30000);
        queue??=Object.keys(catalog).flatMap(style=>pending(style).map(x=>({...x,style})))
          .sort((a,b)=>Number(a.key==="outfit")-Number(b.key==="outfit"));
        while(queue.length){
          const row=queue.at(-1);
          if(verdicts[row.style+":"+row.key+":"+row.id]){queue.pop();continue}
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
  return {maintain,pending,dates,items,keys,check,recent,recentMisses,health,deadline:()=>cooldown};
}
module.exports={create,sample,distinct,visible,url};
