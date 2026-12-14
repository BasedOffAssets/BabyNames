"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const sec = require("./security");
const derive = require("node:util").promisify(crypto.scrypt);
const file = path.join(process.env.DATA_DIR || "/data", "dial.json");
const purpose = "locker-dial-v1";
const enabled = () => fs.existsSync(file);
const valid = (value) =>
  typeof value === "string" && /^(?:[0-4][0-9]){3}$/.test(value);
const hash = (value, salt) =>
  derive(value, salt, 32, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
async function prepare(value, repeat) {
  if (!valid(value) || value !== repeat) return null;
  const salt = crypto.randomBytes(16).toString("hex");
  const digest = (await hash(value, salt)).toString("hex");
  return sec.seal({ salt, digest, size: 3 }, purpose);
}
function save(record) {
  sec.atomic(file, record);
}
function remove() {
  fs.rmSync(file, { force: true });
}
function size() {
  if (!enabled()) return 3;
  try {
    return (
      sec.unseal(JSON.parse(fs.readFileSync(file, "utf8")), purpose).size ?? 10
    );
  } catch {
    return 3;
  }
}
async function verify(value) {
  if (
    !enabled() ||
    typeof value !== "string" ||
    !/^(?:[0-4][0-9]){3}(?:(?:[0-4][0-9]){7})?$/.test(value)
  )
    return false;
  try {
    const record = fs.readFileSync(file, "utf8");
    const {
      salt,
      digest,
      size: count = 10,
    } = sec.unseal(JSON.parse(record), purpose);
    if (value.length !== count * 2) return false;
    const actual = await hash(value, salt);
    return (
      crypto.timingSafeEqual(actual, Buffer.from(digest, "hex")) &&
      record === fs.readFileSync(file, "utf8")
    );
  } catch {
    return false;
  }
}
module.exports = { enabled, size, prepare, save, remove, verify };
