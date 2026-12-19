"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const view = {
  style: "1-5",
  version: 5,
  gender: 1,
  current: require("../studio/base.json"),
  catalog: require("./catalog.json")["1-5"],
};
const code = require("esbuild").buildSync({
  stdin: {
    contents: 'export * from "./club-tools"; export {dna} from "./model"',
    resolveDir: path.join(__dirname, "../studio"),
  },
  bundle: true,
  platform: "node",
  format: "cjs",
  write: false,
  jsx: "automatic",
  external: ["react", "react/jsx-runtime"],
}).outputFiles[0].text;
const mod = { exports: {} };
new Function("module", "exports", "require", "document", code)(
  mod,
  mod.exports,
  require,
  {
    getElementById: () => ({ textContent: JSON.stringify(view) }),
    querySelector: () => ({ content: "fixture" }),
  },
);
const { seasonal, showroom, dna, validate } = mod.exports;
test("seasonal editions rotate every day and feature Sunday issues", () => {
  const days = Array.from({ length: 3 }, (_, i) =>
    seasonal("2026-12-" + (13 + i)),
  );
  assert.equal(days[0].special, true);
  assert.equal(days[1].special, false);
  assert.equal(new Set(days.map((d) => d.layout)).size, 3);
  assert.equal(days[2].season, "Winter");
  assert.equal(seasonal("2026-06-21").season, "Summer");
});
test("showroom keeps a pinned look and rotates through the remaining archive", () => {
  const saved = Array.from({ length: 8 }, (_, i) => ({ v: { hat: i + 1 } }));
  const pins = [dna(saved[6].v)];
  const seen = new Set();
  for (let n = 0; n < 7; n++) {
    const result = showroom({ saved }, { pins }, n);
    assert.equal(result[0], saved[6]);
    assert.equal(new Set(result).size, 4);
    result.forEach((l) => seen.add(l));
  }
  assert.equal(seen.size, 8);
});
test("portable backups ignore retired data and reject incompatible styles and malformed entries", () => {
  const data = {
    style: "1-5",
    version: 1,
    v: view.current,
    p: { pins: [], room: 1, finish: 2, designs: {} },
    folders: {},
    stars: ["hat:13"],
    locks: [],
    recent: [],
    saved: [],
    cards: [],
    binder: {
      packs: [0],
      room: {
        order: Array.from({ length: 760 }, (_, i) => 759 - i),
        stars: [0],
        viewed: [0],
        bookmark: 6,
      },
    },
  };
  assert.equal(validate(data).binder,undefined);
  assert.equal(validate(data).p.designs,undefined);
  for (const bad of [
    { version: 0 },
    { style: "2-5" },

    { cards: [{}] },
    { stars: ["invalid"] },
  ])
    assert.throws(() => validate({ ...data, ...bad }));
});

test("Retired tools and settings are absent from the shipped application",()=>{
  const fs=require("node:fs");
  const asset=name=>fs.readFileSync(path.join(__dirname,"../studio/dist",name),"utf8");
  assert.doesNotMatch(asset("app.js"),/Fitting room|Photo booth|Cover Studio|Poster studio|Saved covers|Save cloud draft|Compact library/i);
  assert.doesNotMatch(asset("app.css"),/\.fitLaunch|\.workroom|\.cxRoom|\.relay22|\.customFront|data-theme=|data-compact=/);
  assert.doesNotMatch(asset("app.js"),/Weekly covers|Daily style/i);
  assert.match(asset("app.js"),/Your Bitmoji/);
});
