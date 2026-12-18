'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const sec=require('./security');
const {directory,run:inProfile}=require('./profiles');
const filename=()=>path.join(directory(),'wardrobe-history.json');
const purpose='cosmetic-history-v1';
function read(){
  try{return sec.unseal(JSON.parse(fs.readFileSync(filename(),'utf8')),purpose);}
  catch(err){if(err.code==='ENOENT')return {entries:[],events:[]};throw err;}
}
function write(state){sec.atomic(filename(),sec.seal(state,purpose));}
function note(state,action){
  state.events.unshift({time:Date.now(),action});
  state.events.length=Math.min(state.events.length,250);
}
function audit(action){
  try{const state=read();note(state,action);write(state);}
  catch{console.error('Local event history unavailable');}
}
function snapshot(avatar,source){
  const state=read();
  const values=Object.fromEntries(Object.entries(avatar.option_ids).filter(([key,id])=>
    /^[a-z][a-z0-9_]{0,55}$/.test(key) && !/token|cookie|password|secret|session|email|owner|auth|user_id|avatar_id/.test(key) &&
    !['constructor','prototype','gender','style','scale','rotation'].includes(key) && Number.isSafeInteger(id)&&id>=-1));
  if(!Object.keys(values).length)throw Error('No cosmetics available');
  const entry={id:crypto.randomUUID(),time:Date.now(),source,style:avatar.gender+'-'+avatar.style,values,pinned:false};
  state.entries.unshift(entry);
  let count=0;
  state.entries=state.entries.filter(row=>row.pinned||++count<=60);
  note(state,source+' snapshot');
  write(state);
  return entry.id;
}
function pin(id,on){
  const state=read(),entry=state.entries.find(r=>r.id===id);
  if(!entry)return false;
  if(on&&!entry.pinned&&state.entries.filter(r=>r.pinned).length>=60)return false;
  entry.pinned=on;write(state);return true;
}
// Rotate only local catalogue files. No credentials or browser storage.
function checkpoint(force=false){
  const now=new Date();
  const target=path.join(directory(),'collection-day-'+now.getUTCDay()+'.json');
  if(force!==true&&fs.existsSync(target)&&fs.statSync(target).mtime.toISOString().slice(0,10)===now.toISOString().slice(0,10))return;
  const data={};
  for(const name of ['studio-collection.json','looks.json','seen-ids.json','wardrobe-history.json']){
    const file=path.join(directory(),name);
    if(fs.existsSync(file))data[name]=JSON.parse(fs.readFileSync(file,'utf8'));
  }
  if(Object.keys(data).length){
    sec.atomic(target,sec.seal(data,'catalogue-checkpoint'));
    const restored=sec.unseal(JSON.parse(fs.readFileSync(target,'utf8')),'catalogue-checkpoint');
    if(JSON.stringify(restored)!==JSON.stringify(data))throw Error('Checkpoint verification failed');
    if(process.env.LOCKER_MIRROR_DIR){
      const folder=path.join(process.env.LOCKER_MIRROR_DIR,crypto.createHash('sha256').update(directory()).digest('hex'));
      fs.mkdirSync(folder,{recursive:true,mode:0o700});
      const copy=path.join(folder,path.basename(target));
      sec.atomic(copy,sec.seal(data,'catalogue-checkpoint'));
      if(JSON.stringify(sec.unseal(JSON.parse(fs.readFileSync(copy,'utf8')),'catalogue-checkpoint'))!==JSON.stringify(data))throw Error('Mirror verification failed');
    }
  }
}
function schedule(server, accounts=()=>[]){
  const run=()=>{
    for(const key of ['main', ...accounts()]){
      try{inProfile(key,checkpoint);}catch{console.error('Collection checkpoint unavailable.');}
    }
  };
  const first=setTimeout(run,20000),timer=setInterval(run,6*3600000);
  first.unref();timer.unref();
  server.once('close',()=>{clearTimeout(first);clearInterval(timer);});
}
function report(){
  const history=read();
  history.storage=Object.fromEntries(['wardrobe-history.json','looks.json','seen-ids.json'].map(name=>{
    try{return [name,fs.statSync(path.join(directory(),name)).size];}catch{return [name,0];}
  }));
  history.checkpoints=[];
  for(let n=0;n<7;n++){
    const file=path.join(directory(),'collection-day-'+n+'.json');
    if(fs.existsSync(file)){
      const stat=fs.statSync(file);
      history.checkpoints.push(stat.mtimeMs);
      history.storage['day'+n]=stat.size;
    }
  }
  history.uptime=Math.round(process.uptime());
  return history;
}
let busy=false;
async function change(token,changes,source,stillCurrent,api){
  if(busy)throw Error('Another change is in progress');
  busy=true;
  try{
    const avatar=await api.fetchAvatar(token);
    if(!stillCurrent())throw Error('Account changed');
    try{snapshot(avatar,source);}catch{throw Object.assign(Error('Backup unavailable'),{backup:true});}
    const {mergeFit,activeFit}=require("./wearables");
    const payload={...avatar,option_ids:mergeFit(activeFit(avatar.option_ids),changes)};
    const result=await api.saveAvatar(payload,token);
    // A successful POST can be followed by an optimistic echo or a stale read.
    // Only retry reads. Never replay a write, including after a timeout.
    let current, previous, missed;
    const wait=api.wait || (ms=>new Promise(resolve=>setTimeout(resolve,ms)));
    for(const delay of [950,1800,2400]){
      await wait(delay);
      if(!stillCurrent())throw Error('Account changed');
      current=await api.fetchAvatar(token);
      if(!stillCurrent())throw Error('Account changed');
      if(current.style!==avatar.style || current.gender!==avatar.gender)
        throw Error('Avatar changed');
      const values=activeFit(current.option_ids);
      if(!values || !Object.keys(values).length)throw Error('Empty avatar');
      // Do not interpret a truncated response as successful removal.
      for(const key of ["hair","skin_tone","eye","body"]){
        if(avatar.option_ids[key]>=0 && changes[key]===undefined && values[key]==null)
          throw Error("Incomplete avatar");
      }
      missed=Object.entries(api.expected || changes)
        .filter(([k,v])=>{
          // Defaults may be omitted or returned as real RGB values.
          if(v===-1 && /^(top|bottom|sock|footwear|outerwear)_tone\d+$/.test(k))
            return values[k]!=null && values[k]!==-1 && values[k]===avatar.option_ids[k];
          return values[k]!==v && !(v===-1 && values[k]==null);
        })
        .map(([k,v])=>k+" (wanted "+v+", now "+(values[k]??"absent")+")");
      // The service may choose its own colours on reset. Require those
      // values to settle too, even when both differ from the old override.
      const signature=JSON.stringify(Object.keys(api.expected||changes).map(k=>values[k]??null));
      if(!missed.length && previous===signature){
        audit(source+' · confirmed update');
        return {result,after:values,current,missed};
      }
      previous=missed.length?null:signature;
    }
    audit(source+' · update not confirmed');
    return {result,after:current.option_ids,current,missed:missed.length?missed:["inconsistent readback"]};
  }catch(err){audit(source+' · update not confirmed');throw err;}
  finally{busy=false;}
}
module.exports={events:()=>read().events,checkpoint,schedule,snapshot,pin,report,change,audit};
