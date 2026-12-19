"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const auth = require("./access");
const policy = require("./password-policy");
const sec = require("./security");
const profiles = require("./profiles");
const { fetchAvatar } = require("./bitmoji");
const { filter } = require("./private-studio");
const digest = value => sec.digest(value).toString("hex");
const grantPurpose="locker-invitation-v2";
const username = form => {const text=(form.get("username")||"").trim();return /^[A-Za-z0-9_]+$/.test(text)?text.toLowerCase():"";};
const button = label => `<button class="joinNext">${label} →</button>`;
const field = (label, name, type="text", auto="off", extra="required") =>
  `<label for="join-${name}">${label}</label><div class="field"><input id="join-${name}" name="${name}" type="${type}" autocomplete="${auto}" ${extra}></div>`;
const nameField = field("Locker username","username","text","username",'required minlength="1" maxlength="128" pattern="[a-zA-Z0-9_]{1,128}" autocapitalize="none"');
const remember = '<label class="remember"><input name="remember" type="checkbox" value="yes">Remember me for 30 days</label>';
function create({decorateShortcut=(_,html)=>html,locked, vault, resetSessions, accounts, render, send, issue, readForm, session, previewUrl, esc}) {
  const purpose = "locker-profile-picker-v1";
  const cookie = "__Host-locker-profiles";
  const cookieAttrs = "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=";
  const duration = 30*86400;
  function shortcuts(req) {
    const raw = /(?:^|;\s*)__Host-locker-profiles=([A-Za-z0-9_-]{1,2500})(?:;|$)/.exec(req.headers.cookie || "")?.[1];
    if(!raw) return [];
    try {
      const list = sec.unseal({box:Buffer.from(raw,"base64url").toString("base64")},purpose);
      return list.filter(x=>x.until>Date.now() && (x.id==="main" || accounts.get(x.id)?.login));
    } catch {return [];}
  }
  function pickerCookie(req,form,id) {
    const previous = shortcuts(req);
    if(!form.has("showProfile") && !previous.some(x=>x.id===id))return null;
    const rows=previous.filter(x=>x.id!==id);
    if(form.get("showProfile")==="yes")rows.unshift({id,until:Date.now()+duration*1000});
    if(!rows.length)return cookie+"="+cookieAttrs+"0";
    const data=sec.seal(rows.slice(0,12),purpose);
    return cookie+"="+Buffer.from(data.box,"base64").toString("base64url")+cookieAttrs+duration;
  }
  // Only store filtered cosmetic options. No token, email or upstream identifier.
  const portraitFile=()=>path.join(profiles.directory(),"portrait.json");
  function photo(avatar) {
    return {gender:avatar.gender,style:avatar.style,option_ids:filter(avatar.option_ids)};
  }
  function portrait(key) {
    try {
      return profiles.run(key,()=>sec.unseal(JSON.parse(fs.readFileSync(portraitFile(),"utf8")),purpose+key),true);
    } catch {return null;}
  }
  function refresh(req,avatar,creating=false) {
    const key=profiles.id();
    if(!creating && !shortcuts(req).some(x=>x.id===key))return;
    try {
      const data=photo(avatar);
      if(JSON.stringify(portrait(key))!==JSON.stringify(data))
        sec.atomic(portraitFile(),sec.seal(data,purpose+key));
    } catch { /* A missing thumbnail must never block sign-in. */ }
  }
  const picture = data => data
    ? `<img referrerpolicy="no-referrer" alt="" src="${esc(previewUrl(data))}">`
    : '<img alt="" src="/sign.svg">';
  function suggestedName() {
    const names=["nova","comet","cosmo","orbit","racer","pixel","turbo","luna","echo","sunset","neon","juno"];
    const used=new Set(accounts.all().map(row=>row.name.toLowerCase()));
    let name;
    do {name=names[crypto.randomInt(names.length)]+"_"+crypto.randomInt(1000,100000);}
    while(used.has(name));
    return name;
  }
  const shortcutField = checked => `<label class="remember"><input type="checkbox" name="showProfile" value="yes" ${checked?"checked":""}>Show my name and Bitmoji here after sign-out</label>`;

  const pending = new Map();
  let running = 0;
  function allowed(req) {
    const ticket = /(?:^|;\s*)__Host-enrol=([a-f0-9]+)(?:;|$)/.exec(req.headers.cookie || "")?.[1];
    if (!ticket || locked())return false;
    try {
      const data = sec.unseal({box:Buffer.from(ticket,"hex").toString("base64")},grantPurpose);
      return data.until>Date.now() && (data.epoch||"")===auth.epoch() && accounts.available(data.id) && data;
    } catch {return false;}
  }
  function view(res, action, title, body, message="", status=200) {
    const signin = action.startsWith("/join/") ? '<a class="joinLink" href="/signin">Account sign-in</a>' : "";
    return send(res,status,render(action,title,body+signin,message));
  }
  function signup(req,res,error="",status=200) {
    if (!allowed(req)) return view(res,"/join/access","Private setup",
      '<p>Enter your invitation to create a Locker account. A use counts only when you finish setup.</p>'+
      field("Setup code","invite","password")+button("Continue"),error,status);
    return view(res,"/join/token","Connect Bitmoji",
      '<p>Step 1 of 2 · Use only your own Bitmoji token. It grants access to read and change your avatar. Never share it in messages. Locker verifies your avatar and stores the token encrypted when you finish. The administrator can see your name and portrait. Read <a href="/privacy">Privacy</a> and <a href="/terms">Terms</a> first.</p>'+
      field("Bitmoji token","token","password","off",'required maxlength="6000"')+button("Verify my avatar"),error,status);
  }
  function destination(req) {
    const url=new URL(req.url,"https://locker.invalid");
    const next=url.pathname==="/signin" ? url.searchParams.get("next") : url.pathname.slice(1);
    return next==="security/admin" || next==="security/invitations" || next==="security" || next==="connection" ? next : "studio";
  }
  function login(res,error="",status=200,showShortcuts=true) {
    const req=res.req;
    const rows=showShortcuts?shortcuts(req).map(x=>accounts.get(x.id)):[];
    const params=new URL(req.url,"https://locker.invalid").searchParams;
    const suffix=(params.has("switch")?"&amp;switch=1":"")+(destination(req)==="studio"?"":"&amp;next="+destination(req));
    const selected=rows[Number(params.get("pick")||0)] || rows[0];
    const usePicker=selected && !params.has("manual");
    const picker=usePicker ? `<div class="profileChoices" aria-label="Saved on this browser">
      ${rows.map((row,i)=>`<a href="/signin?pick=${i}${suffix}" ${row===selected?'aria-current="true"':""}>
        ${decorateShortcut(row.id,`<span>${picture(portrait(row.id))}</span>`)}<b>${esc(row.name)}</b></a>`).join("")}
      </div><input type="hidden" name="username" value="${esc(selected.name)}">
      <a class="joinLink" href="/signin?manual${suffix}">Use another account</a>
      ` :
      nameField+(rows.length ? `<a class="joinLink" href="/signin?pick=0${suffix}">Show saved profiles</a>` : "");
    const target=usePicker ? "/signin?pick="+rows.indexOf(selected) : "/signin?manual";
    const forget=usePicker ? `<div class="forget"><button name="remove" value="${selected.id}" formnovalidate>Remove this shortcut</button>
      <button name="forget" value="yes" formnovalidate>Clear saved profiles</button></div>` : '';
    return view(res,target+suffix,"Sign in",
      (usePicker?"":'<p>Enter your Locker username and password.</p>')+
      picker+field("Locker password","password","password","current-password")+
      shortcutField(usePicker)+remember+button("Continue")+forget+
      '<button class="useKey10" data-key-login type="button">Sign in with a passkey</button><small role="status"></small>'+
      '<a class="joinLink" href="/recover">Forgot name or password?</a>'+'<a class="joinLink" href="/join">Create account</a>',error,status);
  }
  // A pending check grants no studio access. Keep only the selected account
  // and sign-in preferences, never the password, until verification succeeds.
  const checks = new Map();
  function checkKey(req) {
    const raw = /(?:^|;\s*)__Host-locker-check=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || "")?.[1];
    return raw && digest(raw);
  }
  function askCode(res,check,error="") {
    return view(res,check.switching?"/signin?switch=1":"/signin","Verify sign-in",
      `<small data-until="${check.until}">Five minutes to verify</small>`+
      '<p>Enter the six-digit code from your authenticator or a single-use recovery code.</p>'+
      `<input type="hidden" name="challenge" value="${check.nonce}">`+
      field("Authenticator or recovery code","code","text","one-time-code",
        'required autofocus maxlength="32" autocapitalize="none" spellcheck="false"')+
      (check.id==="main"?'<label class="remember" data-trust style="display:none"><input type="checkbox" name="trust" value="yes">Trust this private device for 30 days</label><small data-trust-note hidden role="status">Restore Main without another code if this browser loses its cookie. Leave off on shared devices.</small>':"")+
      button("Open Locker")+'<a class="joinLink" href="/signin">Back to sign-in</a>',
      error,error ? 401 : 200);
  }
  function complete(req,res,id,options,resumeKey=null) {
    vault.clear("login:"+id);
    vault.clear("factor:"+id);
    const target=options.get("destination")==="security/admin"?"/security/admin":options.get("destination")==="security/invitations"?"/security/invitations":options.get("destination")==="security"?"/security":options.get("destination")==="connection"?"/connection":"/studio";
    if(id==="main")return profiles.run("main",()=>issue(req,res,target,options.get("remember")==="yes","main",false,pickerCookie(req,options,id),null,resumeKey));
    return profiles.run(id,()=>issue(req,res,target,options.get("remember")==="yes",
      id,false,pickerCookie(req,options,id)),true);
  }
  function verified(req,res,row,form){
        const factor=profiles.run(row.id,()=>sec.factor(),row.id!=="main");
        form.set("destination",destination(req));
        if (!factor) return complete(req,res,row.id,form);
        const raw=sec.random(), key=digest(raw);
        const options=new URLSearchParams({destination:destination(req)});
        for(const name of ["remember","showProfile"])
          if(form.get(name)==="yes") options.set(name,"yes");
        const check={id:row.id,switching:new URL(req.url,"https://locker.invalid").searchParams.has("switch"),credential:vault.get(row.id), nonce:sec.random(), factor:digest(factor.secret),
          options, until:Date.now()+300000, failures:0};
        if(checks.size>=100) checks.delete(checks.keys().next().value);
        checks.set(key,check);
        setTimeout(()=>checks.delete(key),300000).unref();
        res.setHeader("Set-Cookie","__Host-locker-check="+raw+cookieAttrs+"300");
        return askCode(res,check);
  }
  function verifyCheck(req,res,form,now) {
    const key=checkKey(req), check=checks.get(key);
    const expired=()=>login(res,"Please sign in again to request a new check.",401);
    if (!check || !sec.same(check.nonce,form.get("challenge")||"")) return expired();
    const row=accounts.get(check.id);
    if (now>=check.until || !row || vault.get(check.id)!==check.credential || !profiles.run(check.id,()=>{
      const factor=sec.factor();
      return factor && digest(factor.secret)===check.factor;
    },check.id!=="main")) {
      checks.delete(key);
      return expired();
    }
    if(vault.limited("factor:"+check.id))return send(res,429,"Please wait ten minutes before trying again.");
    const code=(form.get("code")||"").trim();
    if (!code || !profiles.run(check.id,()=>sec.verify(code),check.id!=="main")) {
      vault.audit(check.id,"Sign-in failed · verification");
      if (++check.failures>=5) {
        checks.delete(key);
        return expired();
      }
      return askCode(res,check,"That code didn’t work. Try a fresh code.");
    }
    checks.delete(key);
    // Only a successful Main second-factor verification can enrol a restore key.
    const keyData=check.id==="main"&&form.get("trust")==="yes"?form.get("deviceKey"):null;
    return complete(req,res,check.id,check.options,keyData);
  }
  function finish(res,nonce,error="",status=200) {
    const {avatar,suggestion,chosen,until}=pending.get(nonce);
    return view(res,"/join/finish","Create account",
      `<small data-until="${until}">Ten minutes to finish</small><div class="verifiedAvatar"><span>${picture(avatar)}</span><div><b>Bitmoji verified</b><p>Step 2 of 2 · Choose a new password for Locker.</p></div></div>
      <input type="hidden" name="nonce" value="${nonce}">`+
      field("Locker name · editable","username","text","username",`value="${esc(chosen||suggestion)}" minlength="3" maxlength="32" pattern="[a-zA-Z0-9_]{3,32}" autocapitalize="none"`)+
      '<small>Use 3–32 letters, digits or underscores. Reserved names are unavailable. It’s separate from your Snapchat username.</small>'+
      field("New Locker password · 15+ characters","password","password","new-password",'required minlength="15" maxlength="256"')+
      field("Repeat password","repeat","password","new-password",'required maxlength="256"')+
      shortcutField(false)+remember+'<p>By creating an account you agree to the <a href="/terms">Terms</a>. Read our <a href="/privacy">Privacy notice</a>.</p>'+button("Create account"),error,status);
  }
  async function handle(req,res,path) {
    if(path==="/recover")return recover(req,res);
    if (req.method === "GET") {
      if (path === "/join") return signup(req,res);
      if (path === "/signin") return login(res);
      if (path === "/join/security" && session(req)?.fresh && accounts.get()?.login) {
        const active=session(req);
        if(Date.now()-active.created>=300000) delete active.newKey;
        if(active.newKey)return view(res,"/join/ack","Recovery key",
          '<div class="saveKey"><b>Save your recovery key now</b><code>'+esc(active.newKey)+'</code><p>Store it privately. Available here for five minutes after registration or until you confirm. You can replace it later in Security.</p></div>'+
          '<label class="remember"><input required type="checkbox" name="saved" value="yes">I saved my key privately</label>'+button("Continue"));

        return view(res,"/security/start","Add security",
          `<p>Your Locker name is <strong>${esc(accounts.get().name)}</strong>. Save it for other devices. You can set up an authenticator now or later in Studio settings → Sign-in &amp; security.</p>`+
          '<input type="hidden" name="onboarding" value="yes">'+button("Set up authenticator")+
          '<a class="joinLink" href="/studio">Skip for now →</a>');
      }
      return send(res,303,"",{Location:"/"});
    }
    const form = await readForm(req);
    if(path==="/join/ack"){
      const active=session(req);
      if(!active?.fresh || form.get("saved")!=="yes")return send(res,303,"",{Location:"/join/security"});
      delete active.newKey;
      return send(res,303,"",{Location:"/join/security"});
    }
    if (path==="/signin" && form.get("forget")==="yes")
      return send(res,303,"",{Location:"/signin","Set-Cookie":cookie+"="+cookieAttrs+"0"});
    if(path==="/signin" && form.has("remove")){
      const next=pickerCookie(req,new URLSearchParams(),form.get("remove"));
      return send(res,303,"",{Location:"/signin",...(next?{"Set-Cookie":next}:{})});
    }
    const now = Date.now();
    for(const [k,p] of pending) if (p.until<=now) pending.delete(k);
    if (running>=4) return send(res,429,"Too many attempts. Try again later.");
    running++;
    try {
      if (path==="/signin") {
        if(["username","password","challenge","code"].some(k=>form.getAll(k).length>1))
          return login(res,"Check your username and password.",400,false);
        if(form.has("challenge")) return verifyCheck(req,res,form,now);
        checks.delete(checkKey(req));
        const name=username(form);
        const row=accounts.all().find(r=>(r.login || r.id==="main") && r.name.toLowerCase()===name);
        const scope=vault.loginScope(row,name);
        if(vault.limited(scope))return send(res,429,"Please wait ten minutes before trying again.");
        if (!await vault.verify(row?.id||"invalid",form.get("password")||"") || !row || accounts.get(row.id)?.name!==row.name) {
          if(row)vault.audit(row.id,"Sign-in failed");
          return login(res,"Check your username and password.",401);
        }
        vault.clear(scope);
        return verified(req,res,row,form);
      }
      if (path==="/join/access") {
        if(locked())return send(res,503,"Registrations paused.");
        if(vault.limited("setup:"+req.socket.remoteAddress,30))return send(res,429,"Please wait before trying again.");
        const row=accounts.lookup(form.get("invite")||"");
        if (!row)return signup(req,res,"Invalid, expired or unavailable setup code.",403);
        const until=Math.min(row.expires||Infinity,now+1800000);
        const proof=sec.seal({epoch:auth.epoch(),id:row.id,grant:sec.random(),until},grantPurpose);
        return send(res,303,"",{Location:"/join","Set-Cookie":"__Host-enrol="+Buffer.from(proof.box,"base64").toString("hex")+cookieAttrs+"1800"});
      }
      const ticket=allowed(req);
      if (!ticket) return signup(req,res,"Enter an active setup code.",403);
      if (path==="/join/token") {
        const token=(form.get("token")||"").trim();
        if(!/^[\x21-\x7e]{1,6000}$/.test(token))return signup(req,res,"Enter a valid token.",400);
        if(vault.limited("enrol:"+digest(req.headers.cookie||""),15) || pending.size>=40)return signup(req,res,"Finish an existing setup or wait ten minutes.",429);
        let avatar;
        try {
          avatar=await fetchAvatar(token);
          if(!Object.keys(filter(avatar.option_ids)).length)throw Error();
        } catch {

          return signup(req,res,"Avatar verification failed. Nothing was saved.",400);
        }
        if(locked())return send(res,503,"Registrations paused.");
        if(accounts.all().some(r=>r.token===token))
          return signup(req,res,"Already linked. Use the existing login.",409);
        const nonce=sec.random();
        pending.set(nonce,{grant:ticket.grant,token,avatar:photo(avatar),suggestion:suggestedName(),until:Math.min(ticket.until,now+600000)});
        const timer=setTimeout(()=>pending.delete(nonce),600000);
        timer.unref();
        return finish(res,nonce);
      }
      if(path!=="/join/finish")return send(res,404,"Unknown step");
      const nonce=form.get("nonce"), record=pending.get(nonce);
      if(!record || record.grant!==ticket.grant)return signup(req,res,"Setup expired. Verify your avatar again.",409);
      if(["username","nonce","password","repeat"].some(k=>form.getAll(k).length>1))return finish(res,nonce,"Enter one username.",400);
      const name=form.get("username")?require("./handles").parse(form.get("username"))||"":record.suggestion, value=form.get("password")||"";
      record.chosen=(form.get("username")||name).slice(0,32);
      if(!/^[a-z0-9_]{3,32}$/.test(name) || !auth.valid(value,form.get("repeat")) || value===record.token)
        return finish(res,nonce,"Choose an available username with 3–32 letters, digits or underscores and matching passwords of at least 15 characters.",400);
      if(policy.predictable(value,name))return finish(res,nonce,policy.guidance,400);
      const loginData=await auth.credential(value), newKey=auth.key();
      loginData.recovery=digest(newKey);
      if(locked() || !allowed(req) || !pending.has(nonce) || record.until<=Date.now() || accounts.all().some(r=>r.token===record.token))
        return signup(req,res,"Setup expired or already used.",409);
      if(accounts.taken(name))
        return finish(res,nonce,"Choose another Locker username.",409);
      pending.delete(nonce);
      const account=accounts.add(name,record.token,loginData,ticket.id);
      if(!account)return signup(req,res,"That invitation is no longer active.",409);
      if(form.get("showProfile")==="yes") profiles.run(account,()=>refresh(req,record.avatar,true),true);
      return profiles.run(account,()=>issue(req,res,"/join/security",form.get("remember")==="yes",account,true,pickerCookie(req,form,account),newKey),true);
    } finally {running--;}
  }
  function recoveryForm(res,error="",status=200){
    return view(res,"/recover","Recovery",
      '<p>Use the private recovery key from setup or Security. If you never saved one, check the profile picker or an already signed-in device.</p>'+
      field("Recovery key","key","password")+
      field("New password · 15+ characters","password","password","new-password",'required minlength="15" maxlength="256"')+
      field("Repeat password","repeat","password","new-password",'required minlength="15" maxlength="256"')+
      field("Authenticator or backup code if enabled","code","text","one-time-code",'maxlength="32"')+
      button("Reset password")+
      '<button class="findName" value="name" name="action" formnovalidate>Find my username →</button>'+
      '<a class="joinLink" href="/signin">Back to sign-in</a>',error,status);
  }
  async function recover(req,res){
    if(req.method==="GET")return recoveryForm(res);
    const form=await readForm(req);
    const id=vault.find(form.get("key"));
    if(locked()&&id!=="main")return send(res,503,"Member recovery paused.");
    if(vault.limited("recovery:"+(id||req.socket.remoteAddress),10))return send(res,429,"Wait ten minutes and try again.");
    const failure=()=>recoveryForm(res,"Check the recovery key and any verification code.",400);
    if(!id)return failure();
    if(form.get("action")==="name")
      return view(res,"/signin","Your username",`<p>Sign in as <strong>${esc(accounts.get(id).name)}</strong></p><a class="joinLink" href="/signin?manual">Sign in</a>`);
    const password=form.get("password");
    if(!auth.valid(password,form.get("repeat")) || password===form.get("key") || password===accounts.get(id).token)
      return recoveryForm(res,"Choose matching, unique passwords of 15 or more characters.",400);
    if(policy.predictable(password,accounts.get(id).name))
      return recoveryForm(res,policy.guidance,400);
    if(running>=4)return send(res,429,"Too many attempts. Try again later.");
    running++;
    let login;
    try {
      if(await vault.verify(id,password))return recoveryForm(res,"Choose a different password.",400);
      login=await auth.credential(password);
    } finally {running--;}
    return profiles.run(id,()=>{
      if((locked()&&id!=="main")||vault.find(form.get("key"))!==id || !sec.verify((form.get("code")||"").trim()))return failure();
      resetSessions(id);
      const next=vault.replace(id,login);
      vault.audit(id,"Password reset");
      return view(res,"/signin","Password reset",`<p>All sessions ended. Save this replacement recovery key. The old key is invalid.</p><div class="saveKey"><code>${next}</code></div><a class="joinLink" href="/signin?manual">Sign in</a>`);
    },id!=="main");
  }
  handle.login=login;
  handle.passkey=(req,res)=>profiles.run("main",()=>verified(req,res,accounts.get("main"),new URLSearchParams()));
  handle.cancel=id=>{
    for(const [key,c] of checks)if(c.id===id)checks.delete(key);
  };
  handle.forget=(req,id)=>pickerCookie(req,new URLSearchParams(),id);
  handle.refresh=refresh;
  return handle;
}
module.exports={create};

