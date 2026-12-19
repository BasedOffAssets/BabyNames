"use strict";
const fs=require("node:fs"),path=require("node:path");
const sec=require("./security"),profiles=require("./profiles");
const colours=[0xff304d,0xff8626,0xffe735,0x55ee47,0x00e7b6,0x00ceff,0x3971ff,0x995aff,0xe348ff,0xff368d];
const minute=60000;
const purpose=id=>"rgb-cycle-1:"+id;
const file=()=>path.join(profiles.directory(),"rgb-cycle.json");

// Only this process schedules writes. Browser tabs can read state or request
// a transition, never advance the timer. Profile directories use the same
// persistent volume and encryption as the session registry.
function create({accounts,authorised,available,apply,now=Date.now}){
  const jobs=new Map();
  let closed=false;
  const run=(id,fn)=>profiles.run(id,fn,!!accounts.get(id)?.login);
  function persist(job){
    sec.atomic(file(),sec.seal(job,purpose(profiles.id())));
  }
  function disable(job,error=""){
    job.enabled=false;
    job.error=error;
    if(!accounts.get(profiles.id()))return;
    try{persist(job)}
    catch{
      // If we can't commit a stop, remove only the scheduler's permission.
      fs.rmSync(file(),{force:true});
      job.error="RGB stopped. Storage unavailable.";
    }
  }
  function allowed(job){
    return !closed&&job.enabled&&jobs.get(profiles.id())===job&&authorised(profiles.id(),job.binding);
  }
  function status(){
    const job=jobs.get(profiles.id());
    if(!job)return {enabled:false};
    if(job.enabled&&!allowed(job))disable(job,"RGB stopped. Access or connection changed.");
    const {enabled,saving,due,error,original,base,colour,cycle,minutes=1,reverse=false}=job;
    return {enabled,saving,due,error,original,base,colour,cycle,minutes,reverse,now:now()};
  }
  for(const {id} of accounts.all())run(id,()=>{
    try{
      const job=sec.unseal(JSON.parse(fs.readFileSync(file(),"utf8")),purpose(id));
      if(!job||!Number.isSafeInteger(job.due)||!job.binding)throw Error();
      jobs.set(id,job);
      // Never replay a write if the process stopped between submission and readback.
      if(job.saving){
        job.saving=false;
        disable(job,"RGB interrupted. Check your Bitmoji before restarting.");
      }else if(job.enabled&&!allowed(job))disable(job,"RGB stopped. Sign in and start again.");
    }catch(e){
      if(e.code!=="ENOENT")jobs.set(id,{enabled:false,error:"RGB settings unavailable. Start again."});
    }
  });
  async function step(job){
    if(closed||job.saving||!job.enabled||job.due>now()||!available())return;
    if(!allowed(job))return disable(job,"RGB stopped. Access or connection changed.");
    job.saving=true;
    job.due=now()+minute*(job.minutes||1);
    try{
      persist(job);
      const last=colours.indexOf(job.colour);
      const colour=colours[job.reverse?(last<0?colours.length-1:(last+colours.length-1)%colours.length):(last+1)%colours.length];
      const result=await apply(job.base,colour,()=>allowed(job));
      if(closed||!accounts.get(profiles.id()))return;
      if(result.error){
        job.saving=false;
        if(result.retryAt)job.due=Math.max(job.due,result.retryAt);
        return disable(job,"RGB stopped. "+result.error);
      }
      if(job.original===undefined)job.original=result.original;
      job.base=result.base;
      job.colour=colour;
      job.saving=false;
      persist(job);
    }catch{
      job.saving=false;
      disable(job,"RGB stopped. Reload to check the last save.");
    }
  }
  async function command(action,options={}){
    const id=profiles.id(),existing=jobs.get(id);
    if(action==="status")return status();
    if(action==="stop"){
      if(existing)disable(existing);
      return status();
    }
    if(action!=="start"||!options.base||!options.binding||!authorised(id,options.binding))
      return {error:"RGB is unavailable for this profile."};
    if(existing?.saving||existing?.enabled)return status();
    if(existing?.due>now())return {...status(),error:"Wait for the cooldown before restarting RGB."};
    if(!available())return {...status(),error:"Finish the current save first."};
    const job={binding:options.binding,cycle:sec.random(),base:options.base,colour:options.colour,
      minutes:[2,5].includes(options.minutes)?options.minutes:1,reverse:options.reverse===true,
      enabled:true,saving:false,due:now(),error:""};
    jobs.set(id,job);
    await step(job);
    return status();
  }
  async function tick(){
    for(const [id,job] of jobs){
      if(closed||!available())return;
      if(!accounts.get(id)){jobs.delete(id);continue}
      if(job.enabled&&!job.saving&&job.due<=now()){
        await run(id,()=>step(job));
      }
    }
  }
  function stop(id,binding){
    const job=jobs.get(id);
    if(job?.enabled&&(!binding||job.binding===binding))run(id,()=>disable(job));
  }
  function manualSave(before,after,eyeEdited){
    const job=jobs.get(profiles.id());
    if(!job?.enabled)return;
    if(eyeEdited||!after||job.base!==before)return disable(job);
    // An unrelated, confirmed outfit edit is now the baseline. Other
    // tabs must reload before they can apply a draft against this revision.
    job.base=after;
    job.cycle=sec.random();
    try{persist(job)}catch{disable(job,"RGB stopped. Storage unavailable.")}
  }
  const timer=setInterval(()=>tick().catch(()=>console.warn("RGB scheduler paused")),1000);
  timer.unref();
  return {status,command,stop,tick,manualSave,close(){closed=true;clearInterval(timer)}};
}
module.exports={create};
