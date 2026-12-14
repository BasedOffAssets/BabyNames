const test = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "locker-test-"));
process.env.DATA_DIR = dir;
process.env.LOCKER_STORAGE_KEY = require("node:crypto")
  .randomBytes(32)
  .toString("hex");
const collection = require("./collection");
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
test("Sync persists collections, separates styles and rejects stale edits", () => {
  const data = {
    stars: ["top:1"],
    folders: { Summer: ["top:1"] },
    cards: [{ name: "Summer", color: "#ffea22", v: { top: 1 } }],
  };
  assert.equal(collection.put("1-5", 0, JSON.stringify(data)), 200);
  assert.deepEqual(collection.get("1-5").cards, data.cards);
  assert.equal(collection.get("2-5").revision, 0);
  assert.equal(
    collection.put("1-5", 0, JSON.stringify({ ...data, cards: [] })),
    409,
  );
  assert.equal(collection.get("1-5").cards.length, 1);
  assert.ok(
    !fs
      .readFileSync(path.join(dir, "studio-collection.json"), "utf8")
      .includes("Summer"),
  );
});
test("Malformed and oversized records are rejected", () => {
  for (const raw of [
    "null",
    "{",
    "x".repeat(500001),
    JSON.stringify({ stars: [42], folders: {}, cards: [] }),
  ])
    assert.equal(collection.put("1-5", 0, raw), 400);
});
