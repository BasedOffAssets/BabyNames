"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {banner, decorate, validateSet} = require("./portrait");
const {palettes, families} = require("../studio/atelier");

test("each Atelier family, motif and finish fits the artwork budget", () => {
  for (const i of families.keys()) {
    for (const p of palettes.keys()) {
      const code = "A" + i + p.toString(36) + (p % 8) + ((i + p) % 9) + "zzzz";
      assert.ok(validateSet(code), code);
    }
  }
});

test("profile artwork uses local references and keeps owner RGB separate from faces", () => {
  const seen = new Set();
  const check = (html, owner) => {
    assert.equal(html.includes("prism29"), owner);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    for (const id of ids) {
      assert.ok(!seen.has(id), id);
      seen.add(id);
    }
    for (const ref of html.matchAll(/(?:href="#|url\(#)([^")]+)/g)) {
      assert.ok(ids.includes(ref[1]), ref[1]);
    }
  };
  for (const scene of ["Vice","Alpine","Bloom","Metro","Eclipse","Eclipse"]) {
    check(banner({scene}), scene === "Eclipse");
  }
  for (const frame of ["Wings","Crown","Lotus","Inferno","Frost","Regalia","Regalia"]) {
    const markup = decorate("FACE", {frame});
    assert.match(markup, /FACE<svg/);
    check(markup, frame === "Regalia");
  }
  assert.doesNotMatch(decorate("FACE",{frame:"Bare"}), /<svg/);
});
