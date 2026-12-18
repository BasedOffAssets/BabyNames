const test = require("node:test");
const assert = require("node:assert/strict");
const valid = require("./form-origin");
const railway = "bitmoji.up.railway.app";
const custom = "locker.example.test";
const form = host => ({host, origin: "https://" + host, "sec-fetch-site": "same-origin"});

test("generated Railway URL works when a custom domain is primary", () => {
  assert.equal(valid(form(railway), custom), true);
  assert.equal(valid(form(custom), custom), true);
  assert.equal(valid(form(railway), railway), true);
  assert.equal(valid(form("localhost:3000")), true);
});
test("forms must still originate on the exact serving host", () => {
  for (const origin of [undefined, "null", "https://" + custom, "http://" + railway])
    assert.equal(valid({...form(railway), origin}, custom), false);
  assert.equal(valid(form("other.up.railway.app"), custom), false);
  assert.equal(valid({...form(railway), "sec-fetch-site":"cross-site"}, custom), false);
});

test("renamed service domain works while Railway still advertises its old hostname", () => {
  const retired = "bot-production-2d28331f.up.railway.app";
  assert.equal(valid(form(railway), retired), true);
  assert.equal(valid(form(retired), railway), false);
  assert.equal(valid(form(railway + ".example.test"), railway), false);
  assert.equal(valid({...form(railway), origin:"https://" + retired}, railway), false);
});
