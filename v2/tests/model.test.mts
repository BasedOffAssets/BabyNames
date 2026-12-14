import { test } from "node:test";
import assert from "node:assert/strict";
import {
  change,
  initial,
  importData,
  presets,
  canon,
  dna,
  src,
  match,
} from "../app/model";
import { PGlite } from "@electric-sql/pglite";
import { migrate, gather } from "../scripts/migrate.mjs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
test("preset and code stability", () => {
  presets.forEach((l, i) => assert.equal(src(l.v), "/" + i + ".webp"));
  assert.equal(dna({ hat: 5, hair: 3 }), dna({ hair: 3, hat: 5 }));
});
test("locks and garment switching", () => {
  const x = initial.v;
  assert.equal(change(x, "outfit", 927623, ["top"]), x);
  const y = change(x, "outfit", 927623);
  assert.equal(y.top, undefined);
  assert.equal(change(y, "footwear", 745, ["outfit"]), y);
  const z = change(y, "top", 179);
  assert.equal(z.outfit, undefined);
  assert.equal(z.top, 179);
  assert.equal(match(x, 234, ["outerwear"]).outerwear_tone1, x.outerwear_tone1);
});
test("legacy backup and catalogue merges are idempotent", () => {
  const old = {
    version: 2,
    folders: [{ name: "A", ids: ["top:61"] }],
    favourites: ["hat:2776", "hat:2776"],
    presets: [{ name: "My fit", values: initial.v }],
  };
  const s = importData(old, initial);
  assert.equal(s.saved.length, 1);
  assert.deepEqual(s.stars, ["hat:2776"]);
  assert.deepEqual(importData(old, s), s);
  const v = importData(
    [
      { category: "top", id: 22222 },
      { category: "top", id: 22222 },
    ],
    s,
  );
  assert.deepEqual(v.extra.top, [22222]);
  assert.equal(canon(v.v), canon(s.v));
});
test("Postgres staging is lossless and excludes account files", async () => {
  const db = new PGlite(),
    dir = await mkdtemp("./test-");
  try {
    await writeFile(
      dir + "/looks.json",
      JSON.stringify({ box: "sample", iv: "test" }),
    );
    await writeFile(dir + "/scan-results.json", JSON.stringify({ rows: [] }));
    await writeFile(dir + "/state.json", "{}");
    const pack = await gather(dir);
    assert.equal(pack.length, 2);
    await migrate(db, pack);
    await migrate(db, pack);
    assert.equal(
      (await db.query("SELECT * FROM locker_snapshots")).rows.length,
      2,
    );
    await assert.rejects(
      migrate(db, [{ ...pack[0], data: Buffer.from("changed") }]),
    );
  } finally {
    await db.close();
    await rm(dir, { recursive: true });
  }
});
test('sample fields survive preview validation and imports',async()=>{
 const {clean}=await import('../app/model')
 for(const look of presets)assert.deepEqual(clean(look.v),look.v)
})
