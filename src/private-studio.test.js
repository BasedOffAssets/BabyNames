"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const crypto = require("node:crypto"),
  fs = require("node:fs");
const dir = (process.env.DATA_DIR = fs.mkdtempSync(
  require("node:path").join(require("node:os").tmpdir(), "private-studio-"),
));
process.env.LOCKER_STORAGE_KEY = crypto.randomBytes(32).toString("hex");
const api = require("./bitmoji"),
  store = require("./store");
const avatar = {
  gender: 2,
  style: 5,
  option_ids: {
    hair: 123,
    hat: 2571,
    top: 304,
    secret: "sensitive",
    user_id: 234567894,
  },
};
let writes = 0,
  unavailable = false;
api.fetchAvatar = async () => {
  if (unavailable) throw Error();
  return structuredClone(avatar);
};
api.saveAvatar = async (payload) => {
  writes++;
  if(payload.option_ids.hat===8770){
    assert.equal(payload.option_ids.hat_tone1,undefined);
    throw Object.assign(Error("declined"),{status:403,auth:true});
  }
  avatar.option_ids = payload.option_ids;
  if (writes === 2) avatar.option_ids.top = 61;
  return {};
};
const site = require("./web"),
  archive = require("./archive");
test("signed-in account, private assets, named fits, stale drafts, write confirmation and logout", async (t) => {
  const server = site.startWeb({
    port: 0,
    items: ["hat", "hair", "outfit"],
    state: { token: "synthetic-credential" },
    store,
    password: "test-only",
  });
  t.after(() => {
    server.close();

  });
  await new Promise((resolve) => server.once("listening", resolve));
  const root = "http://127.0.0.1:" + server.address().port,
    headers = { origin: root.replace("http:", "https:") };
  const get = (p) => fetch(root + p, { headers });
  let csrf = "";
  const post = (p, obj) =>
    fetch(root + p, {
      method: "POST",
      redirect: "manual",
      headers,
      body: new URLSearchParams({ _csrf: csrf, ...obj }),
    });
  assert.equal((await get("/studio/app.js")).status, 401);
  assert.equal((await get("/security/portrait")).status,401);
  assert.ok(!(await (await get("/studio")).text()).includes("account-view"));
  const home = await get("/signin");
  const form = await home.text();
  assert.match(form, /name="username"/);
  assert.doesNotMatch(form,/main-login|rainAudio|id="motion"|id="livery"/);
  assert.match(form, /src="\/club.svg"/);
  const js = form.match(/<script>([\s\S]*?)<\/script>/)[1];
  const digest = crypto.createHash("sha256").update(js).digest("base64");
  assert.ok(
    home.headers
      .get("content-security-policy")
      .includes("'sha256-" + digest + "'"),
  );
  assert.equal(
    (await get("/club.svg")).headers.get("content-type"),
    "image/svg+xml",
  );
  assert.equal((await get("/studio/prints.js")).status, 404);
  const artPaths = ["/studio/suite.webp","/studio/terrace.webp","/studio/circuit.svg", "/studio/mark.svg"];
  for (const path of artPaths) assert.equal((await get(path)).status, 401);
  const login = await post("/signin", { username:"1", password: "test-only" });
  headers.cookie = login.headers.get("set-cookie").split(";")[0];
  assert.equal(login.headers.get("location"), "/studio");
  assert.equal((await get("/studio/prints/index")).status,404);
  const portrait=await fetch(root+"/security/portrait",{headers,redirect:"manual"});
  assert.equal(portrait.status,302);
  assert.ok(portrait.headers.get("location").startsWith("https://preview.bitmoji.com/"));
  for (const path of artPaths) {
    const image = await get(path);
    assert.equal(image.status, 200);
    assert.equal(image.headers.get("content-type"), path.endsWith(".webp")?"image/webp":"image/svg+xml");
    assert.match(image.headers.get("cache-control"), /private/);
    const bytes = Buffer.from(await image.arrayBuffer());
    if(path.endsWith(".webp"))assert.equal(bytes.toString("ascii",8,12),"WEBP");else assert.match(bytes.toString(), /<svg/);
  }
  store.addSeen({ hat: 36666 });
  store.saveLooks([
    {
      id: "test",
      name: "</script><b>name",
      key: "2-5",
      option_ids: { hair: 324 },
    },
    { id: "other", name: "other-style", key: "1-5", option_ids: { hair: 5 } },
  ]);
  archive.snapshot(avatar, "Test");
  assert.match(await (await get("/")).text(), /id="account-view"/);
  for (const old of ["/gallery", "/ui/showroom.js", "/ui/discover.js"])
    assert.equal((await get(old)).status, 404);
  assert.equal((await post("/save", {})).status, 403);
  const page = await get("/studio");
  assert.equal(page.headers.get("cache-control"), "no-store");
  const html = await page.text();
  assert.doesNotMatch(
    html,
    /synthetic-credential|sensitive|234567894|other-style|<b>name/,
  );
  const data = JSON.parse(html.match(/id="account-view">([^<]+)/)[1]);
  assert.equal(data.current.hair, 123);
  assert.equal(data.gender, 2);
  assert.equal(data.history.length, 1);
  assert.equal(data.looks.length, 1);
  assert.ok(data.extra.hat.includes(36666));
  csrf = html.match(/name="csrf" content="(.*?)"/)[1];
  const edit = { _base: data.base, changes: '{"hat":2776}' };
  assert.equal(
    (await post("/studio/fit", { ...edit, name: "Fit" })).status,
    200,
  );
  assert.equal(store.looks().at(-1).option_ids.hat, 2776);
  const id = store.looks().at(-1).id;
  assert.equal(
    (await post("/studio/remove", { id, _csrf: "bad" })).status,
    403,
  );
  assert.equal((await post("/studio/remove", { id })).status, 200);
  assert.equal(store.looks().length, 2);
  assert.equal((await post("/save", {})).status, 404);
  assert.equal(
    (await post("/studio/apply", { ...edit, reviewed: "yes", _csrf: "bad" }))
      .status,
    403,
  );
  assert.equal((await post("/studio/apply", edit)).status, 400);
  assert.equal(
    (
      await post("/studio/apply", {
        ...edit,
        reviewed: "yes",
        changes: '{"user_id":1}',
      })
    ).status,
    400,
  );
  avatar.option_ids.hair = 145;
  assert.equal(
    (await post("/studio/apply", { ...edit, reviewed: "yes" })).status,
    409,
  );
  assert.equal(writes, 0);
  avatar.option_ids.hair = 123;
  assert.equal(
    (await post("/studio/apply", { ...edit, reviewed: "yes" })).status,
    200,
  );
  assert.equal(writes, 1);
  assert.equal(avatar.option_ids.hat, 2776);
  assert.equal(avatar.option_ids.hair, 123);
  assert.equal(archive.report().entries[0].values.hat, 2571);
  // Simulate a rollback between verification and the next page load.
  avatar.option_ids.hat=2571;
  const nextView = JSON.parse(
    (await (await get("/studio")).text()).match(/id="account-view">([^<]+)/)[1],
  );
  assert.equal(nextView.saved,false);
  assert.ok(nextView.notices.some(n=>n.includes("changed again")));
  const partial = await post("/studio/apply", {
    _base: nextView.base,
    reviewed: "yes",
    changes: '{"top_tone1":123456}',
  });
  assert.equal(partial.status, 409);
  assert.match((await partial.json()).error, /top .*304.*61/);
  const face = await (await get("/studio")).text();
  const latest = JSON.parse(face.match(/id="account-view">([^<]+)/)[1]);
  const tone = await post("/studio/apply", {
    _base: latest.base,
    reviewed: "yes",
    changes: JSON.stringify({ pupil_tone: 0xff4a87 }),
  });
  assert.equal(tone.status, 200);
  assert.equal((await tone.json()).verified,true);
  avatar.option_ids.hat=2776;
  assert.equal(avatar.option_ids.pupil_tone, 16730759);
  assert.equal(avatar.option_ids.hat, 2776);
  avatar.option_ids.hat_tone1=15591134;
  const beforeReject=JSON.parse((await (await get("/studio")).text()).match(/id="account-view">([^<]+)/)[1]);
  const rejected=await post("/studio/apply",{_base:beforeReject.base,reviewed:"yes",changes:JSON.stringify({hat:8770})});
  assert.equal(rejected.status,409);
  assert.match((await rejected.json()).error,/403.*draft and connection were kept/);
  assert.equal(writes,4);
  assert.equal((await get("/studio")).status,200);
  unavailable = true;
  assert.equal((await get("/studio")).status, 503);
  await post("/logout", {});
  assert.equal((await get("/studio/app.js")).status, 401);
  assert.equal((await get("/security/portrait")).status,401);
  assert.equal(
    (await post("/studio/apply", { ...edit, reviewed: "yes" })).status,
    401,
  );
});


