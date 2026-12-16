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
  const pixels=[];
  const step=Math.max(1,Math.ceil(height/480));
  let ink=0;
  for(let y=0;y<height;y+=step)for(let x=0;x<width;x+=step){
    const i=4*(y*width+x),a=data[i+3]/255;
    if(a>.5)ink++;
    pixels.push(data[i]*a,data[i+1]*a,data[i+2]*a,data[i+3]);
  }
  if(ink<80||ink>=pixels.length*.249)return null;
  return {width,height,data:Uint8Array.from(pixels)};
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
    e.retry=Math.max(60,Number(res.headers.get("retry-after"))||60);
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
    return data[style]||{};
  }
  async function check(form,allowed){
    const style=form.get("style"),k=form.get("key"),raw=form.get("id"),id=Number(raw);
    if(!allowed()||!keys(style).includes(k)||!/^\d{1,10}$/.test(raw)||id>(k==="bag"?2147483647:16777215))
      return {error:"Choose a supported category and ID."};
    if(busy>=3)return {error:"Another test is running."};
    if(cooldown>Date.now())return {error:"Preview cooling down. Try later."};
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
        if(!distinct(candidate,plain))return {status:"miss"};
        const fallback=await image(k,2147483647,angle,true);
        // Some renderer versions reject nonexistent IDs with HTTP 400.
        // Others return a default avatar which must not become a discovery.
        if(fallback&&!distinct(candidate,fallback))return {status:"miss"};
        if(k==="dress"){
          for(const part of ["top","bottom"]){
            const single=await image(part,id,angle);
            if(single&&!distinct(candidate,single))return {status:"miss"};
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
      return {error:/^(Preview |Unsupported preview|Session ended|Could not load)/.test(e.message)?e.message:"Preview or storage unavailable. Retry this ID."};
    }finally{busy--}
  }
  return {items,keys,check};
}
module.exports={create,sample,distinct,url};
