"use strict";
const fs=require("node:fs"),path=require("node:path"),sec=require("./security"),profiles=require("./profiles");
const root=process.env.DATA_DIR||"/data",policyFile=path.join(root,"controls.json");
function read(file,fallback){
 try{return JSON.parse(fs.readFileSync(file,"utf8"))}
 catch(e){if(e.code==="ENOENT")return fallback;throw e}
}
let policy=read(policyFile,{maintenance:false,limits:{}});
const status=new Map();
function permissions(id){
 if(id==="main")return {};
 const {editing,chat}=policy.limits[id]||{};return {editing,chat,maintenance:policy.maintenance};
}
function change(form,accounts){
 const key=form.get("account"),next={...policy,limits:{...policy.limits}};
 if(key==="site")next.maintenance=form.get("paused")==="yes";
 else {
  if(!/^[a-f0-9]{32}$/.test(key)||!accounts.get(key))return false;
  next.limits[key]={chat:form.has("chat"),editing:form.has("editing")};
 }
 sec.atomic(policyFile,next);policy=next;return true;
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
function dashboard(accounts,esc,credentials,sessions,mainPortrait){
 const rows=accounts.all(),inv=accounts.invitations(),{status:state}=require("./invitations");
 const uses=inv.flatMap(i=>i.uses.map(u=>({...u,label:i.label}))).sort((a,b)=>b.at-a.at);
 const form=(id,body)=>`<form method="post" action="/security/controls"><input type="hidden" name="account" value="${id}">${body}${credentials(id)}<button>Save controls</button></form>`;
 const check=(k,label,on)=>`<label><input style="width:auto" type="checkbox" name="${k}" value="yes" ${on?"checked":""}> ${label}</label>`;
 const metric=(n,t)=>`<article><b>${n}</b><small>${t}</small></article>`;
 const names=new Map(rows.map(r=>[r.id,r.name]));
 return `<div class="ops">
 <div class="gauges">${metric(rows.filter(x=>x.login).length,"Members")}${metric(sessions,"Sessions")}${metric(inv.filter(x=>state(x)==="Active").length,"Open invitations")}${metric(uses.length,"Registrations")}</div>
 <div class="adminGrid">
 <section class="centre"><h3><em>01</em>Profiles</h3>
 <p>Select a profile to manage access. Checked controls pause that feature.</p>
 ${rows.map(row=>{const p=permissions(row.id);return `<details><summary><i class="rosterFace" aria-hidden="true">${esc(row.name.slice(0,1).toUpperCase())}${row.token?`<img loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="${row.id==="main"?esc(mainPortrait):"/security/admin/portrait/"+row.id}">`:""}</i><b>@${esc(row.name)}</b><small>${row.id==="main"?"Owner":row.login?"Member":"Linked"}</small></summary>
 <p>${connection(row)}</p>${row.id==="main"?"":form(row.id,check("editing","Pause avatar saves",p.editing)+check("chat","Pause friend requests and chat",p.chat))}</details>`}).join("")}</section>
 <div><section class="centre"><h3><em>02</em>Service health</h3><div class="pulse18"><b>Web online</b><span>${Math.floor(process.uptime()/60)} min uptime · ${Math.round(process.memoryUsage().rss/1048576)} MB</span></div>
 <details><summary>Maintenance · ${policy.maintenance?"On":"Off"}</summary>${form("site",check("paused","Pause member studio access",policy.maintenance)+"<p>Main and account security remain available. Open pages may still show cached content.</p>")}</details></section>
 <section class="centre"><h3><em>03</em>Registrations</h3>
 <a class="invite18" href="/security/invitations">Manage invitations →</a>
 ${uses.slice(0,20).map(u=>`<p class="sub"><b>${esc(names.get(u.account)||"Deleted account")}</b> · ${esc(u.label||"Invitation")} · ${new Date(u.at).toISOString().slice(0,10)}</p>`).join("")||"<p>No registrations yet.</p>"}</section></div>
 </div></div>`;
}
module.exports={permissions,change,record,connection,dashboard,prefs};
