"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const crypto = require("node:crypto");
const path = require("node:path");
const dir = fs.mkdtempSync(
  path.join(require("node:os").tmpdir(), "locker-sec-"),
);
process.env.DATA_DIR = dir;
process.env.LOCKER_STORAGE_KEY = crypto.randomBytes(32).toString("hex");
delete process.env.RAILWAY_PUBLIC_DOMAIN;
const sec = require("./security");
const store = require("./store");
const { startWeb } = require("./web");
test("protected storage, sign-in, sessions, studio and MFA", async (t) => {
  const sample = "synthetic-secret-only";
  fs.writeFileSync(
    path.join(dir, "state.json"),
    JSON.stringify({ token: sample, obsolete: "retired" }),
  );
  fs.writeFileSync(
    path.join(dir, "token-history.json"),
    JSON.stringify([{ token: sample, addedAt: 1 }]),
  );
  assert.equal(store.load().token, sample);
  assert.deepEqual(store.load(), { token: sample });
  store.logToken(sample, "ok");
  assert.equal(store.history().length, 1);
  for (const file of ["state.json", "token-history.json"]) {
    const name = path.join(dir, file);
    assert.equal(fs.readFileSync(name, "utf8").includes(sample), false);
    assert.equal(fs.statSync(name).mode & 0o777, 0o600);
  }
  assert.equal(sec.totp(Buffer.from("12345678901234567890"), 1), "287082");
  assert.equal(sec.base32(Buffer.from("foobar")), "MZXW6YTBOI");
  assert.throws(() => sec.unseal(sec.seal({ a: 1 }, "factor"), "settings"));
  const password = "sample-test";
  const server = startWeb({
    password,
    port: 0,
    items: [],
    state: {},
    store,
    persist: () => true,
  });
  t.after(() => {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  await require("node:events").once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port;
  let cookie = "",
    csrf = "";
  const get = (p) => fetch(url + p, { headers: { cookie } });
  const post = (p, data = {}, origin = url.replace("http:", "https:")) =>
    fetch(url + p, {
      method: "POST",
      redirect: "manual",
      headers: { cookie, origin },
      body: new URLSearchParams({ _csrf: csrf, ...data }),
    });
  const login = async (code) => {
    let response=await post("/signin",{username:"1",password});
    if(response.status===200){
      const challenge=(await response.text()).match(/name="challenge" value="(\w+)"/)[1];
      const old=cookie;
      cookie=[cookie,response.headers.get("set-cookie").split(";")[0]].filter(Boolean).join("; ");
      response=await post("/signin",{challenge,code:code||""});
      cookie=old;
    }
    if (response.status !== 303) return response.status;
    const raw = response.headers.get("set-cookie");
    assert.match(
      raw,
      /__Host-locker=.*HttpOnly; Secure; SameSite=Strict; Path=\//,
    );
    cookie = raw.split(";")[0];
    const html = await (await get("/security")).text();
    csrf = html.match(/name="csrf" content="([a-f0-9]+)"/)[1];
    assert.ok(html.includes('name="_csrf" value="' + csrf + '"'));
    return 303;
  };
  assert.equal((await get("/security/admin")).status, 401);
  assert.equal((await get("/security")).status, 401);
  assert.equal(await login(), 303);
  const firstDevice=cookie;
  cookie="";
  assert.equal(await login(),303);
  assert.equal((await post("/security/others",{_csrf:""})).status,403);
  assert.equal((await post("/security/others")).status,303);
  assert.equal((await get("/security")).status,200);
  assert.equal((await fetch(url+"/security",{headers:{cookie:firstDevice}})).status,401);
  assert.equal((await post("/security/start", { _csrf: "" })).status, 403);
  assert.match(await (await get("/security")).text(), /Two-factor sign-in/);
  assert.equal(
    (await post("/studio/collection", { paused: 1 }, "https://other.test"))
      .status,
    403,
  );
  assert.equal((await post("/studio/collection", { _csrf: "" })).status, 403);
  const data = JSON.stringify({ stars: ["hat:2776"], folders: {}, cards: [] });
  const sync = await post("/studio/collection", {
    style: "1-5",
    revision: 0,
    data,
  });
  assert.equal(sync.status, 200);
  assert.deepEqual((await sync.json()).stars, ["hat:2776"]);
  assert.equal(
    (await post("/scanner", { json: '{"hat":[8888888]}', from: 1 })).status,
    404,
  );
  assert.equal((await get("/results")).status, 404);
  assert.equal(
    (await post("/signin", { password: "x".repeat(11000) })).status,
    413,
  );
  const original = sec.base32;
  let secret;
  sec.base32 = (b) => {
    secret = b;
    return original(b);
  };
  const setup = await (await post("/security/start", { password })).text();
  assert.ok(setup.includes(original(secret)));
  const code = sec.totp(secret, Math.floor(Date.now() / 30000));
  const done = await (await post("/security/confirm", { code })).text();
  const recovery = done.match(/<pre>([a-f0-9]+)/)[1];
  assert.equal((await post("/logout")).status, 303);
  assert.equal((await get("/security/admin")).status, 401);
  assert.equal((await get("/security")).status, 401);
  assert.equal(await login(), 401);
  assert.equal(await login(code), 401);
  assert.equal(await login(recovery), 303);
  assert.equal(await login(recovery), 401);
  assert.equal((await post("/security/end")).status, 303);
  assert.equal((await get("/security/admin")).status, 401);
  assert.equal((await get("/security")).status, 401);
  assert.equal(
    await login(sec.totp(secret, Math.floor(Date.now() / 30000) + 1)),
    303,
  );
  const now = Date.now;
  Date.now = () => now() + 401 * 86400000;
  try {
    assert.equal((await get("/security/admin")).status, 200);
  } finally {
    Date.now = now;
  }
});
