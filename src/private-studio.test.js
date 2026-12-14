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
  avatar.option_ids = payload.option_ids;
  if (writes === 2) avatar.option_ids.top = 61;
  return {};
};
const site = require("./web"),
  archive = require("./archive"),
  scanner = require("./scanner");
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
  assert.ok(!(await (await get("/studio")).text()).includes("account-view"));
  const login = await post("/login", { password: "test-only" });
  headers.cookie = login.headers.get("set-cookie").split(";")[0];
  assert.equal(login.headers.get("location"), "/studio");
  scanner.save({
    rows: [{ key: "hat", id: 36666, source: "Public" }],
    logs: [],
    paused: true,
  });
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
  const nextView = JSON.parse(
    (await (await get("/studio")).text()).match(/id="account-view">([^<]+)/)[1],
  );
  const partial = await post("/studio/apply", {
    _base: nextView.base,
    reviewed: "yes",
    changes: '{"top_tone1":123456}',
  });
  assert.equal(partial.status, 409);
  assert.match((await partial.json()).error, /top .*304.*61/);
  unavailable = true;
  assert.equal((await get("/studio")).status, 503);
  await post("/logout", {});
  assert.equal((await get("/studio/app.js")).status, 401);
  assert.equal(
    (await post("/studio/apply", { ...edit, reviewed: "yes" })).status,
    401,
  );
});
