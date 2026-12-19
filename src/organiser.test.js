"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const root = fs.mkdtempSync(path.join(os.tmpdir(), "organiser19-"));
process.env.DATA_DIR = root;
process.env.LOCKER_STORAGE_KEY = require("node:crypto").randomBytes(32).toString("hex");
const studio = require("./private-studio"),
  store = require("./store"),
  profiles = require("./profiles"),
  ops = require("./operations");
const { update } = require("./organiser");
test.after(() => fs.rmSync(root, { recursive: true, force: true }));
test("Encrypted look edits, version rollback, profile isolation and bin", () => {
  const call = (op, rev = 0, extra = {}) =>
    update(
      store,
      studio,
      new URLSearchParams({ op, rev, id: "item", style: "2-5", ...extra }),
      (status, data) => ({ status, ...data }),
    );
  store.saveLooks([{ id: "item", key: "2-5", name: "One", option_ids: { top: 20 } }]);
  const edit = { name: "Weekend", folder: "Day/Summer", note: "secret-note", color: "#123456" };
  assert.equal(call("organise", 0, edit).status, 200);
  assert.equal(call("bin").status, 409);
  assert.equal(call("purge", 1).status, 400);
  assert.equal(call("version", 1, { index: "draft", changes: '{"token":43}' }).status, 400);
  assert.equal(call("version", 1, { index: "draft", changes: '{"top":43}' }).looks[0].v.top, 43);
  assert.equal(call("version", 2, { index: 0 }).looks[0].v.top, 20);
  assert.equal(call("duplicate", 3).looks.length, 2);
  profiles.run("a".repeat(32), () => assert.equal(call("bin", 3).status, 409));
  assert.ok(call("bin", 3).looks[1].bin);
  assert.equal(call("restore", 4).looks[1].bin, 0);
  assert.ok(!fs.readFileSync(path.join(root, "looks.json"), "utf8").includes(edit.note));
  assert.equal(call("bin", 5).status, 200);
  assert.equal(call("purge", 6).looks.length, 1);
});
test("Timed maintenance has an end, preserves Main and allows independent feature pauses", () => {
  const set = (start, end, opts = {}) =>
    ops.change(new URLSearchParams({ account: "schedule", start, end, ...opts }), {});
  const utc = (offset) => new Date(Date.now() + offset).toISOString().slice(0, 16);
  assert.equal(set(utc(0), utc(-3600000)), false);
  assert.ok(set(utc(-3600000), utc(3600000), { editing: "yes" }));
  assert.equal(ops.permissions("member").maintenance, true);
  assert.equal(ops.permissions("member").editing, true);
  assert.deepEqual(ops.permissions("main"), {});
  assert.ok(set("", "", { chat: "yes" }));
  assert.equal(ops.permissions("member").maintenance, false);
  assert.equal(ops.permissions("member").chat, true);
});
