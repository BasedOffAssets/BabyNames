"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const catalog = require("./catalog.json");
const scanner = require("./scanner"),
  clothing = require("./clothing"),
  archive = require("./archive");
const keys = new Set([
  ...Object.values(catalog).flatMap(Object.keys),
  ...clothing.keys,
  "clothing_type",
  "is_tucked",
  "earring",
  "bag",
  "necklace",
  "watch",
  "bracelet",
  "ring",
  "belt",
  "accessory",
]);
const permitted = (k) =>
  keys.has(k) ||
  /^(top|bottom|outerwear|footwear|sock|hat|glasses|bag|earring|necklace|watch|bracelet|ring|belt)_tone(?:10|[1-9])?$/.test(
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
    Object.keys(data).length > 125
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
  ["dist/app.css", "app.css", "text/css"],
  ["coast.webp", "coast.webp", "image/webp"],
  ["mark.svg", "mark.svg", "image/svg+xml"],
]) {
  try {
    assets["/studio/" + name] = prepare(fs.readFileSync(path.join(__dirname, "../studio", file)),type);
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
}
const available = ["app.js","app.css","mark.svg"].every(name=>assets["/studio/"+name]);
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
        .map((l) => ({
          id: l.id,
          name: l.name,
          v: filter(l.option_ids),
          color: "#ffea22",
        })),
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
  const discovered = load("Discoveries", () => scanner.wardrobe(), {});
  const proofs =
    avatar.style === 5
      ? load("Clothing", () => clothing.display(clothing.read()), {})
      : {};
  const badges = {};
  for (const [tag, r] of Object.entries(proofs)) {
    if (!r.preview && !r.saved && !r.worn) continue;
    badges[tag] = [
      r.preview && "Preview verified",
      r.worn && "Previously worn",
      r.saved && "Save confirmed",
    ].filter(Boolean);
    if (!r.starter && (r.preview || r.saved))
      (discovered[r.key] ||= []).push(r.id);
  }
  const extra = {},
    discoveries = {};
  const worn = load("Worn history", () => store.seen(), {});
  for (const source of [worn, discovered]) {
    for (const [k, ids] of Object.entries(source)) {
      if (!permitted(k) || !Array.isArray(ids)) continue;
      if (source === discovered)
        discoveries[k] = [...new Set(ids.filter((n) => valid(n) && n >= 0))];
      extra[k] = [
        ...new Set([
          ...(extra[k] || []),
          ...ids.filter((n) => valid(n) && n >= 0),
        ]),
      ];
    }
  }
  return {
    style,
    collection: load("Collection sync", () => require("./collection").get(style), null),
    gender: avatar.gender,
    version: avatar.style,
    current,
    base: revision(avatar),
    looks,
    history,
    extra,
    discoveries,
    badges,
    notices,
    catalog: catalog[style] || {},
  };
}
function html(data) {
  const payload = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    '<!doctype html><html lang="en"><head><link rel="manifest" href="/locker.webmanifest"><link rel="apple-touch-icon" href="/locker-192.png"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#101011"><title>Locker 2.0 · Private studio</title><link rel="icon" href="/studio/mark.svg"><link rel="stylesheet" href="/studio/app.css"></head><body><div id="studio-root"><p>Opening Locker… <a href="/studio">Reload</a></p></div><script type="application/json" id="account-view">' +
    payload +
    '</script><script src="/studio/app.js" defer></script></body></html>'
  );
}
const csp =
  "default-src 'none'; manifest-src 'self'; worker-src 'self'; img-src 'self' https://preview.bitmoji.com data: blob:; connect-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
module.exports = { assets, available, html, csp, studioState, changes, filter };
