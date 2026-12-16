const test = require("node:test"),
  assert = require("node:assert/strict");
const esbuild = require("esbuild"),
  path = require("node:path");
const source = esbuild.buildSync({
  entryPoints: [path.join(__dirname, "../studio/palette.ts")],
  platform: "node",
  bundle: true,
  write: false,
}).outputFiles[0].text;
const container = { exports: {} };
new Function("module","exports","document",source)(container,container.exports,{getElementById:()=>({textContent:"{}"}),querySelector:()=>({content:""})});
const { palette, forStyle, paint, observed, variants, visibleChange } =
  container.exports;
const data = require("../studio/colours.json"),
  catalog = require("./catalog.json");
test("each catalogue swatch matches the item, style and full tone set", () => {
  let total = 0;
  for (const gender of [1, 2]) {
    for (const [tag, link] of Object.entries(forStyle(gender, 5))) {
      const [key, id] = tag.split(":");
      const rows = palette(gender, 5, key, +id);
      assert.ok(rows[0].default);
      assert.equal(rows.filter((r) => r.default).length, 1);
      const expected = new Set(
        link.groups.flatMap((i) => data.groups[i].map((r) => r.join(","))),
      );
      assert.deepEqual(
        new Set(rows.map((r) => Object.values(r.values).join(","))),
        expected,
      );
      for (const row of rows) {
        assert.equal(Object.keys(row.values).length, key === "sock" ? 4 : 10);
        assert.ok(
          Object.entries(row.values).every(
            ([k, n], i) =>
              k === key + "_tone" + (i + 1) &&
              Number.isInteger(n) &&
              n >= 0 &&
              n <= 0xffffff,
          ),
        );
      }
      total++;
    }
  }
  assert.equal(total, 223);
  assert.deepEqual(palette(1, 5, "top", 179), []);
  assert.deepEqual(palette(1, 1, "top", 61), []);
  assert.deepEqual(palette(1, 5, "hat", 2546), []);
});
test("locked colours are atomic, accessory IDs are listed, observations stay with the item", () => {
  const v = { hat: 2546, hat_tone1: 0, hat_tone2: 45, hair_tone: 10, top: 61 };
  const choice = palette(1, 5, "top", 61)[0];
  for (const lock of ["top", "top_tone7"])
    assert.equal(paint(v, "top", choice.values, [lock]), v);
  assert.deepEqual(observed(v, "hat", 2546), { hat_tone1: 0, hat_tone2: 45 });
  assert.deepEqual(observed(v, "hat", 2548), {});
  for (const [k, groups] of Object.entries(variants))
    for (const family of groups)
      for (const id of Object.keys(family)) {
        for (const style of ["1-5", "2-5"])
          assert.ok(catalog[style][k].includes(+id));
      }
});
test("preview comparison rejects scattered noise and unrelated areas", () => {
  const a = new Uint8ClampedArray(40000).fill(255),
    b = a.slice();
  for (let i = 0; i < 8; i++) b[4 * i] = 0;
  assert.equal(visibleChange(a, b, 100, "hat"), false);
  b.fill(0, 30000, 34000);
  assert.equal(visibleChange(a, b, 100, "hat"), false);
  for (let i = 0; i < 120; i++) b[4 * i] = 0;
  assert.equal(visibleChange(a, b, 100, "hat"), true);
});

test("preview families are disjoint, reversible and restricted to the right style", () => {
  const {choicesFor, familyFor}=container.exports;
  for (const [slot,families] of Object.entries(variants)) {
    const ids=new Set();
    for(const family of families) {
      for(const [id,ink] of Object.entries(family)) {
        assert.match(ink,/^#[0-9a-f]{6}$/i);
        assert(!ids.has(id),slot+" "+id);
        ids.add(id);
        assert.equal(familyFor(5,slot,+id),family);
        assert.equal(familyFor(1,slot,+id),undefined);
        const rows=choicesFor(1,5,slot,+id);
        assert.deepEqual(rows.map(r=>r.values[slot]),Object.keys(family).map(Number));
        assert.deepEqual(rows.find(r=>r.default).values,{[slot]:+id});
      }
    }
  }
  assert.deepEqual(choicesFor(1,5,"hat",2869).map(r=>r.values.hat),[2868,2869,2870,2871]);
  assert.deepEqual(choicesFor(1,5,"hat",2776),[]);
  assert.equal(choicesFor(1,5,"top",304).length,palette(1,5,"top",304).length);
});

test("print previews and wear preserve the chosen item ID, full palettes and locks",()=>{
  const code=esbuild.buildSync({entryPoints:[path.join(__dirname,"../studio/avatar-prints.js")],bundle:true,platform:"node",write:false}).outputFiles[0].text;
  const lib={exports:{}};
  new Function("module","exports",code)(lib,lib.exports);
  let worn;
  const locks=[];
  const prints=lib.exports.avatarPrints({
    current:{hat:2869},looks:[],catalog:catalog["1-5"],locks,
    colors:(k,n)=>container.exports.choicesFor(1,5,k,n),
    change:(v,k,n)=>({...v,[k]:n}),src:v=>v,apply:(...args)=>{worn=args}
  });
  const hat=[["hat",2869]];
  assert.equal(prints.image(hat,0,3).hat,2871);
  prints.wear(hat,3);assert.deepEqual(worn,[{hat:2871},"hat",2871]);
  assert.equal(prints.variants(["top",304]).length,palette(1,5,"top",304).length);
  locks.push("hat");assert.equal(prints.canWear(hat,1),false);
});
