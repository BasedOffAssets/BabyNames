"use strict";
const fs=require("node:fs"),path=require("node:path"),sec=require("./security");
const root=process.env.DATA_DIR||"/data",day=86400000;
const file=path.join(root,"centre.json"), stats=path.join(root,"trends.json");
function read(file,purpose,initial){
 try{return sec.unseal(JSON.parse(fs.readFileSync(file,"utf8")),purpose)}catch(e){if(e.code!=="ENOENT")throw e;return initial}
}
function create(){
 let state=read(file,"controls10",{locked:false,notice:"",at:0}),days=read(stats,"trends10",[]);
 let dirty=false;
 function change(patch){
   const next={...state,...patch};
   sec.atomic(file,sec.seal(next,"controls10"));state=next;
 }
 function count(kind,id){
   const date=new Date().toISOString().slice(0,10);
   if(days[0]?.date!==date)days=[{date,active:[],errors:0,visits:0,joins:0},...days].slice(0,30);
   const row=days[0];
   if(kind==="active"){
     const tag=sec.digest(date+id).toString("hex").slice(0,24);
     if(row.active.includes(tag))return;
     row.active.push(tag);
   }else row[kind]=(row[kind]||0)+1;
   dirty=true;
 }
 function flush(){
   if(!dirty)return;
   try{sec.atomic(stats,sec.seal(days,"trends10"));dirty=false}catch{console.warn("Analytics storage unavailable")}
 }
 function dashboard(esc,fields){
   const now=Date.now(),recent=Array.from({length:7},(_,i)=>{
     const date=new Date(now-(6-i)*day).toISOString().slice(0,10);
     return days.find(x=>x.date===date)||{date,blank:true,active:[],errors:0,joins:0,visits:0};
   });
   const sum=key=>recent.reduce((n,r)=>n+(r[key]||0),0);
   const peak=Math.max(1,...recent.map(x=>x.active.length));
   const form=(op,body,title)=>'<form method="post" action="/security/'+op+'">'+body+fields(op)+'<button class="primary">'+title+'</button></form>';
   return `<section class="centre trends10"><div><small>LAST 7 DAYS · UTC</small><h3>Active members</h3>
    <div class="bars10">${recent.map(r=>`<div><b>${r.blank?"–":r.active.length}</b><i style="height:${Math.max(2,r.active.length/peak*70)}px"></i><small>${r.date.slice(5)}</small></div>`).join("")}</div></div>
    <div><p>${recent.reduce((n,x)=>n+x.joins,0)} new members · ${recent.reduce((n,x)=>n+x.visits,0)} studio opens · ${recent.reduce((n,x)=>n+x.errors,0)} server errors</p>
    <p>First save checks · ${sum("matches")} matched / ${sum("attempts")} writes · ${sum("mismatches")} mismatched · ${sum("delayed")} delayed · ${sum("refusals")} refused · ${sum("unknown")} unknown · ${sum("providerErrors")} provider errors</p>
    <p>Review backlog · <span data-review-count>Open Code index</span> · owner on this device only.</p>
    <small>Member activity counts distinct member accounts per day. Tracking starts with this release.</small>
    <details><summary>Daily breakdown</summary>${recent.map(x=>`<p>${x.date} · ${x.joins} joined · ${x.visits} opens · ${x.errors} errors</p>`).join("")}</details></div></section>
    <section class="centre"><details><summary>Emergency lockdown · ${state.locked?"ON":"Off"}</summary>
    <p>Stops member access, signups and background testing. Main retains access. Members must sign in again after reopening.</p>
    ${form("lockdown",'<input type="hidden" name="state" value="'+(state.locked?"off":"on")+'">',state.locked?"Reopen Locker":"Activate lockdown")}</details>
    <details><summary>Studio announcement</summary>${form("announce",'<label>Notification (clear to remove)<textarea maxlength="280" name="message">'+esc(state.notice)+'</textarea></label>',"Update announcement")}</details></section>`;
 }
 return {get:()=>state,change,count,flush,dashboard};
}
module.exports={create};
