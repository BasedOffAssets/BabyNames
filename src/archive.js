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
  // Keep the pre-cycle restore point without evicting outfit history
  // every minute. Any intervening change to other fields gets a new backup.
  const previous=state.entries[0];
  if(source==="RGB eyes"&&previous?.source===source&&previous.style===avatar.gender+"-"+avatar.style&&
     Date.now()-previous.time<3600000&&
     [...new Set([...Object.keys(values),...Object.keys(previous.values)])].every(k=>
       k==="pupil_tone"||previous.values[k]===values[k]))return previous.id;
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
  for(const name of ['studio-collection.json','looks.json','seen-ids.json','wardrobe-history.json','display-preferences.json']){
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
    const payload={...avatar,option_ids:require("./wearables").mergeFit(avatar.option_ids,changes)};
    const result=await api.saveAvatar(payload,token);
    await new Promise(resolve=>setTimeout(resolve,1500));
    const after=(await api.fetchAvatar(token)).option_ids;
    const missed=Object.keys(changes).filter(k=>after[k]!==changes[k]&&!(changes[k]===-1&&after[k]==null));
    audit(source+(missed.length?' · partial update':' · confirmed update'));
    return {result,after};
  }catch(err){audit(source+' · update not confirmed');throw err;}
  finally{busy=false;}
}
module.exports={events:()=>read().events,checkpoint,schedule,snapshot,pin,report,change,audit};
