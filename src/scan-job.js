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
 try{
   const saved=JSON.parse(fs.readFileSync(file,"utf8"));
   if(saved.box){
     const state=require("./security").unseal(saved,"background-job");
     job=state.job;lease=state.lease;
   }else job=saved;
   if(job){
     // Preserve the exact next wardrobe check when restoring older mixed ranges.
     const allowed=new Set(tester.keys(job.style));
     const old=job.keys, keep=old.filter(key=>allowed.has(key));
     if(!keep.length){job=lease=null}
     else if(keep.length!==old.length){
       const completed=Math.floor(job.pos/old.length);
       job.pos=completed*keep.length+old.slice(0,job.pos%old.length).filter(k=>allowed.has(k)).length;
       job.total=job.total/old.length*keep.length;
       job.keys=keep;
       job.recent=job.recent.filter(x=>allowed.has(x.key));
       job.done=job.pos>=job.total;
       if(job.done)job.message="Range complete.";
     }
     if(job&&!job.done)job.message="Saved checkpoint. Resume when ready.";
   }
 }catch(e){if(e.code!=="ENOENT")console.warn("Scan checkpoint unavailable")}
 const status=()=>({running,stopping,job});
 function schedule(delay){
   clearTimeout(timer);timer=setTimeout(tick,delay);timer.unref?.();
 }
 function save(){
   if(!closed)atomic(file,authority?require("./security").seal({job,lease},"background-job"):job)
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
         return end(result.error);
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
   if(action==="status")return status();
   if(action==="pause"&&running){
     pause();
     return status();
   }
   if(running)return {error:"A scan is already running."};
   if(action==="start"){
     const style=form.get("style"),scope=form.get("scope"),list=tester.keys(style);
     const first=Number(form.get("first")),length=Number(form.get("length")),continuous=form.get("continuous")==="yes";
     const max=scope==="bag"?2147483647:16777215;
     if(!list.length||!(scope==="all"||list.includes(scope))||!/^\d{1,10}$/.test(form.get("first"))||first>max||
       (!continuous&&(!Number.isInteger(length)||length<1||length>1000||first+length-1>max)))return {error:"Check the category and range."};
     const keys=scope==="all"?list:[scope];
     job={first,length:continuous?null:length,style,scope,continuous,keys,pos:0,total:keys.length*(continuous?max-first+1:length),
       added:0,skipped:0,tested:0,recent:[],done:false,retry:0,message:""};
   }else if(action!=="resume"||!job||job.done)return {error:"Select a new range."};
   if(authority){
     const binding=authority();
     if(!binding)return {error:"Testing is paused. Check the connection or lockdown."};
     lease={binding,until:Date.now()+12*3600000};
   }
   job.message="";save();
   guard=authority?validLease:allowed;running=true;schedule(0);
   return status();
 }
 return {command,status,pause,close};
}
module.exports={create};
