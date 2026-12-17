"use strict";
const fs = require("node:fs");
const path = require("node:path");
const security = require("./security");

const REMEMBER_MS = 30 * 86400000;
function valid(session, now = Date.now()) {
  return now < session.expiry &&
    (session.remember === true || now - session.active < 30 * 60000);
}

// Keys are hashes of random cookie values. Bind the encrypted file to this
// Locker password so changing it also invalidates previously trusted devices.
class Sessions extends Map {
  constructor(password) {
    super();
    this.file = path.join(process.env.DATA_DIR || "/data", "devices.json");
    this.purpose = "locker-devices-v1:" + security.digest(password).toString("hex");
    let data;
    try {
      data = fs.readFileSync(this.file, "utf8");
    } catch (error) {
      if (error.code === "ENOENT") return;
      throw error;
    }
    try {
      const rows = security.unseal(JSON.parse(data), this.purpose);
      for (const [id, record] of rows) {
        if (record.remember === true && valid(record))
          super.set(id, { ...record, attempts: [] });
      }
    } catch {
      // A changed password or unreadable ciphertext must never grant access.
      super.clear();
      fs.rmSync(this.file, { force: true });
    }
  }

  save(rows) {
    const devices = [];
    for (const [id, value] of rows) {
      if (!value.remember || !valid(value)) continue;
      // Exclude temporary MFA enrollment data and any future session fields.
      const { device, label, ref, created, active, expiry, csrf, account, resumeKey, resumeUntil } = value;
      devices.push([id, { device, label, ref, created, active, expiry, csrf, account, resumeKey, resumeUntil, remember: true }]);
    }
    if (devices.length) security.atomic(this.file, security.seal(devices, this.purpose));
    else fs.rmSync(this.file, { force: true });
  }

  set(id, record) {
    if (record.remember || this.get(id)?.remember)
      this.save(new Map(this).set(id, record));
    return super.set(id, record);
  }

  // Commit the replacement and invalidate the old cookie in one disk write.
  rotate(oldId,newId,record) {
    if(!this.has(oldId))throw Error("Session no longer active");
    const rows=new Map(this);
    rows.delete(oldId);
    this.save(rows.set(newId,record));
    super.delete(oldId);
    super.set(newId,record);
  }

  delete(id) {
    if (this.get(id)?.remember) {
      const remaining = new Map(this);
      remaining.delete(id);
      this.save(remaining);
    }
    return super.delete(id);
  }

  clear() {
    this.save([]);
    super.clear();
  }
}
module.exports = { Sessions, REMEMBER_MS, valid };