test("confirmation requires consecutive matches and never retries the write", async t => {

  const run=async (hats,check=()=>true)=>{
    let count=0;
    const result=await archive.change("test",{hat:2},"Test",check,{
      wait:async()=>{},
      fetchAvatar:async()=>({gender:1,style:5,option_ids:{top:5,hat:hats.shift()}}),
      saveAvatar:async()=>{count++}
    });
    assert.equal(count,1);
    return result.missed;
  };
  assert.deepEqual(await run([1,1,2,2]),[]);
  assert.ok((await run([1,2,1,1])).length);
  assert.ok((await run([1,2,1,2])).length);
  let calls=0;
  await assert.rejects(run([1,2,2],()=>++calls<3),/Account changed/);
});

test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));

test("original colours must settle and cannot be confirmed by unchanged or hidden fields",async()=>{
  async function reset(reads){
    const changes={top_tone1:-1};
    const result=await archive.change("test",changes,"Test",()=>true,{
      expected:{...changes,clothing_type:1,top:5},
      wait:async()=>{},
      fetchAvatar:async()=>({gender:1,style:5,option_ids:{clothing_type:1,top:5,...reads.shift()}}),
      saveAvatar:async payload=>assert.equal(Object.hasOwn(payload.option_ids,"top_tone1"),false)
    });
    return result.missed;
  }
  const old={top_tone1:0xf4f3ed}, black={top_tone1:0};
  assert.deepEqual(await reset([old,{},{}]),[]);
  assert.deepEqual(await reset([old,old,black,black]),[]);
  assert.ok((await reset([old,old,old,old])).length);
  assert.ok((await reset([old,{},black,{}])).length);
  const hidden={clothing_type:3,outfit:42};
  assert.ok((await reset([old,hidden,hidden,hidden])).length);
});
