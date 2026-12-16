"use strict";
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
function create({accounts, render, send, issue, readForm, session}) {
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
    return view(res,"/signin","Sign in",
      nameField+field("Locker password","password","password","current-password")+
      field("Authenticator or recovery code, if enabled","code","text","one-time-code",'maxlength="32"')+
      remember+button("Open Locker")+'<a class="joinLink" href="/join">Create account</a>',error,status);
  }
  function finish(res,nonce,error="",status=200) {
    return view(res,"/join/finish","Create account",
      '<p>Step 2 of 2 · Avatar verified. Choose a private Locker login. Use a unique password, separate from Snapchat.</p>'+
      `<input type="hidden" name="nonce" value="${nonce}">`+nameField+
      '<small>3–32 letters, numbers or underscores</small>'+
      field("New Locker password · 15+ characters","password","password","new-password",'required minlength="15" maxlength="256"')+
      field("Repeat password","repeat","password","new-password",'required maxlength="256"')+
      remember+button("Create account"),error,status);
  }
  async function handle(req,res,path) {
    if (req.method === "GET") {
      if (path === "/join") return signup(req,res);
      if (path === "/signin") return login(res);
      if (path === "/join/security" && session(req)?.fresh && accounts.get()?.login) {
        return view(res,"/security/start","Add security",
          '<p>Your account is ready. Set up an authenticator now or later in Studio settings → Sign-in &amp; security.</p>'+
          '<input type="hidden" name="onboarding" value="yes">'+button("Set up authenticator")+
          '<a class="joinLink" href="/studio">Skip for now →</a>');
      }
      return send(res,303,"",{Location:"/"});
    }
    const form = await readForm(req);
    const now = Date.now();
    for(const [k,p] of pending) if (p.until<=now) pending.delete(k);
    attempts=attempts.filter(t=>now-t<600000);
    if (attempts.length>=20 || running>=3) return send(res,429,"Too many attempts. Try again later.");
    running++;
    try {
      if (path==="/signin") {
        const row=accounts.all().find(r=>r.login && r.name===username(form));
        attempts.push(now);
        if (!await matches(row,form.get("password")||"") ||
            !profiles.run(row.id,()=>sec.verify((form.get("code")||"").trim()),true))
          return login(res,"Check your username, password and authenticator code.",401);
        const index=attempts.indexOf(now);
        if (index>=0) attempts.splice(index,1);
        return profiles.run(row.id,()=>issue(req,res,"/studio",form.get("remember")==="yes",row.id),true);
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
        try {
          const avatar=await fetchAvatar(token);
          if(!Object.keys(filter(avatar.option_ids)).length)throw Error();
        } catch {
          attempts.push(now);
          return signup(req,res,"Avatar verification failed. Nothing was saved.",400);
        }
        if(accounts.all().some(r=>r.token===token))
          return signup(req,res,"Already linked. Use the existing login.",409);
        const nonce=sec.random();
        pending.set(nonce,{token,until:now+600000});
        const timer=setTimeout(()=>pending.delete(nonce),600000);
        timer.unref();
        return finish(res,nonce);
      }
      if(path!=="/join/finish")return send(res,404,"Unknown step");
      const nonce=form.get("nonce"), record=pending.get(nonce);
      if(!record)return signup(req,res,"Setup expired. Verify your avatar again.",409);
      const name=username(form), value=form.get("password")||"";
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
      return profiles.run(account,()=>issue(req,res,"/join/security",form.get("remember")==="yes",account,true),true);
    } finally {running--;}
  }
  return handle;
}
module.exports={create,matches};
