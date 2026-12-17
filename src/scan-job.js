"use strict";
const path=require("node:path"),fs=require("node:fs");
const {atomic}=require("./security");
const refs=require("../studio/refs.json");
const codes=new Set(require("../studio/dispatch.json").map(r=>r.k+":"+r.id));
const colours=require("../studio/colours.json").items;
const known=(style,k,id)=>style.endsWith("-5")&&(codes.has(k+":"+id)||Object.hasOwn(refs[k]||{},id)||Object.hasOwn(colours[style[0]]||{},k+":"+id));
function create(tester,root=process.env.DATA_DIR||"/data",authority=null){
 const file=path.join(root,"scan-progress.json");
 let closed=false,lease=null;
 let job=null,timer=null,running=false,guard=null,stopping=false,working=false;
 // A single worker owns the lease. Inactive ranges only contain progress.
 const checkpoints=new Map();
 // One range is one session, even when paused and resumed across restarts.
 // Snapshot it only when a new range replaces its checkpoint.
 const historySize=50;
 let archive=[];
 function summary(row,archived=false){
   const {scope,style,keys,first,pos,total,added,tested,skipped,cached,startedAt,updatedAt}=row;
   const partial=pos%keys.length;
   return {scope,style,keys,first,startedAt,updatedAt,added,tested,skipped,cached:cached||0,
     last:pos?first+Math.floor((pos-1)/keys.length):null,
     partial,pos,total,continuous:row.continuous,
     status:row.done?"complete":archived?"replaced":row===job&&running?(stopping?"pausing":"running"):"paused"};
 }
 function history(style){
   return [...checkpoints.values()].filter(r=>r.style===style).map(r=>summary(r))
     .concat(archive.filter(r=>r.style===style))
     .sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,historySize);
 }
 const slot=(style,scope)=>style+":"+scope;
 function remember(row){
   if(row)checkpoints.set(slot(row.style,row.scope),row);
 }
 function restore(job){
   if(job){
     // Preserve the exact next wardrobe check when restoring older mixed ranges.
     const allowed=new Set(tester.keys(job.style));
     const old=job.keys, keep=old.filter(key=>allowed.has(key));
     if(!keep.length)return null;
     if(keep.length!==old.length){
       const completed=Math.floor(job.pos/old.length);
       job.pos=completed*keep.length+old.slice(0,job.pos%old.length).filter(k=>allowed.has(k)).length;
       job.total=job.total/old.length*keep.length;
       job.keys=keep;
       job.recent=job.recent.filter(x=>allowed.has(x.key));
       job.done=job.pos>=job.total;
       if(job.done)job.message="Range complete.";
     }
     if(!job.done)job.message="Saved checkpoint. Resume when ready.";
   }
   return job;
 }
 try{
   const saved=JSON.parse(fs.readFileSync(file,"utf8"));
   const state=saved.box?require("./security").unseal(saved,"background-job"):
     saved.keys?{job:saved}:saved;
   archive=state.archive||[];
   for(const row of state.parked||[])remember(restore(row));
   job=restore(state.job);
   remember(job);
   lease=job?state.lease:null;
 }catch(e){if(e.code!=="ENOENT")console.warn("Scan checkpoint unavailable")}
 const status=(style=job?.style)=>({running,stopping,job,history:history(style),
   checkpoints:Object.fromEntries([...checkpoints.values()].filter(row=>row.style===style).map(row=>[row.scope,row]))});
 function schedule(delay){
   clearTimeout(timer);timer=setTimeout(tick,delay);timer.unref?.();
 }
 function save(){
   if(closed)return;
   job.updatedAt=Date.now();
   const state={job,lease,archive,parked:[...checkpoints.values()].filter(row=>row!==job)};
   atomic(file,authority?require("./security").seal(state,"background-job"):state);
 }
 function validLease(){
   return !closed&&!!lease&&Date.now()<lease.until&&!!authority()&&authority()===lease.binding;
 }
 function pause(){
   if(!job||!running)return;
   if(working){lease=null;stopping=true;save()}
   else end("Progress saved.");
 }
 function close(){closed=true;clearTimeout(timer);running=false}
 if(authority&&job&&!job.done&&validLease()){
   guard=validLease;running=true;job.message="Resuming checkpoint";schedule(5000);
 }
 function end(message){
   clearTimeout(timer);lease=null;guard=null;running=stopping=false;
   job.message=message;save();
 }
 async function tick(){
   working=true;
   try{
     if(!guard?.())return end("Authorisation ended. Resume when ready.");
     if(job.retry>Date.now())return schedule(Math.min(60000,job.retry-Date.now()));
     job.retry=0;job.message="";
     const keys=job.keys;
     const skip=(key,id)=>known(job.style,key,id)?"known":tester.recent?.(job.style,key,id)?"cached":null;
     // Advance local hits in bounded chunks and yield between checkpoints.
     for(let i=0;i<256&&job.pos<job.total;i++){
       const hit=skip(keys[job.pos%keys.length],job.first+Math.floor(job.pos/keys.length));
       if(!hit)break;
       if(hit==="known")job.skipped++;else job.cached=(job.cached||0)+1;
       job.pos++;
     }
     const group=Array.from({length:Math.min(3,job.total-job.pos)},(_,i)=>{
       const at=job.pos+i;
       const key=keys[at%keys.length],id=job.first+Math.floor(at/keys.length);
       return {key,id};
     });
     const results=await Promise.all(group.map(({key,id})=>{
       const status=skip(key,id);
       return status?{status}:tester.check(new URLSearchParams({style:job.style,key,id:String(id)}),guard);
     }));
     if(closed)return;
     for(const [i,result] of results.entries()){
       if(result.status==="found"){
         job.recent=[group[i],...job.recent].slice(0,12);
         job.added++;
       }
     }
     for(const result of results){
       if(result.error){
         if(result.retry){
           job.retry=result.retry;
           job.message="Preview cooling down. Progress saved.";
           break;
         }
         return end(stopping?"Progress saved.":result.error);
       }
       if(result.status==="known")job.skipped++;else if(result.status==="cached")job.cached=(job.cached||0)+1;else job.tested++;
       job.pos++;
     }
     if(job.pos===job.total){job.done=true;return end("Range complete.")}
     if(stopping)return end("Progress saved.");
     if(!guard())return end("Authorisation ended. Resume when ready.");
     save();
     schedule(job.retry?Math.min(60000,Math.max(1,job.retry-Date.now())):40);
   }catch{
     lease=null;running=stopping=false;guard=null;
     job.message="Test paused. Check storage and retry.";
   }finally{working=false}
 }
 function command(form,allowed){
   const action=form.get("action");
   if(!allowed())return {error:"Access denied."};
   if(authority&&!authority()&&action!=="status"&&action!=="pause")return {error:"Testing is paused."};
   const style=form.get("style")||job?.style;
   if(action==="status")return status(style);
   if(action==="pause"&&!running)return status(style);
   if(action==="pause"&&running){
     pause();
     return status(style);
   }
   if(running)return {error:"A scan is already running."};
   // A group has one checkpoint, regardless of the order its categories were tapped.
   const raw=form.get("scope")??job?.scope;
   if(!raw||!style)return {error:"Select a category."};
   const list=tester.keys(style),requested=raw.split(",");
   const keys=raw==="all"?list:list.filter(key=>requested.includes(key));
   if(!keys.length||(raw!=="all"&&keys.length!==requested.length))
     return {error:"Choose valid wardrobe categories."};
   const scope=raw==="all"||(keys.length>1&&keys.length===list.length)?"all":keys.join(",");
   let next;
   if(action==="start"){
     if(!form.get("style")||!form.get("scope"))return {error:"Select a category."};
     const first=Number(form.get("first")),length=Number(form.get("length")),continuous=form.get("continuous")==="yes";
     const max=scope==="bag"?2147483647:16777215;
     if(!/^\d{1,10}$/.test(form.get("first"))||first>max||
       (!continuous&&(!Number.isInteger(length)||length<1||length>1000||first+length-1>max)))return {error:"Check the category and range."};
     next={startedAt:Date.now(),first,length:continuous?null:length,style,scope,continuous,keys,pos:0,total:keys.length*(continuous?max-first+1:length),
       added:0,skipped:0,tested:0,recent:[],done:false,retry:0,message:""};
   }else{
     next=checkpoints.get(slot(style,scope));
     if(action!=="resume"||!next||next.done)return {error:"Select a new range."};
   }
   if(authority){
     const binding=authority();
     if(!binding)return {error:"Testing is paused. Check the connection or lockdown."};
     lease={binding,until:Date.now()+12*3600000};
   }
   const last=job,previous=checkpoints.get(slot(style,scope));
   const priorArchive=archive;
   if(previous&&previous!==next){
     // Keep the bounded log inside the same encrypted atomic write as the job.
     archive=[summary(previous,true),...archive.filter(r=>r.style===style)].slice(0,historySize)
       .concat(archive.filter(r=>r.style!==style));
   }
   job=next;remember(job);
   try{job.message="";save()}catch{
     archive=priorArchive;job=last;lease=null;
     checkpoints.delete(slot(style,scope));remember(previous);
     return {error:"Could not save progress. Check storage before retrying."};
   }
   guard=authority?validLease:allowed;running=true;schedule(0);
   return status();
 }
 // Only summary fields belong in the header, never checkpoints or item data.
 function activity(){
   if(!job)return null;
   const {pos,total,added,done,continuous,updatedAt,retry}=job;
   return {pos,total,added,done,continuous,updatedAt,running,stopping,cooling:retry>Date.now()};
 }
 return {command,status,pause,close,activity};
}
module.exports={create};
