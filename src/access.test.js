"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const crypto=require("node:crypto");
const path=require("node:path");
const fs=require("node:fs");
const {once}=require("node:events");

test("Security Centre • recovery, expiry, permissions and profile boundaries",async t=>{
  const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"locker-centre-"));
  process.env.DATA_DIR=dir;
  process.env.LOCKER_STORAGE_KEY=crypto.randomBytes(32).toString("hex");
  delete process.env.RAILWAY_PUBLIC_DOMAIN;
  const sec=require("./security");
  let invite=crypto.randomUUID(),password=crypto.randomUUID();
  process.env.LOCKER_ENROL_HASH=sec.digest(invite).toString("hex");
  let secret;
  const base32=sec.base32;
  t.mock.method(sec,"base32",b=>{secret=b;return base32(b)});
  t.mock.method(require("./bitmoji"),"fetchAvatar",async token=>{
    if(token==="expired")throw Object.assign(Error(),{auth:true});
    return {gender:1,style:5,option_ids:{hat:10,top:32}};
  });
  const state={token:"main-only"};
  let server,url;
  const boot=async()=>{
    if(server)await new Promise(r=>server.close(r));
    server=require("./web").startWeb({port:0,state,password,store:require("./store"),persist:()=>true});
    await once(server,"listening");
    url="http://127.0.0.1:"+server.address().port;
  };
  t.after(()=>{server?.close();fs.rmSync(dir,{recursive:true,force:true})});
  function client(){
    const jar=new Map();
    let csrf="";
    return async (route,data,status=200)=>{
      const r=await fetch(url+route,{method:data?"POST":"GET",redirect:"manual",
        headers:{cookie:[...jar.values()].join("; "),origin:url.replace("http:","https:")},
        body:data && new URLSearchParams({_csrf:csrf,...data})});
      for(const c of r.headers.getSetCookie())jar.set(c.split("=")[0],c.split(";")[0]);
      assert.equal(r.status,status,route);
      if(route.endsWith("next=security") && status===303)assert.equal(r.headers.get("location"),"/security");
      const html=await r.text();
      csrf=html.match(/name="csrf" content="(\w+)"/)?.[1]||csrf;
      return html;
    };
  }
  async function generate(){
    await main("/security/invitation-create",{password:password,quantity:1,hours:24,limit:1,label:"Test <admin>"},303);
    const html=await main("/security/invitations");
    assert.match(html,/Test &lt;admin&gt;/);
    return html.match(/LKR-(?:[A-F0-9]{4}-){5}[A-F0-9]{4}/)[0];
  }
  await boot();
  const main=client(),a=client(),other=client(),fresh=client();
  const user={username:"compact",password:crypto.randomUUID()};
  const keyOf=html=>html.match(/LKR-[0-9a-f]{48}/)[0];
  assert.match(await main("/security",null,401),/manual&amp;next=security/);
  await main("/signin?manual&next=security",{username:"main",password},303);
  assert.match(await main("/security"),/Security Centre/);
  await a("/join/access",{invite},403);
  invite=await generate();
  await a("/join/access",{invite},303);
  await main("/security/revoke-setup",{password});
  assert.match(await a("/join"),/Setup code/);
  await a("/join/access",{invite},403);
  invite=await generate();
  await a("/join/access",{invite},303);
  const verified=await a("/join/token",{token:"synthetic-extra"});
  const nonce=verified.match(/name="nonce" value="(\w+)"/)[1];
  assert.match(await a("/join/finish",{...user,nonce,repeat:"oops"},400),/value="compact"/);
  await a("/join/finish",{...user,nonce,repeat:user.password},303);
  await other("/join/access",{invite},403);
  const log=await main("/security/invitations");
  assert.ok(!log.includes(invite));
  assert.match(log,/compact · /);
  assert.match(log,/class="Used"/);
  await a("/security/invitations",null,403);
  const key=keyOf(await a("/join/security"));
  assert.ok(!(await a("/join/security")).includes(key));
  const id=(await a("/studio")).match(/"profile":"(\w+)"/)[1];
  await a("/security/invitation-create",{password:user.password,quantity:1,hours:24,limit:1},403);
  assert.match(await fresh("/recover",{key,action:"name"}),/compact/);
  await other("/signin",user,303);
  assert.match(await a("/studio"),/New sign-in/);
  assert.match(await a("/security"),/New device/);
  const updated=crypto.randomUUID();
  const next=keyOf(await fresh("/recover",{key,password:updated,repeat:updated}));
  assert.notEqual(next,key);
  await fresh("/recover",{key,action:"name"},400);
  await a("/security",null,401);
  await other("/security",null,401);
  await main("/security");
  await a("/signin",user,401);
  user.password=updated;
  await a("/signin",user,303);
  await a("/security");
  const qr=await a("/security/start",user);
  assert.match(qr,/class="qr".*<svg/s);
  const setup=await a("/security/confirm",{code:sec.totp(secret,Math.floor(Date.now()/30000))});
  const codes=html=>html.match(/<pre>([^<]*)<\/pre>/)[1].split("\n");
  const old=codes(setup);
  assert.match(await a("/security"),/8 recovery codes/);
  const newCodes=codes(await a("/security/codes",{...user,code:old[0]}));
  assert.equal(newCodes.length,8);
  await a("/security/key",{...user,code:old[1]},400);
  await a("/security/key",{...user,code:newCodes[0]});
  assert.match(await a("/security"),/7 recovery codes/);
  await a("/security/delete",{...user,code:newCodes[1],confirmation:"incorrect"},400);
  assert.match(await a("/security/delete",{...user,code:newCodes[1],confirmation:"DELETE compact"}),/Account deleted/);
  assert.ok(!fs.existsSync(path.join(dir,"profiles",id)));
  await a("/signin",user,401);
  await main("/security");
  assert.equal(state.token,"main-only");
  const changed=crypto.randomUUID();
  const masterKey=keyOf(await main("/security/password",{password,next:changed,repeat:changed}));
  await main("/security",null,401);
  await boot();
  await main("/signin",{username:"main",password},401);
  await main("/signin",{username:"main",password:changed},303);
  assert.match(await fresh("/recover",{key:masterKey,action:"name"}),/Main/);
  state.token="expired";
  assert.match(await main("/studio",null,503),/Reconnect Bitmoji/);
  for(let i=0;i<10;i++)await fresh("/signin",{username:"synthetic",password:"wrong"},401);
  await fresh("/signin",{username:"synthetic",password:"wrong"},429);
  await fresh("/signin",{username:"main",password:changed},303);
});

