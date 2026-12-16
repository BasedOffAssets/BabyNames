"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const {once} = require("node:events");

test("Sign-in and collection sync work independently of retired routes and worn history", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "locker-smoke-"));
  process.env.DATA_DIR = dir;
  process.env.LOCKER_STORAGE_KEY = crypto.randomBytes(32).toString("hex");
  delete process.env.RAILWAY_PUBLIC_DOMAIN;
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  const avatar = {gender:1, style:5, option_ids:{top:61, bottom:114}};
  t.mock.method(require("./bitmoji"), "fetchAvatar", async () => avatar);
  fs.writeFileSync(path.join(dir, "seen-ids.json"), "{");
  fs.writeFileSync(path.join(dir, "scan-results.json"), "{");
  const password = crypto.randomUUID();
  const server = require("./web").startWeb({
    port:0, state:{token:"fixture"}, password, store:require("./store"),
  });
  await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));
  const host = "127.0.0.1:" + server.address().port;
  const headers = {origin:"https://" + host};
  const call = (route, values) => fetch("http://" + host + route, {
    redirect:"manual", headers,
    ...(values ? {method:"POST", body:new URLSearchParams(values)} : {}),
  });
  assert.doesNotMatch(await (await call("/main-login")).text(),/combination|security\/dial|name="sequence"/i);
  assert.equal((await call("/login")).headers.get("location"), "/");
  assert.equal((await call("/signin",{username:"main",password:"a".repeat(10005)})).status,413);
  assert.equal((await call("/login",{password})).status,404);
  const login = await call("/signin", {username:"main",password});
  assert.equal(login.status,303);
  headers.cookie = login.headers.get("set-cookie").split(";")[0];
  const home = await call("/");
  assert.equal(home.status,200);
  const html = await home.text();
  assert.match(html,/Worn history unavailable/);
  assert.doesNotMatch(html,/"discoveries"|"badges"/);
  const _csrf = html.match(/name="csrf" content="([^"]+)"/)[1];
  assert.equal((await call("/studio/test-item",{style:"1-5",key:"hat",id:"2776"})).status,403);
  assert.equal((await call("/studio/test-item",{_csrf,style:"1-5",key:"hat",id:"2776"})).status,200);
  assert.equal((await call("/security/dial")).status,404);
  for (const route of ["/scanner","/clothing","/results","/collection","/database"])
    assert.equal((await call(route)).status,404,route);
  for (const route of ["/scanner","/clothing","/monitor","/studio/discover","/studio/editions"])
    assert.equal((await call(route,{_csrf})).status,404,route);
  assert.equal((await call("/studio/friends",{action:"list"})).status,403);
  const inbox=await call("/studio/friends",{_csrf,action:"list"});
  assert.equal(inbox.status,200);
  assert.equal(inbox.headers.get("cache-control"),"no-store");
  assert.deepEqual((await inbox.json()).people,[]);
  const data = {stars:["top:61"], folders:{Weekday:["top:61"]}, cards:[]};
  const result = await call("/studio/collection",{_csrf,style:"1-5",revision:0,data:JSON.stringify(data)});
  assert.equal(result.status,200);
  assert.deepEqual((await result.json()).folders, data.folders);
  assert.equal((await call("/backups")).status,200);
  assert.equal((await call("/logout",{_csrf})).status,303);
  assert.equal((await call("/studio/friends",{_csrf,action:"list"})).status,401);
  assert.equal((await call("/backups")).status,401);
});

