"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  sec = require("./security");
const file = () => path.join(
  require("./profiles").directory(),
  "studio-collection.json",
);
const purpose = "studio-collection-v1";
function read() {
  try {
    return sec.unseal(JSON.parse(fs.readFileSync(file(), "utf8")), purpose);
  } catch (e) {
    if (e.code === "ENOENT") return {};
    throw e;
  }
}
function get(style) {
  return read()[style] || { revision: 0, stars: [], folders: {}, cards: [] };
}
function tags(a) {
  return (
    Array.isArray(a) &&
    a.every(
      (t) => typeof t === "string" && /^[a-zA-Z_0-9]{1,50}:-?\d{1,10}$/.test(t),
    )
  );
}
function object(x) {
  return x && typeof x === "object" && !Array.isArray(x);
}
function put(style, revision, raw) {
  if (
    !/^\d{1,3}-\d{1,3}$/.test(style) ||
    !raw ||
    Buffer.byteLength(raw) > 500000
  )
    return 400;
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return 400;
  }
  if (!object(data)) return 400;
  const { stars, folders, cards } = data;
  if (
    !tags(stars) ||
    !object(folders) ||
    !Object.entries(folders).every(
      ([k, v]) =>
        k.length > 0 &&
        k.length <= 120 &&
        !Object.hasOwn(Object.prototype, k) &&
        tags(v),
    ) ||
    !Array.isArray(cards) ||
    !cards.every(
      (c) =>
        object(c) &&
        typeof c.name === "string" &&
        c.name.length <= 160 &&
        /^#[a-f0-9]{6}$/i.test(c.color) &&
        object(c.v) &&
        Object.keys(c.v).length > 0 &&
        Object.entries(c.v).every(
          ([k, v]) =>
            /^[a-z][a-z0-9_]{0,55}$/.test(k) &&
            !Object.hasOwn(Object.prototype, k) &&
            Number.isSafeInteger(v),
        ),
    )
  )
    return 400;
  const state = read();
  if (revision !== (state[style]?.revision || 0)) return 409;
  state[style] = {
    revision: revision + 1,
    updated: Date.now(),
    stars,
    folders,
    cards: cards.map(({ name, color, v }) => ({ name, color, v })),
  };
  sec.atomic(file(), sec.seal(state, purpose));
  return 200;
}
module.exports = { get, put };
