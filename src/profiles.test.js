"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { once } = require("node:events");

test("profiles isolate identical avatars, persist selection and reject stale edits", async t => {
  const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "profiles-"));
  process.env.DATA_DIR = dir;
  process.env.LOCKER_STORAGE_KEY = crypto.randomBytes(32).toString("hex");
  delete process.env.RAILWAY_PUBLIC_DOMAIN;
  const sec = require("./security"), api = require("./bitmoji");
  const password = crypto.randomUUID(), primary = crypto.randomUUID(), extra = crypto.randomUUID();
  const state = {token: primary};
  const saves = [];
  const avatars = new Map([primary, extra].map(token => [token,{gender:1,style:5,option_ids:{top:32,hat:1}}]));
  t.mock.method(api,"fetchAvatar",async token => {
    if (!avatars.has(token)) throw Error("Invalid");
    return structuredClone(avatars.get(token));
  });
  t.mock.method(api,"saveAvatar",async (avatar, token) => {
    saves.push(token);
    avatars.set(token,avatar);
  });
  t.mock.method(sec,"factor",()=>({secret:"test"}));
  t.mock.method(sec,"verify",code=>code==="valid");
  const { startWeb } = require("./web");
  let server,url;
  async function boot(){
    if(server) await new Promise(resolve=>server.close(resolve));
    server=startWeb({port:0,password,state,store:require("./store"),persist:()=>true});
    await once(server,"listening");
    url="http://127.0.0.1:"+server.address().port;
  }
  t.after(()=>{server?.close();fs.rmSync(dir,{recursive:true,force:true});});
  await boot();
  function browser(){
    let cookie="",csrf="";
    async function post(route,data){
      const res=await fetch(url+route,{method:"POST",redirect:"manual",
        headers:{cookie,origin:url.replace("http:","https:")},
        body:new URLSearchParams({_csrf:csrf,...data})});
      if(res.headers.has("set-cookie")) cookie=res.headers.get("set-cookie").split(";")[0];
      if(route==="/signin"&&res.status===200&&!data.challenge){
        const challenge=(await res.text()).match(/name="challenge" value="(\w+)"/)[1];
        return post("/signin",{challenge,code:data.code});
      }
      return res.status;
    }
    async function get(route="/studio"){
      const html=await (await fetch(url+route,{headers:{cookie}})).text();
      assert.ok(!html.includes(extra) && !html.includes(primary));
      csrf=html.match(/name="csrf" content="(\w+)"/)[1];
      if(route!=="/studio")return html;
      return JSON.parse(html.match(/id="account-view">([^<]+)</)[1]);
    }
    return {post,get,csrf:()=>csrf,portrait:id=>fetch(url+"/security/admin/portrait/"+id,{headers:{cookie},redirect:"manual"})};
  }
  const a=browser(), b=browser();
  const auth={password,code:"valid",remember:"yes"};
  for(const tab of [a,b])assert.equal(await tab.post("/signin",{username:"1",...auth}),303);
  const base=(await a.get()).base;
  assert.match(await a.get("/connection?repair=main"),/value="refresh" selected>Reconnect 1/);
  const old=a.csrf();
  await b.get();
  assert.equal(await a.post("/studio/main-check",{_base:base}),200);
  assert.equal(await a.post("/studio/main-check",{_base:base,_csrf:"bad"}),403);
  assert.equal(await a.post("/token",{...auth,action:"refresh",token:primary}),200);
  const add={...auth,action:"add",token:extra,nickname:"Second"};
  assert.equal(await a.post("/token",{...add,code:"invalid"}),403);
  assert.equal(await a.post("/token",{...add,token:"bad"}),400);
  assert.equal(await a.post("/token",add),303);
  const second=await a.get();
  assert.notEqual(second.base,base);
  assert.equal(await a.post("/studio/main-check",{_base:second.base}),403);
  assert.equal(await b.post("/token",{...auth,action:"refresh",token:extra}),409);
  assert.equal((await b.get()).profileName,"1");
  assert.equal(second.profileName,"Second");
  assert.equal(second.isAdmin,false);
  assert.equal(second.appearance.frame,"Bare");
  assert.equal(await a.post("/studio/recheck",{check:"expired"}),409);
  assert.match(await a.get("/security/admin"),/Access denied/);
  assert.equal(await a.post("/security/controls",{...auth,account:"site",paused:"yes"}),403);
  const dashboard=await b.get("/security/admin");
  assert.match(dashboard,/Service health/);
  assert.equal(dashboard.match(/class="rosterFace"/g).length,2);
  assert.ok(dashboard.includes("/security/admin/portrait/"+second.profile));
  assert.equal((await a.portrait(second.profile)).status,403);
  const thumb=await b.portrait(second.profile);
  assert.equal(thumb.status,302);
  assert.ok(thumb.headers.get("location").startsWith("https://preview.bitmoji.com/"));
  assert.ok(!thumb.headers.get("location").includes(extra));
  assert.equal(await b.post("/security/controls",{password,code:"invalid",account:"site",paused:"yes"}),400);
  assert.equal(require("./operations").permissions(second.profile).maintenance,false);
  assert.equal((await b.get()).profileName,"1");
  const apply={_base:base,reviewed:"yes",changes:'{"top":33}'};
  assert.equal(await a.post("/studio/apply",{...apply,_csrf:old}),403);
  assert.equal(await a.post("/studio/apply",apply),409);
  assert.deepEqual(saves,[]);
  assert.equal(await a.post("/studio/collection",{style:"1-5",revision:0,data:JSON.stringify({stars:["hat:1"],folders:{},cards:[]})}),200);
  assert.equal(await a.post("/studio/fit",{...apply,_base:second.base,name:"Extra look"}),200);
  assert.equal(await a.post("/studio/apply",{...apply,_base:second.base}),200);
  assert.deepEqual(saves,[extra]);
  assert.equal(state.token,primary);
  const main=await b.get();
  assert.deepEqual(main.collection.stars,[]);
  assert.deepEqual(main.looks,[]);
  assert.deepEqual(main.history,[]);
  assert.equal(main.current.top,32);
  await boot();
  const reopened=await a.get();
  assert.equal(reopened.current.top,33);
  assert.equal(reopened.looks[0].name,"Extra look");
  assert.deepEqual(reopened.collection.stars,["hat:1"]);
  assert.ok(!fs.readFileSync(path.join(dir,"accounts.json"),"utf8").includes(extra));
  assert.equal(await a.post("/accounts/switch",{account:"main"}),303);
  assert.equal((await a.get()).profileName,"1");
  assert.equal(await a.post("/token",add),303);
  const html=await a.get("/connection");
  assert.equal(html.match(/class="profileRow"/g).length,2);
  assert.equal(await a.post("/token",{...auth,action:"disconnect"}),303);
  assert.equal((await a.get()).profileName,"1");
  assert.match(await a.get("/connection"),/Disconnected/);
  const replacement=crypto.randomUUID();
  avatars.set(replacement,{gender:1,style:5,option_ids:{top:45,hat:1}});
  assert.equal(await a.post("/token",{...auth,action:"refresh",token:replacement}),303);
  const refreshed=await a.get();
  assert.equal(refreshed.current.top,45);
  assert.equal(refreshed.isAdmin,true);
  assert.equal(await a.post("/studio/apply",{...apply,_base:refreshed.base}),200);
  assert.deepEqual(saves,[extra,replacement]);
  assert.equal(avatars.get(primary).option_ids.top,32);
});

