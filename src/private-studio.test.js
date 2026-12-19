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
  if(payload.option_ids.hat===8771)
    throw Object.assign(Error("purchase"),{status:403,auth:true,purchase:["hat:8771"]});
  if(payload.option_ids.hat===8770){
    assert.equal(payload.option_ids.hat_tone1,undefined);
    throw Object.assign(Error("declined"),{status:403,auth:true});
  }
  avatar.option_ids = payload.option_ids;
  if(writes===5)unavailable=true;
  if (writes === 2) avatar.option_ids.top = 61;
  return {};
};
const site = require("./web"),
  archive = require("./archive");
test("signed-in account, private assets, named fits, stale drafts, write confirmation and logout", async (t) => {
  fs.writeFileSync(dir+"/item-finds.json",JSON.stringify({"2-5":{hat:Array.from({length:301},(_,i)=>12000000+i)}}));
  const server = site.startWeb({
    port: 0,
    items: ["hat", "hair", "outfit"],
    state: { token: "synthetic-credential" },
    store,
    password: "test-only",
  });
  t.after(() => {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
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
  assert.equal(data.itemFinds.hat.length,256);
  const pageRequest={style:"2-5",category:"hat",before:String(data.findCursors.hat)};
  const older=await (await post("/studio/discoveries",pageRequest)).json();
  assert.equal(older.ids.length,45);
  assert.equal(older.cursor,null);
  assert.equal((await post("/studio/discoveries",{...pageRequest,style:"1-5"})).status,409);
  assert.equal((await post("/studio/discoveries",{...pageRequest,_csrf:"invalid"})).status,403);
  assert.equal((await post("/studio/discoveries",{...pageRequest,category:"unknown"})).status,400);
  const batch=await (await post("/studio/discoveries",{style:"2-5",items:"hat:12000300,top:12000300"})).json();
  assert.deepEqual(batch.existing,["hat:12000300"]);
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
  const nextView = JSON.parse(
    (await (await get("/studio")).text()).match(/id="account-view">([^<]+)/)[1],
  );
  assert.equal(nextView.saved,true);
  const partial = await post("/studio/apply", {
    _base: nextView.base,
    reviewed: "yes",
    changes: '{"top_tone1":123456}',
  });
  assert.equal(partial.status, 409);
  const partialData=await partial.json();
  assert.match(partialData.error, /top .*304.*61/);
  const check=partialData.verification.id;
  const rechecked=await (await post("/studio/recheck",{check})).json();
  assert.equal(rechecked.ok,false);
  assert.equal(rechecked.rows.find(r=>r.field==="top").matched,false);
  assert.equal(rechecked.rows.find(r=>r.field==="top_tone1").matched,true);
  assert.equal(writes,2);
  const face = await (await get("/studio")).text();
  const latest = JSON.parse(face.match(/id="account-view">([^<]+)/)[1]);
  const rgb={_base:latest.base,action:"start",reviewed:"yes",colour:"0"};
  assert.equal((await post("/studio/rgb-eyes",{...rgb,_csrf:"bad"})).status,403);
  assert.equal((await post("/studio/rgb-eyes",{...rgb,reviewed:"no"})).status,403);
  assert.equal((await post("/studio/apply",{...rgb,mode:"rgb-eyes",changes:'{"pupil_tone":1}'})).status,409);
  assert.equal(writes,2);
  const tone=await post("/studio/rgb-eyes",{...rgb,changes:'{"hat":1}'});
  assert.equal(tone.status,200);
  const receipt=await tone.json();
  assert.equal(receipt.enabled,true);
  assert.equal(receipt.colour,0xff304d);
  assert.notEqual(receipt.base,latest.base);
  const savedPage=await (await get("/studio")).text();
  const fresh=JSON.parse(savedPage.match(/id="account-view">([^<]+)/)[1]);
  assert.equal(receipt.base,fresh.base);
  assert.equal(fresh.rgbEyes.enabled,true);
  assert.equal(fresh.rgbEyes.binding,undefined);
  assert.equal((await (await post("/studio/rgb-eyes",rgb)).json()).cycle,receipt.cycle);
  assert.equal((await (await post("/studio/rgb-eyes",{action:"stop"})).json()).enabled,false);
  assert.equal((await (await post("/studio/rgb-eyes",rgb)).json()).enabled,false);
  assert.equal(writes,3);
  const firstBackup=archive.report().entries[0];
  assert.equal(firstBackup.source,"RGB eyes");
  assert.equal(archive.snapshot(avatar,"RGB eyes"),firstBackup.id);
  assert.notEqual(archive.snapshot({...avatar,option_ids:{...avatar.option_ids,hat:4}},"RGB eyes"),firstBackup.id);
  assert.equal(avatar.option_ids.pupil_tone, 0xff304d);
  assert.equal(avatar.option_ids.hat, 2776);
  avatar.option_ids.hat_tone1=15591134;
  const beforeReject=JSON.parse((await (await get("/studio")).text()).match(/id="account-view">([^<]+)/)[1]);
  const rejected=await post("/studio/apply",{_base:beforeReject.base,reviewed:"yes",changes:JSON.stringify({hat:8770})});
  assert.equal(rejected.status,409);
  assert.match((await rejected.json()).error,/403.*draft and connection were kept/);
  assert.equal(writes,4);
  assert.equal((await post("/studio/recheck",{check})).status,409);
  const slow=await (await post("/studio/apply",{_base:beforeReject.base,reviewed:"yes",changes:JSON.stringify({hat:2571})})).json();
  assert.equal(slow.verification.waiting,true);
  unavailable=false;
  const retry={check:slow.verification.id};
  assert.equal((await (await post("/studio/recheck",retry)).json()).ok,true);
  assert.equal((await post("/studio/recheck",retry)).status,409);
  assert.equal(writes,5);
  avatar.option_ids.hat=999;
  const changed=JSON.parse((await (await get("/studio")).text()).match(/id="account-view">([^<]+)/)[1]);
  assert.equal(changed.saved,false);
  assert.deepEqual(changed.paid,{});
  const price=await post("/studio/apply",{_base:changed.base,reviewed:"yes",changes:JSON.stringify({hat:8771})});
  assert.equal(price.status,409);
  assert.deepEqual((await price.json()).paid,{"hat:8771":"purchase"});
  assert.equal(avatar.option_ids.hat,999);
  assert.match(await (await get("/studio")).text(),/"hat:8771":"purchase"/);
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

