"use strict";
const {jewelleryFields}=require("./jewellery");
const fixedDetail=/^(?:earring(?:[LR]_lobe1)?|nosering_(?:nostril[LR]|septum)|tonguering_mid|mouthring_bottomRing[12][LR]|browring[LR]_[ABC](?:Top|Bottom))(?:_tone[1-4])?$/;
const fs = require("node:fs"),
  path = require("node:path");
const catalog = require("./catalog.json");
const archive = require("./archive");
const keys = new Set([
  ...Object.values(catalog).flatMap(Object.keys),
  "top", "bottom", "sock", "footwear", "outerwear",
  "clothing_type",
  "is_tucked",
  "bag",
  "necklace",
  "watch",
  "bracelet",
  "ring",
  "belt",
  "accessory",
]);
const permitted = (k) =>
  jewelleryFields.includes(k)||(!fixedDetail.test(k)&&keys.has(k)) ||
  /^(top|bottom|outerwear|footwear|sock|hat|glasses|bag|necklace|watch|bracelet|ring|belt)_tone(?:10|[1-9])?$/.test(
    k,
  );
const valid = (n) => Number.isSafeInteger(n) && n >= -1 && n <= 2147483647;
const filter = (v) =>
  Object.fromEntries(
    Object.entries(v || {}).filter(([k, n]) => permitted(k) && valid(n)),
  );
function changes(form) {
  const data = JSON.parse(form.get("changes"));
  if (
    !data ||
    Array.isArray(data) ||
    typeof data !== "object" ||
    Object.keys(data).length > 220
  )
    throw Error("Malformed appearance");
  const clean = filter(data);
  if (Object.keys(clean).length !== Object.keys(data).length)
    throw Error("Unsupported appearance");
  return clean;
}
const assets = {};
const {prepare}=require("./static-assets");
for (const [file, name, type] of [
  ["dist/app.js", "app.js", "text/javascript"],
  ["dist/four.css","four.css","text/css"],
  ["dist/app.css", "app.css", "text/css"],
  ["suite.webp","suite.webp","image/webp"],
  ["terrace.webp","terrace.webp","image/webp"],
  ["circuit.svg","circuit.svg","image/svg+xml"],
  ["mark.svg", "mark.svg", "image/svg+xml"],
]) {
  try {
    assets["/studio/" + name] = prepare(fs.readFileSync(path.join(__dirname, "../studio", file)),type);
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
}
const available = ["app.js","app.css","mark.svg","circuit.svg","suite.webp","terrace.webp"].every(name => assets["/studio/"+name]);
function studioState(avatar, store, revision) {
  const style = avatar.gender + "-" + avatar.style;
  const current = filter(avatar.option_ids);
  if (!Object.keys(current).length) throw Error("Avatar unavailable");
  const notices = [];
  const load = (name, fn, alt) => {
    try {
      return fn();
    } catch {
      notices.push(name + " unavailable");
      return alt;
    }
  };
  const looks = load(
    "Saved fits",
    () =>
      store
        .looks()
        .filter((l) => l.key === style)
        .filter(l=>!l.bin)
        .map(l=>require("./organiser").project(l,filter)),
    [],
  );
  const history = load(
    "Backups",
    () =>
      archive
        .report()
        .entries.filter((e) => e.style === style)
        .map((e) => ({
          time: e.time,
          name: "Backup · " + new Date(e.time).toISOString().slice(0, 10),
          v: filter(e.values),
          color: "#96d4ff",
        })),
    [],
  );
  const extra = {};
  const worn = load("Worn history", () => store.seen(), {});
  for (const [k, ids] of Object.entries(worn || {})) {
    if (permitted(k) && Array.isArray(ids))
      extra[k] = [...new Set(ids.filter((n) => valid(n) && n >= 0))];
  }
  return {
    style,
    collection: load("Collection sync", () => require("./collection").get(style), null),
    gender: avatar.gender,
    version: avatar.style,
    current,
    fixed: Object.fromEntries(Object.entries(avatar.option_ids).filter(([k,n])=>fixedDetail.test(k)&&!permitted(k)&&valid(n))),
    base: revision(avatar),
    looks,
    bin:load("Recycle bin",()=>store.looks().filter(l=>l.key===style&&l.bin).map(l=>require("./organiser").project(l,filter)),[]),
    history,
    extra,
    notices,
    catalog: catalog[style] || {},
  };
}
function html(data) {
  const payload = JSON.stringify(data).replace(/</g, "\\u003c");
  const page = (
    '<!doctype html><html lang="en"><head><link rel="manifest" href="/locker.webmanifest"><link rel="apple-touch-icon" href="/locker-192.png"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content"><meta name="theme-color" content="#101011"><title>Locker 3.0 · Avatar studio</title><link rel="icon" href="/studio/mark.svg"><link rel="stylesheet" href="/studio/app.css"></head><body><div id="studio-root"><p>Opening Locker… <a href="/studio">Reload</a></p></div><script type="application/json" id="account-view">' +
    payload +
    '</script><script src="/studio/app.js" defer></script></body></html>'
  );
  return data.four?page.replace('<html lang="en">','<html lang="en" class="four">')
    .replace("Locker 3.0","Locker 4.0").replace("/studio/mark.svg","/fold.svg")
    .replace("#101011","#c5ccff").replace("/studio/app.css","/studio/four.css"):page;
}
const csp =
  "default-src 'none'; manifest-src 'self'; worker-src 'self'; img-src 'self' https://preview.bitmoji.com https://cf-st.sc-cdn.net/3d/render/ data: blob:; connect-src 'self'; media-src 'self' blob:; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
module.exports = { assets, available, html, csp, studioState, changes, filter };

