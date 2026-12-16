"use strict";
const crypto = require("node:crypto");
const sec = require("./security");

function status(row, now=Date.now()) {
  if(row.revoked) return "Revoked";
  if(row.limit && row.uses.length>=row.limit) return "Used";
  if(row.expires && row.expires<=now) return "Expired";
  return "Active";
}
function hash(code) {
  return sec.digest(code.trim().toUpperCase().replace(/[\s-]/g,"")).toString("hex");
}
function batch(form) {
  const quantity=Number(form.get("quantity")), hours=Number(form.get("hours"));
  const limit=Number(form.get("limit")), label=(form.get("label")||"").trim();
  if(!form.get("limit") || !form.get("hours") || !Number.isSafeInteger(limit) || limit<0 ||
     !Number.isInteger(quantity) || quantity<1 || quantity>100 || label.length>64 ||
     ![0,1,24,168].includes(hours))return null;
  const created=Date.now(), expires=hours ? created+hours*3600000 : null;
  const codes=[], rows=[];
  for(let i=0;i<quantity;i++){
    const code="LKR-"+crypto.randomBytes(12).toString("hex").toUpperCase().match(/.{4}/g).join("-");
    codes.push(code);
    rows.push({id:crypto.randomUUID(),hash:hash(code),suffix:code.slice(-6),label,limit,created,expires,uses:[]});
  }
  return {codes,rows};
}
const date=ms=>new Date(ms).toISOString().slice(0,16).replace("T"," ")+" UTC";
function dashboard(accounts,esc,credentials,url,codes=[]) {
  const rows=accounts.invitations();
  const active=rows.filter(r=>status(r)==="Active").length;
  const pages=Math.max(1,Math.ceil(rows.length/20));
  const current=Math.min(pages,Math.max(1,parseInt(new URL(url,"https://locker.invalid").searchParams.get("page"),10)||1));
  const link=(n,text)=>'<a href="/security/invitations?page='+n+'">'+text+'</a>';
  const cards=rows.slice((current-1)*20,current*20).map(row=>{
    const state=status(row);
    const history=row.uses.map(use=>'<p>'+esc(accounts.get(use.account)?.name||"Deleted account")+' · '+date(use.at)+'</p>').join("");
    return `<article class="ticket"><div class="part"><b>${esc(row.label||"Invitation")} · …${row.suffix}</b><strong class="${state}">${state}</strong></div>
      <p>${row.uses.length} / ${row.limit||"Unlimited"} uses · ${row.expires?"Expires "+date(row.expires):"No expiry"}</p>
      <small>Issued ${date(row.created)}</small>
      ${history?'<details><summary>Registrations ('+row.uses.length+')</summary>'+history+'</details>':""}
      ${state==="Active"?`<details><summary>Revoke code</summary><form method="post" action="/security/invitation-revoke">
      <p>Stops new and unfinished registrations. Existing logins stay active.</p>
      <input type="hidden" name="id" value="${row.id}">${credentials(row.id)}<button class="danger">Confirm revocation</button></form></details>`:""}</article>`;
  }).join("");
  return `<a href="/security">← Security Centre</a><div class="serviceMark">MAIN · PRIVATE ACCESS</div>
    <h2>Invitation Manager</h2>
    ${codes.length?`<section class="centre"><h3>Save your setup codes</h3><p>Shown once. Share each code privately with its recipient.</p>
      <pre id="newCodes">${codes.join("\n")}</pre><button type="button" class="primary" data-copy-codes>Copy all codes</button></section>`:""}
    <section class="centre"><h3><em>01</em>Generate setup codes</h3>
    <p>Only completed registrations count. Each code has its own limit.</p>
    <form method="post" action="/security/invitation-create">
    <div class="inviteGrid">
      <label>Label (optional)<input name="label" maxlength="64" placeholder="Friends" autocomplete="off"></label>
      <label>Quantity<input type="number" name="quantity" min="1" max="100" value="1" required></label>
      <label>Uses per code (0 for unlimited)<input type="number" name="limit" min="0" value="1" required></label>
      <label>Expires after<select name="hours"><option value="1">1 hour</option><option value="24" selected>24 hours</option><option value="168">7 days</option><option value="0">Never</option></select></label>
    </div>${credentials("generate")}<button class="primary">Generate codes</button></form></section>
    <section class="centre"><h3><em>02</em>Invitations</h3>
    <p>${active} active · ${rows.length} issued · ${rows.reduce((n,r)=>n+r.uses.length,0)} registrations</p>
    ${cards||"<p>Your first batch will appear here.</p>"}
    <nav class="part">${current>1?link(current-1,"← Newer"):""} Page ${current} of ${pages} ${current<pages?link(current+1,"Older →"):""}</nav></section>`;
}
module.exports={batch,hash,status,dashboard};
