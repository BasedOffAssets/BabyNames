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
 return {...policy.limits[id],maintenance:policy.maintenance};
}
function change(form,accounts){
 const key=form.get("account"),next={...policy,limits:{...policy.limits}};
 if(key==="site")next.maintenance=form.get("paused")==="yes";
 else {
  if(!/^[a-f0-9]{32}$/.test(key)||!accounts.get(key))return false;
  next.limits[key]={cards:form.has("cards"),editing:form.has("editing")};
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
 return (state?.result||"Saved · unchecked since restart")+(state?.verified?" · Last verified "+new Date(state.verified).toISOString().slice(0,16).replace("T"," ")+" UTC":"");
}
function prefs(value){
 const file=path.join(profiles.directory(),"display-preferences.json");
 if(value===undefined){try{const p=read(file,null);return p&&[0,1,2].includes(p.room)&&[0,1,2,3].includes(p.finish)?{room:p.room,finish:p.finish}:null}catch{return null}}
 const {room,finish}=value;
 if(room>2||finish>3||![room,finish].every(v=>Number.isInteger(v)&&v>=0&&v<=50))return false;
 sec.atomic(file,{room,finish});return true;
}
function dashboard(accounts,esc,credentials,prints,sessions){
 const rows=accounts.all(),inv=accounts.invitations(),{status:state}=require("./invitations");
 const uses=inv.flatMap(i=>i.uses.map(u=>({...u,label:i.label}))).sort((a,b)=>b.at-a.at);
 const form=(id,body)=>`<form method="post" action="/security/controls"><input type="hidden" name="account" value="${id}">${body}${credentials(id)}<button>Save controls</button></form>`;
 const check=(k,label,on)=>`<label><input style="width:auto" type="checkbox" name="${k}" value="yes" ${on?"checked":""}> ${label}</label>`;
 const metric=(n,t)=>`<article><b>${n}</b><small>${t}</small></article>`;
 return `<main class="ops"><a href="/security">← Security Centre</a><h2>Administration</h2>
 <p>MAIN　 /　 MOTOR CLUB</p>
 <div class="gauges">${metric(rows.filter(x=>x.login).length,"Member accounts")}${metric(sessions,"Active sessions")}${metric(inv.filter(x=>state(x)==="Active").length,"Active invitations")}${metric(uses.length,"Registrations")}</div>
 <a href="/security/invitations">Manage invitations ↗</a>
 <h3>Service health</h3><p>Web online · ${Math.floor(process.uptime()/60)} min uptime · ${Math.round(process.memoryUsage().rss/1048576)} MB RAM</p>
 <p>Daily press · ${prints.list()[0]?.date===prints.day()?"Published today":"Waiting for today’s print"} · ${prints.list().length} available</p>
 <details><summary>Maintenance · ${policy.maintenance?"On":"Off"}</summary>${form("site",check("paused","Pause member studio access",policy.maintenance)+"<p>Main and account security remain available. Already open pages may still show cached content.</p>")}</details>
 <h3>Profiles</h3><p>Checked controls pause access. Changes require Main confirmation.</p>
 ${rows.map(row=>{const p=permissions(row.id);return `<details><summary>${esc(row.name)} · ${row.id==="main"?"Owner":row.login?"Member":"Linked"}</summary><p>${connection(row)}</p>${row.id==="main"?"":form(row.id,check("editing","Pause avatar saves",p.editing)+check("cards","Pause Card Room and binder sync",p.cards))}</details>`}).join("")}
 <h3>Latest registrations</h3>${uses.slice(0,20).map(u=>`<p>${esc(accounts.get(u.account)?.name||"Deleted account")} · ${esc(u.label||"Invitation")} · ${new Date(u.at).toISOString().slice(0,10)}</p>`).join("")||"No registrations yet."}</main>`;
}
module.exports={permissions,change,record,connection,dashboard,prefs};
