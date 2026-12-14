"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os");
const { Worker } = require("node:worker_threads");
const { once } = require("node:events");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "locker-art-"));
process.env.DATA_DIR = dir;
const art = require("./daily-art");
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
test("London calendar rolls over in summer and winter", () => {
  assert.equal(art.day(new Date("2026-07-02T23:00:00Z")), "2026-07-03");
  assert.equal(art.day(new Date("2026-12-02T23:59:59Z")), "2026-12-02");
});
test("Artwork is reproducible within a day and changes tomorrow", () => {
  const a = art.render("2026-12-14", 128);
  assert.ok(a.equals(art.render("2026-12-14", 128)));
  assert.ok(!a.equals(art.render("2026-12-15", 128)));
});
test("Worker publishes once and retains seven calendar days", async () => {
  const date = "2026-12-14";
  const run = () =>
    once(
      new Worker(require.resolve("./daily-art"), { workerData: { date } }),
      "exit",
    );
  fs.mkdirSync(path.dirname(art.filename(date)));
  for (let n = 6; n <= 13; n++)
    fs.writeFileSync(
      art.filename("2026-12-" + String(n).padStart(2, "0")),
      "old",
    );
  await run();
  const mtime = fs.statSync(art.filename(date)).mtimeMs;
  assert.equal(art.list(date).length, 7);
  assert.equal(art.list(date)[0].date, date);
  assert.equal(fs.existsSync(art.filename("2026-12-07")), false);
  await run();
  assert.equal(fs.statSync(art.filename(date)).mtimeMs, mtime);
});
