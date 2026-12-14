"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "locker-combination-"));
process.env.DATA_DIR = dir;
process.env.LOCKER_STORAGE_KEY = require("node:crypto")
  .randomBytes(32)
  .toString("hex");
const dial = require("./dial");
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
test("The dial is opt-in and a failed confirmation preserves the previous choice", async () => {
  const sample = "031449";
  assert.equal(dial.enabled(), false);
  assert.equal(await dial.verify(sample), false);
  const record = await dial.prepare(sample, sample);
  dial.save(record);
  assert.equal(dial.enabled(), true);
  assert.equal(await dial.prepare(sample, ""), null);
  assert.equal(await dial.verify(sample), true);
  assert.equal(await dial.verify("00" + sample.slice(2)), false);
  dial.remove();
  assert.equal(await dial.verify(sample), false);
});
test("Require exactly three valid positions", async () => {
  for (const s of [
    "",
    "005049",
    "00".repeat(10),
    "00112233445566778899",
    "000102030405060708",
  ])
    assert.equal(await dial.prepare(s, s), null);
});
test("Previously saved ten-position combinations remain usable until replaced", async () => {
  const crypto = require("node:crypto");
  const security = require("./security");
  const old = "03141649010407182342";
  const salt = crypto.randomBytes(16).toString("hex");
  const digest = crypto
    .scryptSync(old, salt, 32, {
      N: 32768,
      r: 8,
      p: 3,
      maxmem: 64 * 1024 * 1024,
    })
    .toString("hex");
  dial.save(security.seal({ salt, digest }, "locker-dial-v1"));
  assert.equal(dial.size(), 10);
  assert.equal(await dial.verify(old), true);
  assert.equal(await dial.verify(old.slice(0, 6)), false);
  dial.save(await dial.prepare("490001", "490001"));
  assert.equal(dial.size(), 3);
  assert.equal(await dial.verify(old), false);
  dial.remove();
});
