const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const esbuild = require("esbuild");
const doors = require("./editions");
const pass = require("./pass");

test("Each public locker has a matching destination, interior and dial", () => {
  const html = doors();
  const routes = [...pass.picker.matchAll(/name="start" value="([^"]+)"/g)].map(
    (m) => m[1],
  );
  assert.deepEqual(routes, [
    "Home",
    "Wardrobe",
    "Studio",
    "Vault",
    "Collection",
  ]);
  assert.equal((html.match(/class="wheel"/g) || []).length, routes.length);
  routes.forEach((name, i) => {
    assert.ok(html.includes('class="roomArt r' + i + '"'));
    assert.ok(html.includes('id="edition0' + (i + 1) + '"'));
    assert.ok(
      html.includes(
        'class="sticker">' +
          (name === "Vault" ? "Discover" : name).toUpperCase() +
          "</div>",
      ),
    );
  });
});
const moduleText = esbuild.buildSync({
  entryPoints: [path.join(__dirname, "../studio/printshop.js")],
  bundle: true,
  platform: "node",
  format: "cjs",
  write: false,
}).outputFiles[0].text;
const api = { exports: {} };
new Function("module", "document", moduleText)(api, {
  getElementById: () => ({
    textContent: '{"current":{},"gender":1,"version":5,"catalog":{}}',
  }),
  querySelector: () => ({ content: "test" }),
});
const { pdf, frame, lenticular, products, sets } = api.exports;
test("Magazine PDF offsets account for binary page content", async () => {
  const binary = new Uint8Array([255, 216, 0, 10, 255, 217]);
  const file = pdf([binary, binary]);
  const contents = Buffer.from(await file.arrayBuffer()).toString("latin1");
  assert.match(contents, /\/Count 2 /);
  const offset = +contents.match(/startxref\n(\d+)/)[1];
  assert.equal(contents.slice(offset, offset + 4), "xref");
  const rows = contents.slice(offset).split("\n");
  for (let i = 1; i <= 8; i++)
    assert.ok(
      contents.slice(+rows[i + 2].slice(0, 10)).startsWith(i + " 0 obj"),
    );
});
test("All six film transitions start on the requested frame", () => {
  const calls = [],
    canvas = { getContext: () => ({ drawImage: (x) => calls.push(x) }) };
  for (let i = 0; i < 6; i++) frame(canvas, ["A", "B"], 1, 0, i);
  assert.deepEqual(calls, Array(6).fill("B"));
  assert.equal(sets.length, 10);
  assert.equal(products.length, 8);
});
test("Double Take reveals the complete second portrait at full tilt", () => {
  let width = 0;
  const canvas = {
    width: 720,
    height: 900,
    getContext: () => ({
      drawImage: (img, x, y, w) => {
        if (img === "B") width += w;
      },
      beginPath() {},
      roundRect() {},
      fill() {},
      createLinearGradient: () => ({ addColorStop() {} }),
    }),
  };
  lenticular(canvas, ["A", "B"], 0);
  assert.equal(width, 0);
  lenticular(canvas, ["A", "B"], 100);
  assert.equal(width, 720);
});
