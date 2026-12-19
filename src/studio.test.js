"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const esbuild = require("esbuild");
const path = require("node:path");
// Run the actual browser model with a synthetic wardrobe and no remote requests.
const bundle = esbuild.buildSync({
  stdin: {
    contents:
      'export {fromFit} from "./closet";export * from "./daily";export * from "./model";export * from "./sync";export {delta,live} from "./account"',
    resolveDir: path.resolve(__dirname, "../studio"),
  },
  platform: "node",
  format: "cjs",
  bundle: true,
  write: false,
  external: ["react"],
});
const api = { exports: {} };
const initial = {
  top: 304,
  bottom: 134,
  outerwear: 531,
  sock: 295,
  clothing_type: 1,
};
const collection = { stars: ["top:304"], cards: [], folders: {}, revision: 1 };
const account = {
  current: initial,
  style: "1-5",
  catalog: {},
  version: 5,
  gender: 1,
  looks: [],
  extra: {},
  collection,
};
let cache = null;
new Function(
  "module",
  "require",
  "document",
  "localStorage",
  bundle.outputFiles[0].text,
)(
  api,
  require,
  {
    getElementById: () => ({ textContent: JSON.stringify(account) }),
    querySelector: () => ({ content: "test" }),
  },
  { getItem: () => cache },
);
const { resolveLook, delta, merge, hydrate, initial: store } = api.exports;
test("Restoring a complete outfit keeps removed layers off", () => {
  const restored = resolveLook(initial, {
    top: 304,
    bottom: 134,
    clothing_type: 1,
  });
  assert.deepEqual(delta(restored), { outerwear: -1, sock: -1 });
  assert.deepEqual(delta(resolveLook(initial, { top: 61 })), { top: 61 });
});
test("Full outfits omit conflicting separates", () => {
  const result = resolveLook(initial, { outfit: 123, clothing_type: 3 });
  assert.equal(result.top, undefined);
  assert.equal(result.outerwear, undefined);
  assert.equal(result.outfit, 123);
});
test("Concurrent favourites preserve additions and removals", () => {
  const combined = merge(
    collection,
    { ...collection, stars: ["top:61"] },
    { ...collection, stars: ["top:304", "hat:1"] },
  );
  assert.deepEqual(combined.stars.sort(), ["hat:1", "top:61"]);
});
test("Broken local cache does not prevent loading server favourites", () => {
  for (const value of [
    "{",
    JSON.stringify({ mine: { stars: [null], cards: [], folders: {} } }),
  ]) {
    cache = value;
    assert.deepEqual(hydrate(store).stars, collection.stars);
  }
});

test("Daily styling uses personal pieces, stays stable and refreshes with the day", () => {
  const { dailyPicks, canon } = api.exports;
  const wardrobe = {
    top: [61, 179, 304],
    bottom: [114, 116, 134, 362, 683],
    footwear: [468, 745],
    hat: [1, 2, 3],
  };
  const prefs = {
    ...store,
    stars: ["top:61"],
    saved: [{ v: { bottom: 683 } }],
    recent: ["footwear:745"],
  };
  const base = { ...initial, hair: 50, footwear: 468 };
  const looks = (date, p = prefs) =>
    dailyPicks(date, p, wardrobe, base, "#ccff00");
  const today = looks("2026-12-14");
  assert.deepEqual(today, looks("2026-12-14"));
  assert.equal(new Set(today.map((l) => canon(l.v))).size, 5);
  assert.equal(today[0].v.top, 61);
  assert.equal(today[0].color, "#ccff00");
  assert.equal(today[1].v.bottom, 683);
  assert.equal(today[2].v.footwear, 745);
  assert.equal(today[3].reason, "Daily mix");
  assert.notDeepEqual(
    today.map((l) => l.v),
    looks("2026-12-15").map((l) => l.v),
  );
  assert.ok(
    looks("2026-12-14", { ...prefs, locks: ["top"] }).every(
      (l) => l.v.top === 304 && l.v.hair === 50,
    ),
  );
  assert.ok(looks("2026-12-14", store).length > 1);
});

test("Backups stay with the matching style and raw catalogue dumps are ignored", () => {
  const {importData} = api.exports;
  const data = {version:"locker-studio-1", style:"1-5", stars:["top:61"], folders:[null]};
  assert.deepEqual(importData(data, store).stars, ["top:61"]);
  assert.throws(() => importData({...data, style:"2-5"},store), /Different avatar/);
  assert.throws(() => importData({rows:[{category:"top",id:123}]}, store), /No compatible/);
});

test("Bags appear once, work over full outfits and respect layer locks", () => {
  const {bagIds, change, fromFit, src} = api.exports;
  const fit = {outfit:123, clothing_type:3, bag:45};
  const saved = [{v:fit}];
  assert.deepEqual(bagIds({...store, saved, extra:{bag:[45,-1,12]}, stars:["bag:30"]}),[45,12,30]);
  assert.ok(fromFit(fit).some(row => row.key === "bag" && row.id === 45));
  assert.equal(change(fit,"bag",12,["bag"]),fit);
  const next = change(fit,"bag",12);
  assert.equal(next.outfit,123);
  assert.equal(new URL(src(next)).searchParams.get("bag"),"12");
  const removed = change(next,"bag",-1);
  assert.equal(removed.bag,-1);
  assert.equal(new URL(src(removed)).searchParams.has("bag"),false);
});

test("Main clothing recovery leaves the current identity alone and rejects incomplete snapshots",()=>{
  const {recoverClothing}=api.exports;
  const now={hair:35,hat:2,body:7,top:34,top_tone1:22,footwear:5,bottom:12,sock:4,clothing_type:1};
  const before={top:44,bottom:54,top_tone1:0,footwear:6,hair:70,hat:4,body:9,outfit:12,clothing_type:1};
  const next=recoverClothing(now,before);
  assert.deepEqual(next,{hair:35,hat:2,body:7,top:44,bottom:54,footwear:6,top_tone1:0,clothing_type:1});
  assert.deepEqual(recoverClothing(now,{...before,clothing_type:3}),{hair:35,hat:2,body:7,outfit:12,clothing_type:3});
  assert.equal(recoverClothing(now,{top:55}),null);
  assert.equal(now.top,34);
});

test("dress membership follows loaded discovery pages",()=>{
  const {live,isDress}=api.exports;
  const before=live.itemFinds;
  try{
    const id=9900111;
    live.itemFinds={dress:[id]};
    assert.equal(isDress(id),true);
    live.itemFinds={dress:[id+1]};
    assert.equal(isDress(id),false);
    assert.equal(isDress(id+1),true);
    assert.equal(isDress(10000329),true);
  }finally{live.itemFinds=before}
});
