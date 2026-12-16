"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const crypto=require("node:crypto");
const fs=require("node:fs");
const path=require("node:path");
const {once}=require("node:events");

test("private setup, direct login, optional personal MFA and isolation from Main", async t=>{
  const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"enrol-"));
  let invite=crypto.randomUUID(), token=crypto.randomUUID(), password=crypto.randomUUID();
  process.env.DATA_DIR=dir;
  process.env.LOCKER_STORAGE_KEY=crypto.randomBytes(32).toString("hex");
  process.env.LOCKER_ENROL_HASH=crypto.createHash("sha256").update(invite).digest("hex");
  delete process.env.RAILWAY_PUBLIC_DOMAIN;
  const api=require("./bitmoji"), sec=require("./security");
  let secret, reads=0;
  const original=sec.base32;
  t.mock.method(sec,"base32",b=>{secret=b;return original(b)});
  t.mock.method(api,"fetchAvatar",async value=>{
    reads++;
    if (![token,"original"].includes(value)) throw Error();
    return {gender:1,style:5,option_ids:{hat:1,top:5}};
  });
  let server,url;
  async function boot(){
    if(server)await new Promise(resolve=>server.close(resolve));
    server=require("./web").startWeb({port:0,state:{token:"original"},password:"primary",store:require("./store"),persist:()=>true});
    await once(server,"listening");
    url="http://127.0.0.1:"+server.address().port;
  }
  t.after(()=>{server?.close();fs.rmSync(dir,{recursive:true,force:true})});
  function client(){
    const jar=new Map();
    let csrf="";
    return async (route,body,status=200)=>{
      const res=await fetch(url+route,{redirect:"manual",method:body?"POST":"GET",
        headers:{cookie:[...jar.values()].join("; "),origin:url.replace("http:","https:")},
        body:body && new URLSearchParams({_csrf:csrf,...body})});
      for(const cookie of res.headers.getSetCookie()) jar.set(cookie.split("=")[0],cookie.split(";")[0]);
      const html=await res.text();
      assert.equal(res.status,status,route);
      assert.ok(!html.includes(token) && !html.includes(password) && !html.includes(invite));
      csrf=html.match(/name="_csrf" value="(\w+)"/)?.[1]||html.match(/name="csrf" content="(\w+)"/)?.[1]||csrf;
      return html;
    };
  }
  async function generate(){
    await main("/security/invitation-create",{password:"primary",quantity:1,hours:24,limit:1,label:"Test <admin>"},303);
    const html=await main("/security/invitations");
    assert.match(html,/Test &lt;admin&gt;/);
    return html.match(/LKR-(?:[A-F0-9]{4}-){5}[A-F0-9]{4}/)[0];
  }
  await boot();
  const a=client(),main=client(),other=client();
  await main("/signin",{username:"main",password:"primary",remember:"yes"},303);
  await main("/connection");
  await a("/join/token",{token},403);
  assert.equal(reads,0);
  await a("/join/access",{invite},403);
  invite=await generate();
  await a("/join/access",{invite},303);
  await a("/join/token",{token:"invalid"},400);
  await a("/join/token",{token:"original"},409);
  const verify=await a("/join/token",{token});
  assert.match(verify,/https:\/\/preview\.bitmoji\.com/);
  assert.match(verify,/name="username"[^>]*value="[a-z]+_\d+"/);
  const nonce=verify.match(/name="nonce" value="(\w+)"/)[1];
  const login={username:"alt_1",password,remember:"yes",showProfile:"yes"};
  await a("/join/finish",{...login,nonce,repeat:"mismatch"},400);
  await a("/join/finish",{...login,nonce,repeat:password},303);
  assert.match(await a("/join/security"),/Skip for now/);
  for(const route of ["/security/admin","/security/invitations"]){
    const denied=await a(route,null,403);
    assert.match(denied,/Access denied/);
    assert.doesNotMatch(denied,/\bMain\b|Reported messages|Test &lt;admin&gt;/);
  }
  await a("/security/invitations",null,403);
  await a("/security/controls",{account:"site",paused:"yes",password},403);
  await a("/security/privacy",{owner:"Member",email:"member@example.org",password},403);
  assert.equal(require("./operations").permissions("member").maintenance,false);
  const studio=await a("/studio");
  const id=studio.match(/"profile":"([a-f0-9]+)"/)[1];
  assert.doesNotMatch(await main("/connection"),/alt_1/);
  await a("/security/admin/portrait/"+id,null,403);
  await main("/security/admin/portrait/"+id,null,302);
  await main("/accounts/switch",{account:id},409);
  await a("/accounts/switch",{account:"main"},409);
  await a("/studio/scan-job",{action:"status"},403);
  await a("/studio/friends",{action:"privacy",open:"yes"});
  await main("/studio/friends",{action:"request",name:"alt_1"});
  const thread=JSON.parse(await a("/studio/friends",{action:"list"})).people[0].thread;
  const portrait="/studio/friend-portrait/"+thread;
  await main(portrait,null,404);
  await a("/studio/friends",{action:"accept",thread});
  await main(portrait,null,302);
  await a(portrait,null,302);
  await main("/studio/friends",{action:"remove",thread});
  await a(portrait,null,404);
  await main("/studio/friends",{action:"request",name:"alt_1"});
  assert.equal(JSON.parse(await a("/studio/friends",{action:"list"})).people[0].state,"incoming");
  await a("/studio/test-item",{key:"hat",id:"1",style:"1-5"},403);
  await a("/logout",{},303);
  for(const route of ["/security/admin","/security/invitations","/security","/connection"]){
    const html=await a(route,null,401);
    assert.match(html,/Please sign in to continue/);
    assert.doesNotMatch(html,/\bMain\b|class="profileChoices"|alt_1|manage invitations|Reported messages/);
  }
  const picker=await a("/signin");
  assert.match(picker,/class="profileChoices"/);
  assert.doesNotMatch(picker,/name="code"/);
  assert.match(picker,/alt_1/);
  assert.match(picker,/https:\/\/preview\.bitmoji\.com/);
  assert.doesNotMatch(await other("/signin"),/alt_1/);
  assert.doesNotMatch(await a("/signin?manual"),/class="profileChoices"/);
  await a("/signin",{forget:"yes"},303);
  assert.doesNotMatch(await a("/signin"),/alt_1/);
  await a("/signin",{...login,password:"primary"},401);
  await a("/signin",login,303);
  await boot();
  assert.match(await a("/studio"),/alt_1/);
  await other("/signin",login,303);
  await a("/security/start",{password:"wrong"},403);
  await a("/security/start",{password});
  const code=sec.totp(secret,Math.floor(Date.now()/30000));
  const recovery=(await a("/security/confirm",{code})).match(/<pre>([a-f0-9]+)/)[1];
  assert.equal(sec.factor(),null);
  await other("/security",null,401);
  await main("/security");
  await a("/security/end",{},303);
  await main("/security");
  assert.doesNotMatch(await a("/signin?manual"),/name="code"/);
  assert.doesNotMatch(await a("/signin",{...login,password:"incorrect"},401),/name="code"/);
  const step=await a("/signin",{...login,code:recovery});
  assert.match(step,/name="code"/);
  assert.doesNotMatch(step,/name="password"/);
  const challenge=step.match(/name="challenge" value="(\w+)"/)[1];
  await a("/security",null,401);
  await other("/signin",{challenge,code:recovery},401);
  assert.match(await a("/signin",{challenge,code:"wrong"},401),/name="code"/);
  await a("/signin",{challenge,code:recovery},303);
  await a("/signin",{challenge,code:recovery},401);
  await boot();
  assert.match(await a("/studio"),/alt_1/);
  assert.ok(!fs.readFileSync(path.join(dir,"accounts.json"),"utf8").includes(password));
});

