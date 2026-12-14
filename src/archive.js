'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const sec=require('./security');
const store=require('./store');
const scanner=require('./scanner');
const catalog=require('./catalog.json');
const dir=process.env.DATA_DIR||'/data';
const filename=path.join(dir,'wardrobe-history.json');
const purpose='cosmetic-history-v1';
const styleIndex=new Map();
for(const [style,fields] of Object.entries(catalog)){
  for(const [key,ids] of Object.entries(fields)){
    if(!scanner.item(key))continue;
    for(const id of ids){
      if(id<0)continue;
      const tag=scanner.pair(key,id);
      if(!styleIndex.has(tag))styleIndex.set(tag,{key,id,styles:[]});
      styleIndex.get(tag).styles.push(style);
    }
  }
}
function read(){
  try{return sec.unseal(JSON.parse(fs.readFileSync(filename,'utf8')),purpose);}
  catch(err){if(err.code==='ENOENT')return {entries:[],events:[]};throw err;}
}
function write(state){sec.atomic(filename,sec.seal(state,purpose));}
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
function checkpoint(){
  const now=new Date();
  const target=path.join(dir,'collection-day-'+now.getUTCDay()+'.json');
  if(fs.existsSync(target)&&fs.statSync(target).mtime.toISOString().slice(0,10)===now.toISOString().slice(0,10))return;
  const data={};
  for(const name of ['studio-collection.json','looks.json','seen-ids.json','scan-results.json','wardrobe-history.json']){
    const file=path.join(dir,name);
    if(fs.existsSync(file))data[name]=JSON.parse(fs.readFileSync(file,'utf8'));
  }
  if(Object.keys(data).length){
    sec.atomic(target,sec.seal(data,'catalogue-checkpoint'));
    const restored=sec.unseal(JSON.parse(fs.readFileSync(target,'utf8')),'catalogue-checkpoint');
    if(JSON.stringify(restored)!==JSON.stringify(data))throw Error('Checkpoint verification failed');
  }
}
function schedule(server){
  const run=()=>{try{checkpoint();}catch{console.error('Collection checkpoint unavailable.');}};
  const first=setTimeout(run,20000),timer=setInterval(run,6*3600000);
  first.unref();timer.unref();
  server.once('close',()=>{clearTimeout(first);clearInterval(timer);});
}
function report(){
  const history=read();
  history.storage=Object.fromEntries(['wardrobe-history.json','scan-results.json','looks.json','seen-ids.json'].map(name=>{
    try{return [name,fs.statSync(path.join(dir,name)).size];}catch{return [name,0];}
  }));
  history.checkpoints=[];
  for(let n=0;n<7;n++){
    const file=path.join(dir,'collection-day-'+n+'.json');
    if(fs.existsSync(file)){
      const stat=fs.statSync(file);
      history.checkpoints.push(stat.mtimeMs);
      history.storage['day'+n]=stat.size;
    }
  }
  history.uptime=Math.round(process.uptime());
  return history;
}
function database(){
  const data=scanner.load();
  const rows=new Map(styleIndex);
  const add=(key,id,obj)=>{
    if(!scanner.item(key)||!Number.isSafeInteger(id)||id<0)return;
    const tag=scanner.pair(key,id);
    rows.set(tag,{...rows.get(tag),key,id,...obj});
  };
  for(const row of data.rows)add(row.key,row.id,row);
  for(const [key,ids] of Object.entries(store.seen()))for(const id of ids)add(key,id,{worn:true});
  for(const [tag,h] of Object.entries(data.history||{})){
    const [key,value]=tag.split(':');add(key,Number(value),h);
  }
  for(const [tag,info] of Object.entries(data.details||{})){
    if(rows.has(tag))rows.set(tag,{...rows.get(tag),...info});
  }
  return [...rows.values()];
}
let busy=false;
async function change(token,changes,source,stillCurrent,api){
  if(busy)throw Error('Another change is in progress');
  busy=true;
  try{
    const avatar=await api.fetchAvatar(token);
    if(!stillCurrent())throw Error('Account changed');
    try{snapshot(avatar,source);}catch{throw Object.assign(Error('Backup unavailable'),{backup:true});}
    const payload={...avatar,option_ids:{...avatar.option_ids,...changes}};
    const result=await api.saveAvatar(payload,token);
    await new Promise(resolve=>setTimeout(resolve,1500));
    const after=(await api.fetchAvatar(token)).option_ids;
    if(stillCurrent()&&avatar.style===5){
      try{require('./clothing').confirm(changes,after);}catch{console.error('Clothing confirmation unavailable');}
    }
    const missed=Object.keys(changes).filter(k=>after[k]!==changes[k]);
    audit(source+(missed.length?' · partial update':' · confirmed update'));
    return {result,after};
  }catch(err){audit(source+' · update not confirmed');throw err;}
  finally{busy=false;}
}
module.exports={checkpoint,schedule,snapshot,pin,report,database,change,audit};
