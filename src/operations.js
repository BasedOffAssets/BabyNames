"use strict";
const fs=require("node:fs"),path=require("node:path"),sec=require("./security"),profiles=require("./profiles");
const root=process.env.DATA_DIR||"/data",policyFile=path.join(root,"controls.json");
function read(file,fallback){
 try{return JSON.parse(fs.readFileSync(file,"utf8"))}
 catch(e){if(e.code==="ENOENT")return fallback;throw e}
}
let policy=read(policyFile,{maintenance:false,limits:{}});
const status=new Map();
const day=86400000;
const labels={warn:"Issue warning",clear:"Clear warning",chat:"Mute chat",unmute:"Restore chat",editing:"Pause avatar saves",enable:"Restore avatar saves",signout:"Sign out all devices",suspend:"Suspend account",restore:"Lift suspension"};
const stamp=t=>new Date(t).toISOString().slice(0,16).replace("T"," ")+" UTC";
const active=v=>v===true||v>Date.now();
const expiry=v=>v===true?"until lifted":"until "+stamp(v);
const schedule=()=>({...policy.schedule});
function permissions(id){
 if(id==="main")return {};
 const p=policy.limits[id]||{},suspended=active(p.suspend);
 const site=schedule(),now=Date.now();
 return {editing:suspended||active(p.editing)||!!site.editing,chat:suspended||active(p.chat)||!!site.chat,suspended,maintenance:policy.maintenance||!!(site.start<=now&&now<site.end)};
}
function notices(id){
 const p=policy.limits[id]||{},list=[];
 for(const [key,title] of [["suspend","Account suspended"],["warn","Warning"],["chat","Chat paused"],["editing","Avatar saves paused"]]){
   if(!active(p[key]))continue;
   const reason=p[key+"Reason"]?sec.unseal(p[key+"Reason"],"action:"+id+":"+key):"";
   list.push(title+" · "+expiry(p[key])+(reason?" · "+reason:""));
 }
 return list;
}
function commit(next){sec.atomic(policyFile,next);policy=next}
function prune(id){
 const history=(policy.history||[]).filter(h=>h.id!==id&&h.time>Date.now()-30*day);
 const limits={...policy.limits};
 let dirty=false;
 if(id){delete limits[id];status.delete(id);dirty=true}
 for(const [key,value] of Object.entries(limits)){
   for(const field of ["suspend","chat","editing","warn"])if(value[field+"Reason"]&&!active(value[field])){
     limits[key]={...limits[key],[field]:false};delete limits[key][field+"Reason"];dirty=true;
   }
 }
 if(dirty||history.length!==(policy.history||[]).length)commit({...policy,limits,history});
}
function moderate(form,accounts,actor=profiles.id()){
 const id=form.get("account"),op=form.get("operation"),duration=form.get("duration");
 if(!/^[a-f0-9]{32}$/.test(id)||!accounts.get(id)?.login||!Object.hasOwn(labels,op))return false;
 const p={...policy.limits[id]},time=Date.now();
 if(form.get("revision")!==String(p.revision||0)||form.get("confirm")!=="yes")return false;
 const reason=(form.get("reason")||"").trim();
 if(reason.length<3||reason.length>240||/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/u.test(reason))return false;
 const release={restore:"suspend",unmute:"chat",enable:"editing",clear:"warn"}[op];
 let until=null;
 if(release){
   if(!active(p[release]))return false;
   p[release]=false;delete p[release+"Reason"];
 }else if(op!=="signout"){
   if(op==="warn")until=time+7*day;
   else{
     if(!["1","24","168","720","indefinite"].includes(duration))return false;
     until=duration==="indefinite"?true:time+Number(duration)*3600000;
   }
   p[op]=until;
   p[op+"Reason"]=sec.seal(reason,"action:"+id+":"+op);
 }
 p.revision=(p.revision||0)+1;
 const entry={actor,id,time,op,until,reason:sec.seal(reason,"review:"+id)};
 const history=[entry,...(policy.history||[])].filter(h=>h.time>time-30*day).slice(0,300);
 commit({...policy,limits:{...policy.limits,[id]:p},history});
 return true;
}
function change(form,accounts){
 const key=form.get("account"),next={...policy,limits:{...policy.limits}};
 if(key==="schedule"){
   const date=k=>form.get(k)?Date.parse(form.get(k)+"Z"):0;
   const start=date("start"),end=date("end");
   if(!Number.isFinite(start)||!Number.isFinite(end)||((start||end)&&(!start||end<=start)))return false;
   next.schedule={start,end,chat:form.get("chat")==="yes",editing:form.get("editing")==="yes"};
 }else if(key==="site")next.maintenance=form.get("paused")==="yes";
 else {
  if(!/^[a-f0-9]{32}$/.test(key)||!accounts.get(key)||accounts.get(key).login)return false;
  next.limits[key]={chat:form.has("chat"),editing:form.has("editing")};
 }
 next.controlLog=[{time:Date.now(),actor:profiles.id(),scope:key==="site"?"Maintenance":key==="schedule"?"Schedule":"Linked profile limits"},
   ...(policy.controlLog||[])].filter(h=>Date.now()-h.time<30*day).slice(0,100);
 commit(next);return true;
}
function record(result){
 const key=profiles.id(),old=status.get(key);
 status.set(key,{result,verified:result==="Verified"?Date.now():old?.verified});
}
function connection(row){
 const state=status.get(row.id);
 if(!row.token)return "Reconnect needed";
 return (state?.result||"Saved · unchecked since restart")+(state?.verified?(state.result==="Verified"?" · ":" · Last verified ")+new Date(state.verified).toISOString().slice(0,16).replace("T"," ")+" UTC":"");
}
function prefs(value){
 const file=path.join(profiles.directory(),"display-preferences.json");
 if(value===undefined){try{const p=read(file,null);return p&&[0,1,2].includes(p.room)&&[0,1,2,3].includes(p.finish)?{room:p.room,finish:p.finish}:null}catch{return null}}
 const {room,finish}=value;
 if(room>2||finish>3||![room,finish].every(v=>Number.isInteger(v)&&v>=0&&v<=50))return false;
 sec.atomic(file,{room,finish});return true;
}
function dashboard(accounts,esc,credentials,sessions,mainPortrait,decorate=(_,html)=>html){
 const latest=require("./restore").points().find(p=>!p.undo);
 const rows=accounts.all(),inv=accounts.invitations(),{status:state}=require("./invitations");
 const uses=inv.flatMap(i=>i.uses.map(u=>({...u,label:i.label}))).sort((a,b)=>b.at-a.at);
 const form=(id,body)=>`<form method="post" action="/security/controls"><input type="hidden" name="account" value="${id}">${body}${credentials(id)}<button>Save controls</button></form>`;
 const check=(k,label,on)=>`<label><input type="checkbox" name="${k}" value="yes" ${on?"checked":""}> ${label}</label>`;
 const metric=(n,t)=>`<article><b>${n}</b><small>${t}</small></article>`;
 const names=new Map(rows.map(r=>[r.id,r.name]));
 const sessionCounts=new Map();
 for(const s of sessions)sessionCounts.set(s.account,(sessionCounts.get(s.account)||0)+1);
 const history=(policy.history||[]).filter(h=>h.time>Date.now()-30*day);
 const actionLog=h=>`<article class="log28"><div><strong>@${esc(names.get(h.id)||"Removed")}</strong> · ${labels[h.op]}</div>
 <time>${stamp(h.time)}${h.until?" · "+expiry(h.until):""}</time><p>By ${esc(names.get(h.actor)||"Unrecorded administrator")}</p></article>`;
 const memberForm=row=>{
   const id=row.id,p=policy.limits[id]||{};
   const options=["warn",...(active(p.warn)?["clear"]:[]),"chat",...(active(p.chat)?["unmute"]:[]),"editing",...(active(p.editing)?["enable"]:[]),"signout","suspend",...(active(p.suspend)?["restore"]:[])];
   return `<div class="conditions28">${notices(id).map(text=>"<p>"+esc(text)+"</p>").join("")}</div>
   <form class="action28" method="post" action="/security/moderate">
    <input type="hidden" name="account" value="${id}"><input type="hidden" name="revision" value="${p.revision||0}">
    <label>Action<select required name="operation"><option value="">Choose an action</option>${options.map(op=>`<option value="${op}">${labels[op]}</option>`).join("")}</select></label>
    <label class="duration28">Restriction duration<select name="duration"><option value="1">1 hour</option><option value="24" selected>24 hours</option><option value="168">7 days</option><option value="720">30 days</option><option value="indefinite">Until lifted</option></select></label>
    <p class="explain28" aria-live="polite">Warnings last seven days. Suspensions sign out all devices. Restoring access keeps other restrictions in place.</p>
    <label>Reason<input required minlength="3" maxlength="240" name="reason" placeholder="Why this action?"></label>
    <small>Members see reasons for active restrictions and warnings. Keep personal details out.</small>
    ${credentials("action-"+id)}
    <label class="confirm28"><input type="checkbox" required name="confirm" value="yes"> Confirm action for @${esc(row.name)}</label>
    <button>Apply action</button>
   </form>`;
 };
 return `<div class="ops">
 <div class="gauges">${metric(rows.filter(x=>x.login).length,"Members")}${metric(sessions.length,"Sessions")}${metric(inv.filter(x=>state(x)==="Active").length,"Open invitations")}${metric(rows.filter(r=>permissions(r.id).suspended).length,"Suspended")}</div>
 <div class="adminGrid" id="members34">
 <section class="centre"><h3><em>01</em>Profiles</h3>
 <div class="filters28"><input type="search" id="search28" aria-label="Search profiles" placeholder="Find a username"><select id="filter28" aria-label="Filter profiles"><option value="all">All profiles</option><option value="limited">Restricted</option><option value="suspended">Suspended</option><option value="warned">Warned</option><option value="member">Members</option></select></div><span id="count28" role="status"></span>
 ${rows.map(row=>{const p=permissions(row.id);const flags=[row.login?"member":"",p.suspended?"suspended":"",p.editing||p.chat?"limited":"",active(policy.limits[row.id]?.warn)?"warned":""].join(" ");
 return `<details class="person28" id="profile-${row.id}" data-name="${esc(row.name)}" data-state="${flags}"><summary>${decorate(row.id,`<i class="rosterFace" aria-hidden="true">${esc(row.name.slice(0,1).toUpperCase())}${row.token?`<img loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="${row.id==="main"?esc(mainPortrait):"/security/admin/portrait/"+row.id}">`:""}</i>`)}<b>@${esc(row.name)}</b><small>${row.id==="main"?"Owner":p.suspended?"Suspended":p.chat||p.editing?"Restricted":active(policy.limits[row.id]?.warn)?"Warned":row.login?"Member":"Linked"}</small></summary>
 <p>${connection(row)} · ${sessionCounts.get(row.id)||0} active sessions</p>${row.id==="main"?"":row.login?memberForm(row):form(row.id,check("editing","Pause avatar saves",p.editing)+check("chat","Pause friend requests and chat",p.chat))}</details>`}).join("")}</section>
 <div><section class="centre"><h3><em>02</em>Service health</h3><p>Admin profile backup · ${latest?Math.floor((Date.now()-latest.stamp)/60000)+" min ago":"No restore point"}</p><div class="pulse18"><b>Web online</b><span>${Math.floor(process.uptime()/60)} min uptime · ${Math.round(process.memoryUsage().rss/1048576)} MB</span></div>
 <p>Release ${/^[a-f0-9]{40}$/i.test(process.env.RAILWAY_GIT_COMMIT_SHA||"")?process.env.RAILWAY_GIT_COMMIT_SHA.slice(0,8):"unknown"} · Started ${new Date(Date.now()-1000*process.uptime()).toISOString().slice(0,16).replace("T"," ")} UTC</p>
 <p>Connections checked since restart · ${[...status.values()].filter(x=>x.result==="Verified").length} currently verified of ${status.size} checked</p>
 <details><summary>Maintenance · ${policy.maintenance?"On":"Off"}</summary>${form("site",check("paused","Pause member studio access",policy.maintenance)+"<p>Main and account security remain available. Open pages may still show cached content.</p>")}</details></section>
 <section class="centre"><h3><em>03</em>Registrations</h3>
 <a class="invite18" href="/security/invitations">Manage invitations →</a>
 ${uses.slice(0,20).map(u=>`<p class="sub"><b>${esc(names.get(u.account)||"Deleted account")}</b> · ${esc(u.label||"Invitation")} · ${new Date(u.at).toISOString().slice(0,10)}</p>`).join("")||"<p>No registrations yet.</p>"}</section></div>
 </div>
 <section class="centre review28"><h3><em>04</em>Action history</h3>
 <p>Last 30 days · up to 300 member actions · UTC</p>
 <div>${(policy.controlLog||[]).filter(h=>Date.now()-h.time<30*day).map(h=>"<p>"+stamp(h.time)+" · "+esc(h.scope)+" · "+esc(names.get(h.actor)||"Administrator")+"</p>").join("")}</div>
 <div>${history.map(actionLog).join("")||"<p>No member actions recorded.</p>"}</div></section></div>`;
}
module.exports={schedule,moderate,notices,prune,permissions,change,record,connection,dashboard,prefs};
