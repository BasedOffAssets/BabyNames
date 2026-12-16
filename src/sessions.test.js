"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { once } = require("node:events");
const crypto = require("node:crypto");

test("remembered devices survive restarts, but normal sessions and revoked cookies don't", async t => {
  const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "locker-sessions-"));
  process.env.DATA_DIR = dir;
  process.env.LOCKER_STORAGE_KEY = crypto.randomBytes(32).toString("hex");
  delete process.env.RAILWAY_PUBLIC_DOMAIN;
  t.mock.method(require("./daily-art"), "schedule", () => {});
  const { startWeb } = require("./web");
  const { valid, REMEMBER_MS } = require("./sessions");
  const password = crypto.randomUUID();
  let server, url;
  async function boot(secret = password) {
    if (server) await new Promise(resolve => server.close(resolve));
    server = startWeb({ password: secret, port: 0, state: {}, store: require("./store"), persist: () => true });
    await once(server, "listening");
    url = "http://127.0.0.1:" + server.address().port;
  }
  t.after(() => {
    server?.close();
    fs.rmSync(dir, { recursive:true, force:true });
  });
  const request = (route, cookie = "", data, accept = "text/html") =>
    fetch(url + route, {
      redirect: "manual", method: data ? "POST" : "GET",
      headers: { cookie, accept, origin: url.replace("http:", "https:") },
      body: data && new URLSearchParams(data)
    });
  async function login(remember) {
    const res = await request("/login", "", { password, remember: remember ? "yes" : "" },
      remember ? "application/json" : "text/html");
    assert.equal(res.status, remember ? 200 : 303);
    const raw = res.headers.get("set-cookie");
    assert.ok(raw.endsWith("Max-Age=" + (remember ? 2592000 : 28800)));
    return raw.split(";")[0];
  }
  await boot();
  assert.match(await (await request("/")).text(), /name="remember"/);
  const first = await login(true), second = await login(true), ordinary = await login(false);
  const file = path.join(dir, "devices.json");
  assert.ok(!fs.readFileSync(file,"utf8").includes(first.split("=")[1]));
  assert.equal(fs.statSync(file).mode & 0o777, 0o600);
  await boot();
  const status = async cookie => (await request("/security",cookie)).status;
  assert.equal(await status(ordinary),401);
  assert.equal(await status(second),200);
  const html = await (await request("/security", first)).text();
  const _csrf = html.match(/name="csrf" content="(\w+)"/)[1];
  const ref = html.match(/name="ref" value="(\w+)"/)[1];
  assert.equal((await request("/security/revoke",first,{_csrf,ref})).status,303);
  await boot();
  assert.equal(await status(second),401);
  assert.equal((await request("/logout",first,{_csrf})).status,303);
  await boot();
  assert.equal(await status(first),401);
  const third = await login(true);
  await boot(crypto.randomUUID());
  assert.equal(await status(third),401);
  const sample = {active:0, expiry:REMEMBER_MS, remember:true};
  assert.ok(valid(sample,REMEMBER_MS-1));
  assert.ok(!valid(sample,REMEMBER_MS));
  assert.ok(!valid({...sample, remember:false}, 1800000));
});
