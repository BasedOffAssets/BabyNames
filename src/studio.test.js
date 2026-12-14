"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const esbuild = require("esbuild");
const path = require("node:path");
// Run the actual browser model with a synthetic wardrobe and no remote requests.
const bundle = esbuild.buildSync({
  stdin: {
    contents:
      'export * from "./model";export * from "./sync";export {delta} from "./account"',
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
