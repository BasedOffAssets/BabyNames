const assert = require("node:assert/strict"),
  test = require("node:test"),
  path = require("node:path");
const bundle = require("esbuild").buildSync({
  entryPoints: [path.join(__dirname, "../studio/closet.ts")],
  bundle: true,
  write: false,
  platform: "node",
}).outputFiles[0].text;
const mod = { exports: {} };
new Function("module", bundle)(mod);
const { inspect, fromFit, unique } = mod.exports;
test("counts, order IDs, messages and generic products are not inventory", () => {
  const r = inspect(
    JSON.stringify({
      "Bitmoji Usage History": { "Number of outfits saved": 4 },
      orders: [{ id: 345 }],
      messages: [{ closet: { hat: 456 } }],
      closet: [{ id: 8888 }, { category: "hotel", itemId: 1 }],
    }),
  );
  assert.equal(r.count, 4);
  assert.deepEqual(r.items, []);
  assert.throws(() => inspect("<html>"));
  assert.throws(() => inspect("x".repeat(8388609)));
});
test("explicit wardrobe items only, retain colours and strip unrelated fields", () => {
  const r = inspect(
    JSON.stringify({
      Bitmoji: {
        Closet: [
          { category: "Hat", itemId: "2546", name: "private" },
          { category: "hat", itemId: 2546 },
          {
            option_ids: {
              top: 61,
              top_tone1: 0,
              top_tone2: 123,
              user_id: 1234,
              hat: -1,
            },
          },
        ],
      },
    }),
  );
  assert.deepEqual(r.items, [
    { key: "hat", id: 2546, tones: {} },
    { key: "top", id: 61, tones: { top_tone1: 0, top_tone2: 123 } },
  ]);
});
test("active outfit hides stale separates, backup dates and distinct colours survive", () => {
  assert.deepEqual(
    fromFit({ outfit: 234, top: 1, clothing_type: 3 }).map((x) => x.key),
    ["outfit"],
  );
  const items = unique([
    ...fromFit({ top: 61, top_tone1: 7 }, "2026-02-01"),
    ...fromFit({ top: 61, top_tone1: 7 }, "2026-01-01"),
    ...fromFit({ top: 61, top_tone1: 8 }, "2026-01-01"),
  ]);
  assert.equal(items.length, 2);
  assert.equal(items[0].date, "2026-01-01");
});
