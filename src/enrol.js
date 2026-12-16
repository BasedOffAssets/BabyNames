"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const derive = require("node:util").promisify(crypto.scrypt);
const sec = require("./security");
const profiles = require("./profiles");
const { fetchAvatar } = require("./bitmoji");
const { filter } = require("./private-studio");
const digest = value => sec.digest(value).toString("hex");
const invite = () => process.env.LOCKER_ENROL_HASH || "";
const hash = async (value,salt) =>
  (await derive(value,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024})).toString("hex");
async function matches(row, password) {
  const actual = await hash(password,row?.login?.salt || "invalid");
  return !!row?.login && sec.same(actual,row.login.hash);
}
const username = form => (form.get("username") || "").trim().toLowerCase();
const button = label => `<button class="joinNext">${label} →</button>`;
const field = (label, name, type="text", auto="off", extra="required") =>
  `<label for="join-${name}">${label}</label><div class="field"><input id="join-${name}" name="${name}" type="${type}" autocomplete="${auto}" ${extra}></div>`;
const nameField = field("Locker username","username","text","username",'required minlength="3" maxlength="32" pattern="[a-zA-Z0-9_]{3,32}" autocapitalize="none"');
const remember = '<label class="remember"><input name="remember" type="checkbox" value="yes">Remember me for 30 days</label>';
const back = '<a class="joinLink" href="/main-login">Main login</a>';
function create({accounts, render, send, issue, readForm, session, previewUrl, esc}) {
  const purpose = "locker-profile-picker-v1";
  const cookie = "__Host-locker-profiles";
  const cookieAttrs = "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=";
  const duration = 30*86400;
  function shortcuts(req) {
    const raw = /(?:^|;\s*)__Host-locker-profiles=([A-Za-z0-9_-]{1,2500})(?:;|$)/.exec(req.headers.cookie || "")?.[1];
    if(!raw) return [];
    try {
      const list = sec.unseal({box:Buffer.from(raw,"base64url").toString("base64")},purpose);
      return list.filter(x=>x.until>Date.now() && accounts.get(x.id)?.login);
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
  let attempts = [], running = 0;
  function allowed(req) {
    const ticket = /(?:^|;\s*)__Host-enrol=([a-f0-9]+)(?:;|$)/.exec(req.headers.cookie || "")?.[1];
    if (!ticket || !invite()) return false;
    try {
      const data = sec.unseal({box:Buffer.from(ticket,"hex").toString("base64")},"enrol:"+invite());
      return data.until>Date.now();
    } catch {return false;}
  }
  function view(res, action, title, body, message="", status=200) {
    const signin = action.startsWith("/join/") ? '<a class="joinLink" href="/signin">Account sign-in</a>' : "";
    return send(res,status,render(action,title,body+signin+back,message));
  }
  function signup(req,res,error="",status=200) {
    if (!allowed(req)) return view(res,"/join/access","Private setup",
      '<p>Use your private setup code to enable account creation on this browser for 30 days. This does not sign you into Main.</p>'+
      field("Setup code","invite","password")+button("Continue"),error,status);
    return view(res,"/join/token","Connect Bitmoji",
      '<p>Step 1 of 2 · Use only your own Bitmoji token. Locker verifies your avatar and stores the token encrypted when you finish.</p>'+
      field("Bitmoji token","token","password","off",'required maxlength="6000"')+button("Verify my avatar"),error,status);
  }
  function login(res,error="",status=200) {
    const req=res.req;
    const rows=shortcuts(req).map(x=>accounts.get(x.id));
    const params=new URL(req.url,"https://locker.invalid").searchParams;
    const selected=rows[Number(params.get("pick")||0)] || rows[0];
    const usePicker=selected && !params.has("manual");
    const picker=usePicker ? `<div class="profileChoices" aria-label="Saved on this browser">
      ${rows.map((row,i)=>`<a href="/signin?pick=${i}" ${row===selected?'aria-current="true"':""}>
        <span>${picture(portrait(row.id))}</span><b>${esc(row.name)}</b></a>`).join("")}
      </div><input type="hidden" name="username" value="${esc(selected.name)}">
      <a class="joinLink" href="/signin?manual">Use another account</a>
      <button class="clearChoices" type="submit" name="forget" value="yes" formnovalidate>Clear saved profiles</button>` :
      nameField+(rows.length ? '<a class="joinLink" href="/signin">Show saved profiles</a>' : "");
    const target=usePicker ? "/signin?pick="+rows.indexOf(selected) : "/signin?manual";
    return view(res,target,"Sign in",
      picker+field("Locker password","password","password","current-password")+
      shortcutField(usePicker)+remember+button("Continue")+'<a class="joinLink" href="/join">Create account</a>',error,status);
  }
  // A pending check grants no studio access. Keep only the selected account
  // and sign-in preferences, never the password, until verification succeeds.
  const checks = new Map();
  function checkKey(req) {
    const raw = /(?:^|;\s*)__Host-locker-check=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || "")?.[1];
    return raw && digest(raw);
  }
  function askCode(res,check,error="") {
    return view(res,"/signin","Verify sign-in",
      '<p>Enter the six-digit code from your authenticator or a single-use recovery code.</p>'+
      `<input type="hidden" name="challenge" value="${check.nonce}">`+
      field("Authenticator or recovery code","code","text","one-time-code",
        'required autofocus maxlength="32" autocapitalize="none" spellcheck="false"')+
      button("Open Locker")+'<a class="joinLink" href="/signin">Back to sign-in</a>',
      error,error ? 401 : 200);
  }
  function complete(req,res,id,options) {
    return profiles.run(id,()=>issue(req,res,"/studio",options.get("remember")==="yes",
      id,false,pickerCookie(req,options,id)),true);
  }
  function verifyCheck(req,res,form,now) {
    const key=checkKey(req), check=checks.get(key);
    const expired=()=>login(res,"Please sign in again to request a new check.",401);
    if (!check || !sec.same(check.nonce,form.get("challenge")||"")) return expired();
    const row=accounts.get(check.id);
    if (now>=check.until || !row?.login || !profiles.run(check.id,()=>{
      const factor=sec.factor();
      return factor && digest(factor.secret)===check.factor;
    },true)) {
      checks.delete(key);
      return expired();
    }
    const code=(form.get("code")||"").trim();
    if (!code || !profiles.run(check.id,()=>sec.verify(code),true)) {
      attempts.push(now);
      if (++check.failures>=5) {
        checks.delete(key);
        return expired();
      }
      return askCode(res,check,"That code didn’t work. Try a fresh code.");
    }
    checks.delete(key);
    return complete(req,res,check.id,check.options);
  }
  function finish(res,nonce,error="",status=200) {
    const {avatar,suggestion}=pending.get(nonce);
    return view(res,"/join/finish","Create account",
      `<div class="verifiedAvatar"><span>${picture(avatar)}</span><div><b>Bitmoji verified</b><p>Step 2 of 2 · Choose a new password for Locker.</p></div></div>
      <input type="hidden" name="nonce" value="${nonce}">`+
      field("Locker name · editable","username","text","username",`value="${suggestion}" minlength="3" maxlength="32" pattern="[a-zA-Z0-9_]{3,32}" autocapitalize="none"`)+
      '<small>Keep this name for signing in on other devices. It’s separate from your Snapchat username.</small>'+
      field("New Locker password · 15+ characters","password","password","new-password",'required minlength="15" maxlength="256"')+
      field("Repeat password","repeat","password","new-password",'required maxlength="256"')+
      shortcutField(false)+remember+button("Create account"),error,status);
  }
  async function handle(req,res,path) {
    if (req.method === "GET") {
      if (path === "/join") return signup(req,res);
      if (path === "/signin") return login(res);
      if (path === "/join/security" && session(req)?.fresh && accounts.get()?.login) {
        return view(res,"/security/start","Add security",
          `<p>Your Locker name is <strong>${esc(accounts.get().name)}</strong>. Save it for other devices. You can set up an authenticator now or later in Studio settings → Sign-in &amp; security.</p>`+
          '<input type="hidden" name="onboarding" value="yes">'+button("Set up authenticator")+
          '<a class="joinLink" href="/studio">Skip for now →</a>');
      }
      return send(res,303,"",{Location:"/"});
    }
    const form = await readForm(req);
    if (path==="/signin" && form.get("forget")==="yes")
      return send(res,303,"",{Location:"/signin","Set-Cookie":cookie+"="+cookieAttrs+"0"});
    const now = Date.now();
    for(const [k,p] of pending) if (p.until<=now) pending.delete(k);
    attempts=attempts.filter(t=>now-t<600000);
    if (attempts.length>=20 || running>=3) return send(res,429,"Too many attempts. Try again later.");
    running++;
    try {
      if (path==="/signin") {
        if(form.has("challenge")) return verifyCheck(req,res,form,now);
        checks.delete(checkKey(req));
        const row=accounts.all().find(r=>r.login && r.name===username(form));
        attempts.push(now);
        if (!await matches(row,form.get("password")||""))
          return login(res,"Check your username and password.",401);
        const index=attempts.indexOf(now);
        if (index>=0) attempts.splice(index,1);
        const factor=profiles.run(row.id,()=>sec.factor(),true);
        if (!factor) return complete(req,res,row.id,form);
        const raw=sec.random(), key=digest(raw);
        const options=new URLSearchParams();
        for(const name of ["remember","showProfile"])
          if(form.get(name)==="yes") options.set(name,"yes");
        const check={id:row.id, nonce:sec.random(), factor:digest(factor.secret),
          options, until:Date.now()+300000, failures:0};
        if(checks.size>=100) checks.delete(checks.keys().next().value);
        checks.set(key,check);
        setTimeout(()=>checks.delete(key),300000).unref();
        res.setHeader("Set-Cookie","__Host-locker-check="+raw+cookieAttrs+"300");
        return askCode(res,check);
      }
      if (path==="/join/access") {
        if (!invite() || !sec.same(digest((form.get("invite")||"").trim()),invite())) {
          attempts.push(now);
          return signup(req,res,"Check your setup code.",403);
        }
        const proof=sec.seal({until:now+2592000000},"enrol:"+invite());
        return send(res,303,"",{Location:"/join","Set-Cookie":"__Host-enrol="+Buffer.from(proof.box,"base64").toString("hex")+"; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=2592000"});
      }
      if (!allowed(req)) return signup(req,res,"Unlock setup first.",403);
      if (path==="/join/token") {
        const token=(form.get("token")||"").trim();
        if(!/^[\x21-\x7e]{1,6000}$/.test(token))return signup(req,res,"Enter a valid token.",400);
        if(pending.size>=10)return signup(req,res,"Finish an existing setup or wait ten minutes.",429);
        let avatar;
        try {
          avatar=await fetchAvatar(token);
          if(!Object.keys(filter(avatar.option_ids)).length)throw Error();
        } catch {
          attempts.push(now);
          return signup(req,res,"Avatar verification failed. Nothing was saved.",400);
        }
        if(accounts.all().some(r=>r.token===token))
          return signup(req,res,"Already linked. Use the existing login.",409);
        const nonce=sec.random();
        pending.set(nonce,{token,avatar:photo(avatar),suggestion:suggestedName(),until:now+600000});
        const timer=setTimeout(()=>pending.delete(nonce),600000);
        timer.unref();
        return finish(res,nonce);
      }
      if(path!=="/join/finish")return send(res,404,"Unknown step");
      const nonce=form.get("nonce"), record=pending.get(nonce);
      if(!record)return signup(req,res,"Setup expired. Verify your avatar again.",409);
      const name=username(form)||record.suggestion, value=form.get("password")||"";
      if(!/^[a-z0-9_]{3,32}$/.test(name) || value.trim().length<15 || value.length>256 ||
          value!==form.get("repeat") || value===record.token)
        return finish(res,nonce,"Check your username and choose matching passwords of at least 15 characters.",400);
      const salt=sec.random(), loginData={salt,hash:await hash(value,salt)};
      if(!pending.has(nonce) || record.until<=Date.now() || accounts.all().some(r=>r.token===record.token))
        return signup(req,res,"Setup expired or already used.",409);
      if(accounts.all().some(r=>r.name.toLowerCase()===name))
        return finish(res,nonce,"Choose another Locker username.",409);
      pending.delete(nonce);
      const account=accounts.add(name,record.token,loginData);
      if(form.get("showProfile")==="yes") profiles.run(account,()=>refresh(req,record.avatar,true),true);
      return profiles.run(account,()=>issue(req,res,"/join/security",form.get("remember")==="yes",account,true,pickerCookie(req,form,account)),true);
    } finally {running--;}
  }
  handle.refresh=refresh;
  return handle;
}
module.exports={create,matches};
