"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const bundle = require("esbuild").buildSync({
  entryPoints: [path.join(__dirname, "../studio/avatar-link.ts")],
  bundle: true,
  write: false,
  platform: "node",
}).outputFiles[0].text;
const mod = { exports: {} };
new Function("module", bundle)(mod);
const { readAvatarLink, checkAvatarLink, linkItems } = mod.exports;
const builder = "https://sdk.bitmoji.com/web-builder/?";
const preview = "https://preview.bitmoji.com/avatar-builder-v3/preview/body?";
const tags = (items) => items.map(({ k, id }) => k + ":" + id);

test("Builder keeps hair, worn accessories and outfit while dropping face, tones and tracking fields", () => {
  const link =
    builder +
    "beard=1639&beard_tone=16672691&body=11&brow=1009173&ear=1424&eye=2828&eye_size=2&eyelash=1009172&face_proportion=1&glasses=1371&hair=1323&hair_tone=12994200&hair_treatment_tone=16761671&hat=8690&hat_tone1=16730759&hat_tone10=1&outfit=1018545&pupil_tone=5639732&skin_tone=12881912&gender=1&style=5&client=private&session=123&access_token=keep-private";
  assert.deepEqual(tags(readAvatarLink(link)), [
    "glasses:1371",
    "hair:1323",
    "hat:8690",
    "outfit:1018545",
  ]);
});
test("Active separates and full outfits never import stale hidden layers", () => {
  const link =
    preview +
    "scale=1&outfit=99&hat=20&top=61&outerwear=531&bottom=114&footwear=468&sock=295&bag=2147483647&top_tone2=123";
  assert.deepEqual(tags(readAvatarLink(link + "&clothing_type=1")), [
    "hat:20",
    "top:61",
    "outerwear:531",
    "bottom:114",
    "footwear:468",
    "sock:295",
    "bag:2147483647",
  ]);
  assert.deepEqual(tags(readAvatarLink(link + "&clothing_type=3")), [
    "outfit:99",
    "hat:20",
    "bag:2147483647",
  ]);
});
test("A mixed link with no clothing mode keeps every explicit item", () => {
  assert.deepEqual(
    tags(readAvatarLink(builder + "outfit=634&top=12&hair=804&sock=44")),
    ["outfit:634", "top:12", "hair:804", "sock:44"],
  );
});
test("Duplicate matching uses both category and ID and survives a second paste", () => {
  const link =
    preview +
    "top=123&top=123&shirt=123&bottom=123&hair=123&jacket=0&hat=-1&bag=77";
  const existing = new Set(["top:123", "bag:77"]);
  const known = (k, id) => existing.has(k + ":" + id);
  const result = checkAvatarLink(link, known);
  assert.deepEqual(tags(result.added), ["bottom:123", "hair:123"]);
  assert.deepEqual(tags(result.existing), ["top:123", "bag:77"]);
  for (const t of tags(result.added)) existing.add(t);
  const again = checkAvatarLink(link + "&bottom_tone1=15799", known);
  assert.deepEqual(again.added, []);
  assert.equal(again.existing.length, 4);
});
test("Encoded options, HTML separators and fragments only yield explicit wearable fields", () => {
  const list = encodeURIComponent(
    JSON.stringify({
      hair: "543",
      glasses: 44,
      necklace: 12,
      belt: 13,
      earring: 35,
      watch: 56,
      ring: 70,
      bracelet: 91,
      accessory: 24,
      eye: 5,
      profile: { hat: 67 },
      user_id: 126,
    }),
  );
  const link =
    builder +
    "option_ids=" +
    list +
    "&amp;option_ids%5Btop%5D=91#?shoes=52&socks=2";
  assert.deepEqual(tags(readAvatarLink(link)), [
    "hair:543",
    "glasses:44",
    "necklace:12",
    "belt:13",
    "earring:35",
    "watch:56",
    "ring:70",
    "bracelet:91",
    "accessory:24",
    "top:91",
    "footwear:52",
    "sock:2",
  ]);
});
test("No guessing IDs from plain images, selfie IDs, user IDs, tones or body fields", () => {
  for (const link of [
    "https://cf-st.sc-cdn.net/3d/render/35648012-12345_1-s5-v1.webp?scale=1",
    "https://render.bitstrips.com/v2/cpanel/123456-789.png?ua=1",
    builder +
      "jaw=3&body=7&beard=2&ear=4&nose=5&hair_tone=10&skin_tone=17&eye=25&eye_spacing=1&gender=1&id=1323&style=5&user_id=27&hat=-1",
  ])
    assert.throws(() => readAvatarLink(link), /No item IDs/);
});
test("Malformed links and conflicting item IDs fail without partial writes", () => {
  for (const text of [
    "not a url",
    "javascript:alert(123)",
    "https://bitmoji.com.invalid/?shirt=1",
    "https://name@bitmoji.com/?top=1",
    preview + "hat=1&hat=2",
    builder + "hair=2&shirt=7&top=6",
    builder + "top=4.9",
    preview + "top=2e4",
    builder + "hat=5&bag=2147483648",
    preview + "option_ids=%7B",
    preview + "top=12&hair=-3",
    builder + "a".repeat(33000),
  ])
    assert.throws(() => checkAvatarLink(text, () => false));
});
test("Restore safe category pairs only, even if an ordinary folder shares the same name", () => {
  assert.deepEqual(
    tags(
      linkItems([
        "top:91",
        "body:54",
        "hair_tone:8",
        "hat:0",
        "bag:2147483648",
        "top:91",
        "bogus:5",
        "hair:8",
        "top:-1",
      ]),
    ),
    ["top:91", "hair:8"],
  );
});
