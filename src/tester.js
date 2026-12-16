"use strict";
const fs=require("node:fs"),path=require("node:path");
const {PNG}=require("pngjs");
const {atomic}=require("./security");
const {mergeFit,dress}=require("./wearables");
const catalog=require("./catalog.json");
const base=require("../studio/base.json");
const parts=["hat","glasses","top","bottom","footwear","outerwear","sock","bag","hair","outfit","necklace","watch","bracelet","ring","belt","accessory"];
function keys(style){
  if(!Object.hasOwn(catalog,style))return [];
  return [...new Set([...parts,...(style.endsWith("-5")?["dress"]:[]),
    ...Object.keys(catalog[style]).filter(k=>!k.includes("tone")&&!/earring|ring_|clothing_type|is_tucked/.test(k))])];
}
// Only the bundled mannequin is sent. Never attach a user's connection or avatar.
function url(style,key,id,rotation){
  const [gender,version]=style.split("-");
  const edits=id===null?{}:key==="dress"?{top:id,bottom:id}:key==="outfit"?{outfit:id,clothing_type:3}:{[key]:id};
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
    top:[.25,.67],bottom:[.43,.93],outerwear:[.24,.72],belt:[.39,.68],
    necklace:[.22,.52],bag:[.21,.85],outfit:[.23,.95],dress:[.26,.92]
  })[key]||[0,1];
  const small=/^(eye|ear|face|nose|cheek|mouth|brow|ring|watch|bracelet|beard|jaw|tongue)/.test(key);
  const threshold=small?8:key==="hat"?90:38;
  let strong=0,adjacent=0;
  for(let y=Math.floor(top*h);y<Math.floor(bottom*h);y++){
    let streak=0;
    for(let x=Math.floor(.12*w);x<Math.ceil(.88*w);x++){
      const i=(y*w+x)*4;
      let diff=0;
      for(let j=i;j<i+4;j++)diff+=Math.abs(a.data[j]-b.data[j]);
      if(diff>(small?64:112)){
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
  return sample(Buffer.concat(chunks));
}
function create(root=process.env.DATA_DIR||"/data",preview=render,interval=800){
  const file=path.join(root,"item-finds.json");
  let data,busy=0,after=0,cooldown=0;
  const controls=new Map();
  function items(style){
    if(!data){
      try{data=JSON.parse(fs.readFileSync(file,"utf8"))}
      catch(e){if(e.code!=="ENOENT")throw e;data={}}
    }
    // Retire a confirmed empty preview from earlier tester results only.
    const row=data[style]||{};
    if(style.endsWith("-5")&&row.hat?.includes(2009))return {...row,hat:row.hat.filter(id=>id!==2009)};
    return row;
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
    if(busy>=3)return {error:"Another test is running."};
    if(cooldown>Date.now())return {retry:cooldown,error:"Preview cooling down. Try later."};
    const tag=style+":"+k+":"+id;
    function miss(candidate){
      if(candidate&&allowed()){
        if(misses.size>=4096)misses.delete(misses.keys().next().value);
        misses.set(tag,Date.now()+300000);
      }
      return {status:"miss"};
    }
    misses.delete(tag);
    busy++;
    async function image(key,n,angle,cache=false){
      const address=url(style,key,n,angle);
      if(cache && controls.has(address))return controls.get(address);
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
      controls.set(address,pending);
      try{
        const value=await pending;
        if(n===null&&!value)controls.delete(address);
        return value;
      }catch(e){controls.delete(address);throw e}
    }
    try{
      let rows=items(style);
      if(rows[k]?.includes(id)||catalog[style][k]?.includes(id)||k==="dress"&&id===dress)return {status:"known"};
      for(const angle of [0,1]){
        const plain=await image(k,null,angle,true);
        if(!plain)throw Error("Could not load the reference avatar.");
        const candidate=await image(k,id,angle);
        if(!visible(candidate,plain,k))return miss(candidate);
        const fallback=await image(k,2147483647,angle,true);
        // Some renderer versions reject nonexistent IDs with HTTP 400.
        // Others return a default avatar which must not become a discovery.
        if(fallback&&!visible(candidate,fallback,k))return miss(candidate);
        if(k==="dress"){
          for(const part of ["top","bottom"]){
            const single=await image(part,id,angle);
            if(single&&!distinct(candidate,single))return miss(candidate);
          }
        }
      }
      if(!allowed())return {error:"Session ended."};
      rows=items(style);
      if(rows[k]?.includes(id))return {status:"known"};
      if(Object.values(rows).flat().length>=5000)return {error:"Review the catalogue before adding more items."};
      const next={...data,[style]:{...rows,[k]:[id,...(rows[k]||[])]}};
      atomic(file,next);
      data=next;
      return {status:"found"};
    }catch(e){
      if(e.retry)cooldown=Math.max(cooldown,Date.now()+e.retry*1000);
      return {retry:cooldown>Date.now()?cooldown:0,error:/^(Preview |Unsupported preview|Session ended|Could not load)/.test(e.message)?e.message:"Preview or storage unavailable. Retry this ID."};
    }finally{busy--}
  }
  return {items,keys,check,recent};
}
module.exports={create,sample,distinct,visible,url};
