"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),sec=require("./security");
const file=path.join(process.env.DATA_DIR||"/data","privacy-office.json"),purpose="privacy-office-1";
const DAY=86400000;
const links='<nav class="policyLinks" aria-label="Site information"><a href="/privacy">Privacy</a><a href="/cookies">Cookies</a><a href="/terms">Terms</a><a href="/contact">Contact</a></nav>';
function read(){
 try{return sec.unseal(JSON.parse(fs.readFileSync(file,"utf8")),purpose)}
 catch(e){if(e.code==="ENOENT")return {owner:"",email:"",company:"",cases:[]};throw e}
}
function save(data){sec.atomic(file,sec.seal(data,purpose))}
function prune(){
 const data=read(),keep=data.cases.filter(r=>!r.closed||r.closed>Date.now()-90*DAY);
 if(keep.length!==data.cases.length)save({...data,cases:keep});
}
const kinds=["Privacy complaint","Access or export","Correction","Deletion","Objection or restriction","Accessibility","Copyright or safety","Other"];
const field=(form,key)=>String(form.get(key)||"").trim();
function submit(form){
 const kind=field(form,"kind"),email=field(form,"email"),text=field(form,"message");
 if(!kinds.includes(kind)||!valid(email)||!text||text.length>1800)return null;
 const data=read();
 if(data.cases.length>=500)return false;
 const id=crypto.randomBytes(8).toString("hex");
 data.cases.unshift({id,kind,email,text,created:Date.now(),closed:0});
 save(data);
 return id;
}
function valid(s){return s.length<=254&&/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(s)}
function update(form){
 const d=read(),id=field(form,"ticket");
 if(id){
   const r=d.cases.find(row=>row.id===id);
   if(!r)return false;
   r.closed=r.closed?0:Date.now();
 }else{
   const owner=field(form,"owner"),email=field(form,"email"),company=field(form,"company");
   if(!owner||owner.length>120||!valid(email)||company.length>500)return false;
   Object.assign(d,{owner,email,company});
 }
 save(d);return true;
}
function office(esc,fields){
 const d=read();
 const form=(id,body,action)=>`<form method="post" action="/security/privacy">${body}${fields(id)}<button>${action}</button></form>`;
 return `<section class="centre office20" id="office"><h3><em>04</em>Privacy &amp; contact</h3>
 <p>${d.cases.filter(c=>!c.closed).length} open · Check regularly. Reply separately to the supplied email. Verify identity proportionately before releasing information. Never request passwords or tokens.</p>
 <details><summary>Public operator details · ${d.owner?"Configured":"Action needed"}</summary>
 <p>Published on all notices. Use official business contact details. For a company, include registered name, number, office and jurisdiction. Do not enter a private home address here.</p>
 ${form("operator",`<label>Operator name<input required name="owner" maxlength="120" value="${esc(d.owner)}"></label><label>Public email<input required type="email" name="email" maxlength="254" value="${esc(d.email)}"></label><label>Business disclosures<textarea name="company" maxlength="500">${esc(d.company)}</textarea></label>`,"Publish details")}</details>
 ${d.cases.map(r=>`<details><summary>${r.closed?"Closed":"Open"} · ${esc(r.kind)} · ${new Date(r.created).toISOString().slice(0,10)}</summary>
 <p>${esc(r.id)} · ${esc(r.email)}</p><p class="case20">${esc(r.text)}</p>${form(r.id,`<input type="hidden" name="ticket" value="${r.id}">`,r.closed?"Reopen":"Mark resolved")}</details>`).join("")}
 <p>Investigate complaints promptly and communicate the outcome without undue delay. Rights requests usually require a response within one calendar month. Closing a case does not send a reply.</p></section>`;
}
function notice(route,esc){
 const d=read();
 const operator=`<aside><b>${esc(d.owner||"Locker · private studio operator")}</b>
 ${d.email?`<p>${esc(d.email)}</p>`:""}${d.company?`<p class="case20">${esc(d.company)}</p>`:""}
 <a href="/contact">Contact the operator</a></aside>`;
 const pages={
 "/privacy":`<h2>Privacy notice</h2>
 <p>Locker is an independent avatar editor. If you connect an account, Locker can read and change its avatar. Use only your own account. Other members cannot browse your wardrobe. The administrator can see your username, Bitmoji portrait, connection status and registration details, and pause features.</p>
 ${operator}
 <h3>What we use and why</h3>
 <p>To provide the account and editing services you request, we use your Locker name, password verifier, optional sign-in protection, invitation, encrypted connection token, avatar settings returned by Bitmoji, outfits, collections and changes. Without a valid connection you cannot use live editing. Our intended basis is performance of the service agreement where necessary to provide it.</p>
 <p>To protect accounts and operate this private service we use device type, sign-in and session times, security events, connection fingerprints, invitation activity and administrator controls. We rely on legitimate interests in security and access management. Hosting involves processing IP addresses and request data. We use support messages to resolve requests, and comply with legal obligations when handling statutory rights and complaints.</p>
 <p>Administrators can warn members, restrict chat or avatar saves, suspend access and sign out devices. We keep active restrictions and their reasons until they expire or are lifted. We retain up to 300 recent member actions for 30 days to review decisions. You can request a review using <a href="/contact">Contact</a>.</p>
 <p>Owner passkeys store a public key and device label. Verification takes place on the device. We count daily member activity using date-specific pseudonymous identifiers and retain up to 30 daily summaries. Encrypted wardrobe snapshots rotate weekly, with one previous version reserved per restored category for undo.</p>
 <h3>Friends and messages</h3>
 <p>You can explicitly share one collection snapshot with accepted friends. The snapshot stays available until replaced or unshared, even if the originals are deleted or the profile bio is hidden. You can show a bio and three featured outfits to accepted friends. Outfits sent in chat contain clothing and accessory selections. They follow the message retention period.</p>
 <p>Friend requests are optional and switched off initially. When you enable requests, registered members who know your exact username can request a connection. Sending a request shares your username. Accept only people you know. Accepted friends can see your current Bitmoji portrait, rendered by Bitmoji using your appearance IDs, and exchange messages and outfits. We process usernames, requests, messages and read status to provide this feature, and reports, blocks and request limits to prevent abuse.</p>
 <p>Messages are encrypted in storage, not end-to-end. We keep up to 1,500 messages per conversation for 1, 7 or 30 days. Group members including new joiners can read retained history, including media, and see each other’s usernames. Leaving does not erase prior group messages. Blocking also leaves shared groups. Optional presence, read receipts and status are shared with friends. Push notifications use your browser’s push service and can show previews when enabled. Drafts and pending text use browser tab storage. Media is encrypted on disk and unused files are pruned during cleanup. Scheduled cleanup removes messages and reports after 30 days, requests after seven days and request limits after one day. Removing or blocking a friend clears the conversation for both people. Blocks remain until unblocked or an account is deleted. Reporting shares the selected message and both usernames with the administrator. Reports can remain after a conversation is removed. You can also <a href="/contact">contact the operator</a>.</p>
 <h3>Who receives data</h3>
 <p>Railway hosts the service. Snap and Bitmoji receive connection requests and avatar changes. Your browser requests previews from their servers, which receive your IP address and avatar options. See <a href="https://values.snap.com/privacy/privacy-policy" rel="noreferrer">Snap’s privacy policy</a>. Providers may process data outside the UK. Ask us about processing locations and applicable safeguards. We do not sell your information or serve targeted ads.</p>
 <h3>How long</h3>
 <p>Account data and collections remain while the account is kept. Disconnecting removes the saved connection from the active profile. Security history keeps up to 250 events per profile, token history up to 30 entries, and collection checkpoints rotate through seven weekday slots. Some administrative records, fingerprints and provider backups may remain after deletion. Support cases stay until resolved and are scheduled for deletion 90 days after closure. See <a href="/cookies">device storage</a> for browser data.</p>
 <h3>Your choices</h3>
 <p>Use <a href="/security">Security</a> to end sessions, clear browser data or delete an independent account. You can ask to see, correct, erase, restrict or transfer your data, object to processing, or withdraw consent where used. Rights depend on the circumstances. <a href="/contact">Make a request or complaint</a> even if locked out. You may also complain to the <a href="https://ico.org.uk/make-a-complaint/" rel="noreferrer">Information Commissioner’s Office</a>.</p>
 <p>If you’re young or unsure what a connection permits, stop and ask a trusted adult before linking. Keep sign-in and connection details private.</p>`,
 "/cookies":`<h2>Cookies &amp; storage</h2>
 <p>Locker uses first-party security and sign-in cookies. There are no advertising or analytics cookies in the Locker app.</p>
 <h3>Account security</h3>
 <p>__Host-locker keeps you signed in for up to eight hours, with a 30-minute idle limit. Selecting Remember me extends this to 30 days. Owner sessions persist until sign-out or revocation, with a device cookie renewed for up to 400 days. __Host-lkr- cookies recognise browsers for new-device warnings for 90 days.</p>
 <p>__Host-enrol lasts up to 30 minutes for setup. __Host-locker-check lasts five minutes for verification. The optional __Host-locker-profiles shortcut lasts 30 days and can display your name and Bitmoji after sign-out. Remove the shortcut from sign-in or leave it off on shared devices.</p>
 <h3>On your device</h3>
 <p>If you choose device restore when verifying the owner account, Locker stores a non-exportable signing key in this browser. It can restore that session for 30 days if the cookie is lost. Signing out or revoking the session ends this access. Use it only on a private device.</p>
 <p>Browser storage keeps the time you last marked notifications seen, drafts, recent choices, settings, Code index notes, searches and favourites. These can persist until removed. Clear site data in your browser or use Security → Clear this browser. Save unsynced work first. Blocking security cookies can prevent sign-in.</p>${operator}`,
 "/terms":`<h2>Terms of use</h2>
 <p>Locker is an independent, invitation-based avatar studio. It is not affiliated with or endorsed by Snap. Snapchat and Bitmoji belong to their respective owners. These terms do not grant rights to their artwork, APIs or accounts.</p>
 <h3>Your account</h3>
 <p>Use only an account you own and are permitted to connect under the <a rel="noreferrer" href="https://www.snap.com/terms">applicable Snap terms</a>. Meet their age requirements and obtain any required permission. Never share a password, recovery code or connection token. Do not misuse someone else’s account, bypass access controls, interfere with the service or infringe rights.</p>
 <h3>Editing and collecting</h3>
 <p>Review changes before saving. Saving can change your connected avatar. Availability depends on the external service. Do not harass, threaten or impersonate others, send sexual content or request private information. Use Report or Block in Connect, or contact the operator if you feel unsafe. Use only material you have permission to use.</p>
 <p>Access may be limited for security, misuse or maintenance. You can stop using Locker, disconnect your avatar and request deletion. Nothing here excludes rights or liability that cannot lawfully be excluded. <a href="/contact">Report a problem, accessibility barrier or rights concern</a>.</p>${operator}`,
 "/contact":`<h2>Contact Locker</h2><p>Send a request or complaint directly to the administrator. No login is required. Include only what we need. Never send tokens, passwords, private codes or identity documents.</p>
 <form method="post" action="/contact"><label>Topic<select name="kind">${kinds.map(k=>`<option>${k}</option>`).join("")}</select></label>
 <label>Reply email<input type="email" name="email" maxlength="254" autocomplete="email" required></label>
 <label>Message<textarea name="message" rows="6" maxlength="1800" required></textarea></label>
 <p>Your email and message are kept for handling your case. See <a href="/privacy">Privacy</a>. You’ll receive a reference on screen. Keep it for follow-up.</p>
 <button class="primary">Send to administrator</button></form>${operator}`
 };
 return `<article class="notice20"><a href="/">← Locker</a>${pages[route]}<small>Updated 16 December 2026</small></article>`;
}
module.exports={links,notice,submit,office,update,prune};
