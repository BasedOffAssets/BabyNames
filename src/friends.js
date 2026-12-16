"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const security=require("./security");
const DAY=86400000;
const purpose="locker-friends-v1";
const uid=()=>crypto.randomBytes(16).toString("hex");
const member=row=>!!row&&(row.id==="main"||!!row.login);
const blank=()=>({open:[],pairs:[],blocks:[],reports:[],requests:[]});

// Single-writer production volume, like the account registry. Never await
// between checking the relationship and committing the next snapshot.
function create(accounts,paused,root=process.env.DATA_DIR||"/data",now=Date.now){
 const file=path.join(root,"friends.json");
 let data,lastSweep=0;
 const rates=new Map();
 function commit(next){
   security.atomic(file,security.seal(next,purpose));
   data=next;
 }
 function read(){
   if(!data){
     try{data=security.unseal(JSON.parse(fs.readFileSync(file,"utf8")),purpose)}
     catch(e){if(e.code!=="ENOENT")throw e;data=blank()}
     for(const profile of Object.values(data.profiles||{}))delete profile.accent;
   }
   if(now()-lastSweep>=3600000){
     const next=structuredClone(data),time=now();
     next.pairs=next.pairs.filter(p=>p.accepted||time-p.at<7*DAY);
     for(const p of next.pairs)p.messages=p.messages.filter(m=>time-m.at<30*DAY);
     next.reports=next.reports.filter(r=>time-r.at<30*DAY);
     next.requests=next.requests.filter(r=>time-r.at<DAY);
     if(JSON.stringify(next)!==JSON.stringify(data))commit(next);
     lastSweep=time;
   }
   return data;
 }
 function erase(id){
   const d=read();
   const profiles={...d.profiles};delete profiles[id];
   commit({profiles,open:d.open.filter(x=>x!==id),pairs:d.pairs.filter(p=>!p.users.includes(id)),
     blocks:d.blocks.filter(b=>!b.includes(id)),reports:d.reports.filter(r=>r.by!==id&&r.from!==id),
     requests:d.requests.filter(r=>r.by!==id&&r.to!==id)});
   rates.delete(id);
 }
 function limit(id,kind,max,span){
   const t=now(),bucket=rates.get(id)||new Map();
   rates.set(id,bucket);
   const times=(bucket.get(kind)||[]).filter(x=>t-x<span);
   if(times.length>=max)return false;
   bucket.set(kind,[...times,t]);return true;
 }
 function portrait(id,thread){
   if(!member(accounts.get(id))||paused(id))return null;
   const d=read(),p=d.pairs.find(p=>p.id===thread&&p.accepted&&p.users.includes(id));
   const other=p?.users.find(x=>x!==id);
   if(!other||paused(other)||d.blocks.some(b=>b.includes(id)&&b.includes(other)))return null;
   const row=accounts.get(other);
   return member(row)?row:null;
 }
 function notifications(id){
   if(!member(accounts.get(id))||paused(id))return [];
   const d=read(),items=[];
   for(const pair of d.pairs){
     if(!pair.users.includes(id))continue;
     const peer=pair.users.find(x=>x!==id),row=accounts.get(peer);
     if(!member(row)||paused(peer)||d.blocks.some(b=>b.includes(peer)&&b.includes(id)))continue;
     if(!pair.accepted){
       if(pair.users[1]===id)items.push({kind:"Friends",text:"@"+row.name+" sent a friend request",at:pair.at});
     }else{
       const unread=pair.messages.filter(m=>m.by===peer&&m.at>(pair.seen[id]||0));
       if(unread.length)items.push({kind:"Messages",text:"@"+row.name+" · "+unread.length+" unread",at:unread.at(-1).at,thread:pair.id});
     }
   }
   return items;
 }
 function outfit(raw){
   if(!raw)return;
   const data=JSON.parse(raw);
   const fields=Object.entries(data);
   if(fields.length<1||fields.length>110||fields.some(([key,n])=>
     !/^(?:(?:top|bottom|outfit|outerwear|sock|hat|glasses|footwear|bag|watch|belt|necklace|bracelet|ring|accessory)(?:_tone(?:[1-9]|10))?|clothing_type|is_tucked)$/.test(key)||
     !Number.isSafeInteger(n)||n< -1||n>(key==="bag"?2147483647:16777215)))throw Error();
   return Object.fromEntries(fields);
 }
 function run(id,form,reply){
   const me=accounts.get(id);
   const deny=(status=403,error="This conversation is unavailable.")=>reply(status,{error});
   if(!member(me)||paused(id))return deny(403,"Chat is available to enabled, registered accounts only.");
   if([...form.keys()].some(k=>form.getAll(k).length!==1))return deny(400,"Invalid request.");
   const op=form.get("action"),time=now();
   if(!limit(id,"all",75,60000))return deny(429,"Please wait a minute.");
   const d=read(),handle=form.get("thread")||"";
   const mine=p=>p.users.includes(id);
   const peer=p=>p.users.find(x=>x!==id);
   const blocked=x=>d.blocks.some(b=>b.includes(id)&&b.includes(x));
   const pair=d.pairs.find(p=>p.id===handle&&mine(p));
   const other=pair&&peer(pair);
   const bad=()=>deny(400,"Check your selection and try again.");
   const slow=()=>deny(429,"Too many attempts. Try again later.");
   if(op==="profile"){
     if(!limit(id,"profile",10,60000))return slow();
     const bio=(form.get("bio")||"").trim();
     if(bio.length>100||/[\p{Cc}\p{Cf}]/u.test(bio))return bad();
     let fits;
     try{fits=JSON.parse(form.get("fits")||"[]");if(!Array.isArray(fits)||fits.length>3)return bad();fits=fits.map(f=>outfit(JSON.stringify(f)))}catch{return bad()}
     const profile={bio,fits,visible:form.get("visible")==="yes"};
     commit({...d,profiles:{...d.profiles,[id]:profile}});
     return reply(200,{ok:true});
   }
   if(op==="list"){
     const active=pair?.accepted&&member(accounts.get(other))&&!blocked(other)&&!paused(other)?pair:null;
     const last=active?.messages.at(-1)?.at;
     if(last&&last>(active.seen[id]||0)){
       const updated={...active,seen:{...active.seen,[id]:last}};
       commit({...d,pairs:d.pairs.map(x=>x===active?updated:x)});
     }
     const people=d.pairs.filter(mine).flatMap(p=>{
       const row=accounts.get(peer(p));
       if(!member(row)||blocked(row.id)||paused(row.id))return [];
       return [{thread:p.id,name:row.name,state:p.accepted?"friend":p.users[0]===id?"sent":"incoming",
         preview:p.accepted&&!paused(row.id)&&p.messages.length?((p.messages.at(-1).by===id?"You · ":"")+p.messages.at(-1).text.slice(0,80)):"",
         at:p.messages.at(-1)?.at||p.at,unread:p===active?0:p.messages.filter(m=>m.by!==id&&m.at>(p.seen[id]||0)).length}];
     }).sort((a,b)=>b.at-a.at);
     return reply(200,{name:me.name,profile:d.profiles?.[id],friend:active&&d.profiles?.[other]?.visible?d.profiles[other]:undefined,
       ...(active?{messages:active.messages.map(m=>({id:m.id,mine:m.by===id,text:m.text,at:m.at,reply:m.reply,fit:m.fit}))}:{}),open:d.open.includes(id),people,
       blocked:d.blocks.filter(b=>b[0]===id).map(b=>accounts.get(b[1])?.name).filter(Boolean)});
   }
   if(op==="request"){
     if(!limit(id,"search",6,60000))return slow();
     const name=(form.get("name")||"").trim().replace(/^@/,"").toLowerCase();
     if(!/^[a-z0-9_]{1,128}$/.test(name))return bad();
     const row=accounts.all().find(x=>member(x)&&x.name.toLowerCase()===name);
     const sent=d.requests.filter(r=>r.by===id&&time-r.at<DAY);
     if(sent.length>=15)return slow();
     if(row&&row.id!==id&&d.open.includes(row.id)&&!blocked(row.id)&&!paused(row.id)
       &&!sent.some(r=>r.to===row.id&&!r.closed)&&!d.pairs.some(p=>mine(p)&&peer(p)===row.id)
       &&[row.id,id].every(x=>d.pairs.filter(p=>p.users.includes(x)).length<60)){
       const p={users:[id,row.id],id:uid(),at:time,accepted:false,messages:[],seen:{}};
       commit({...d,pairs:[...d.pairs,p],requests:[...d.requests,{by:id,to:row.id,at:time}]});
       return reply(200,{ok:true,sent:true});
     }
     return reply(200,{ok:true});
   }
   if(op==="privacy"){
     if(!["yes","no"].includes(form.get("open")))return bad();
     if(!limit(id,"settings",10,60000))return slow();
     const open=d.open.filter(x=>x!==id);
     if(form.get("open")==="yes")open.push(id);
     commit({...d,open,pairs:d.pairs.filter(p=>p.accepted||p.users[1]!==id||open.includes(id))});
     return reply(200,{ok:true});
   }
   if(op==="unblock"){
     const block=d.blocks.find(b=>b[0]===id&&accounts.get(b[1])?.name===form.get("name"));
     if(!block)return deny();
     commit({...d,blocks:d.blocks.filter(b=>b!==block)});
     return reply(200,{ok:true});
   }
   if(!pair||!member(accounts.get(other))||blocked(other))return deny();
   const replace=p=>commit({...d,pairs:d.pairs.map(x=>x===pair?p:x)});
   if(op==="remove"||op==="block"){
     commit({...d,pairs:d.pairs.filter(p=>p!==pair),
       // Preserve daily quotas and decline protection, release only completed friendships.
       requests:pair.accepted?d.requests.map(r=>pair.users.includes(r.by)&&pair.users.includes(r.to)?{...r,closed:true}:r):d.requests,
       blocks:op==="block"?[...d.blocks,[id,other]]:d.blocks});
   }else if(op==="accept"){
     if(pair.accepted||pair.users[1]!==id||paused(other))return deny();
     replace({...pair,accepted:true,at:time});
   }else{
     if(!pair.accepted||paused(other))return deny();
     if(op==="read"){
       const last=pair.messages.at(-1)?.at||0;
       if(last>(pair.seen[id]||0))replace({...pair,seen:{...pair.seen,[id]:last}});
       return reply(200,{messages:pair.messages.map(m=>({id:m.id,mine:m.by===id,text:m.text,at:m.at,reply:m.reply,fit:m.fit}))});
     }
     if(op==="send"){
       if(paused(other))return deny();
       const target=form.get("reply");
       if(target&&!pair.messages.some(m=>m.id===target))return deny(400,"Original message unavailable. Clear the reply and try again.");
       let fit;
       try{fit=outfit(form.get("fit"))}catch{return bad()}
       const text=fit?"Shared an outfit":(form.get("text")||"").normalize("NFC").trim();
       if(!text||text.length>500||/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(text))
         return deny(400,"Write a message of up to 500 characters.");
       if(!limit(id,"burst",6,10000)||!limit(id,"minute",25,60000))return slow();
       const at=Math.max(time,(pair.messages.at(-1)?.at||0)+1);
       const messages=[...pair.messages,{id:uid(),by:id,text,at,fit,...(target?{reply:target}:{})}].slice(-100);
       if(d.pairs.reduce((n,p)=>n+p.messages.length,0)>=12000&&pair.messages.length<100)return slow();
       replace({...pair,messages,seen:{...pair.seen,[id]:at}});
     }else if(op==="report"){
       const msg=pair.messages.find(m=>m.id===form.get("message")&&m.by===other);
       if(!msg)return deny();
       if(!d.reports.some(r=>r.id===msg.id)){
         if(!limit(id,"reports",10,3600000)||d.reports.length>=500)return slow();
         commit({...d,reports:[{id:msg.id,at:time,by:id,from:other,text:msg.text},...d.reports]});
       }
     }else return bad();
   }
   return reply(200,{ok:true});
 }
 function review(id,status){
   const d=read(),report=d.reports.find(r=>r.id===id);
   if(!report||!["resolve","reopen"].includes(status)||!!report.closed===(status==="resolve"))return false;
   commit({...d,reports:d.reports.map(r=>r===report?{...r,closed:status==="resolve"?now():0}:r)});
   return true;
 }
 function reports(esc,fields=()=>""){
   const list=read().reports.slice().sort((a,b)=>Number(!!a.closed)-Number(!!b.closed));
   return `<section class="centre" id="reports28"><h3>Reported messages · ${list.filter(r=>!r.closed).length} open</h3>
   <p>Only the reported message is shown. Reports expire after 30 days. Resolving a report does not restrict a member.</p>`+
   list.map(r=>`<details><summary>${r.closed?"Resolved":"Open"} · @${esc(accounts.get(r.from)?.name||"Deleted")} · ${new Date(r.at).toISOString().slice(0,10)}</summary>
   <p>Reported by @${esc(accounts.get(r.by)?.name||"Deleted")}</p>
   <blockquote>${esc(r.text)}</blockquote>
   ${accounts.get(r.from)?.login?`<a href="#profile-${r.from}">Review member →</a>`:""}
   <form method="post" action="/security/report-status">
   <input type="hidden" name="report" value="${r.id}"><input type="hidden" name="status" value="${r.closed?"reopen":"resolve"}">
   ${fields("report-"+r.id)}<button>${r.closed?"Reopen":"Resolve"} report</button></form></details>`).join("")+"</section>";
 }
 return {review,run,notifications,portrait,erase,reports,sweep:read};
}
module.exports={create};
