"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { once } = require("node:events");
const crypto = require("node:crypto");

test("Main device restore requires verified opt-in and a single-use signature for a live session",async t=>{
  const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"locker-restore-"));
  process.env.DATA_DIR=dir;
  process.env.LOCKER_STORAGE_KEY=crypto.randomBytes(32).toString("hex");
  const password=crypto.randomUUID();
  const sec=require("./security"),secret=crypto.randomBytes(20);
  let server,url;
  async function restart(){
    if(server)await new Promise(resolve=>server.close(resolve));
    server=require("./web").startWeb({password,port:0,state:{},store:require("./store"),persist:()=>true});
    await once(server,"listening");
    url="http://127.0.0.1:"+server.address().port;
  }
  t.after(()=>{server?.close();fs.rmSync(dir,{recursive:true,force:true})});
  const request=(route,data,cookie="",origin=url.replace("http:","https:"))=>fetch(url+route,{
    method:data?"POST":"GET",redirect:"manual",headers:{origin,cookie},body:data&&new URLSearchParams(data)
  });
  const cookie=res=>res.headers.getSetCookie()[0].split(";")[0];
  const {publicKey,privateKey}=crypto.generateKeyPairSync("ec",{namedCurve:"prime256v1"});
  const deviceKey=publicKey.export({format:"der",type:"spki"}).toString("base64");
  async function proof(){
    const {nonce}=await (await request("/session/challenge",{deviceKey})).json();
    const signature=crypto.sign("sha256",Buffer.from("Locker restore v1:"+nonce),
      {key:privateKey,dsaEncoding:"ieee-p1363"}).toString("base64");
    return {deviceKey,nonce,signature};
  }
  const restore=data=>request("/session/restore",data);
  const factors=Array.from({length:4},()=>sec.random());
  sec.atomic(path.join(dir,"factor.json"),sec.seal({secret:secret.toString("hex"),last:0,
    backups:factors.map(value=>sec.digest(value).toString("hex"))},"factor"));
  async function login(remember=true){
    const res=await request("/signin",{username:"1",password});
    const challenge=(await res.text()).match(/name="challenge" value="(\w+)"/)[1];
    const done=await request("/signin",{challenge,code:factors.pop(),deviceKey,trust:remember?"yes":"no"},cookie(res));
    assert.equal(done.status,303);
    return cookie(done);
  }
  const csrf=async id=>(await (await request("/security",null,id)).text()).match(/name="csrf" content="(\w+)"/)[1];
  await restart();
  await login(false);
  assert.equal((await restore(await proof())).status,401);
  const first=await login();
  await restart();
  assert.equal((await request("/session/challenge",{},"","https://other.test")).status,403);
  assert.equal((await restore({...await proof(),signature:"invalid"})).status,401);
  const onceOnly=await proof(),parallel=await proof();
  const restored=await restore(onceOnly);
  assert.equal(restored.status,204);
  const current=cookie(restored);
  assert.notEqual(first,current);
  assert.equal((await restore(onceOnly)).status,401);
  assert.equal((await restore(parallel)).status,401);
  assert.equal((await request("/session/current",null,first)).status,200);
  assert.equal((await request("/session/current",null,current)).status,204);
  const now=Date.now,oldProof=await proof();
  try{
    Date.now=()=>now()+65000;
    assert.equal((await restore(oldProof)).status,401);
    Date.now=()=>now()+31*86400000;
    assert.equal((await restore(await proof())).status,401);
  }finally{Date.now=now}
  const beforeLogout=await proof();
  assert.equal((await request("/logout",{_csrf:await csrf(current)},current)).status,303);
  await restart();
  assert.equal((await restore(beforeLogout)).status,401);
  assert.equal((await restore(await proof())).status,401);
  const final=await login();
  assert.equal((await request("/security/end",{_csrf:await csrf(final)},final)).status,303);
  assert.equal((await restore(await proof())).status,401);
});
