"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const samples = [],
  errors = [];
function watch(req, res) {
  const start = performance.now();
  res.once("finish", () => {
    const time = Math.round(performance.now() - start),
      status = res.statusCode;
    samples.push({ time, status });
    if (samples.length > 500) samples.shift();
    if (status >= 500) {
      const section = /^\/(studio|security|signin|join|connection)(?:[/?]|$)/.exec(req.url)?.[1] || "site";
      errors.unshift({ at: Date.now(), section, status });
      errors.length = Math.min(15, errors.length);
    }
  });
}
function get() {
  const sorted = samples.map((x) => x.time).sort((a, b) => a - b);
  let disk = null;
  try {
    const s = fs.statfsSync(process.env.DATA_DIR || "/data");
    disk = { total: s.blocks * s.bsize, free: s.bavail * s.bsize };
  } catch {}
  return {
    uptime: Math.floor(process.uptime()),
    memory: Math.round(process.memoryUsage().rss / 1048576),
    disk,
    commit: (process.env.RAILWAY_GIT_COMMIT_SHA || "").slice(0, 8),
    service: process.env.RAILWAY_SERVICE_NAME || "Locker",
    total: samples.length,
    p95: sorted[Math.ceil(sorted.length * 0.95) - 1] || 0,
    failures: samples.filter((x) => x.status >= 500).length,
    times: samples.slice(-36).map((x) => x.time),
    errors,
  };
}
function panel(fields, config) {
  return `<section class="centre monitor19"><small>MAIN / LIVE · 15 SEC</small><h3>Service overview</h3>
 <p id="deploy19" role="status">Loading measurements…</p>
 <div class="metrics19">${["Response p95", "Memory", "Volume free", "5xx responses"].map((x, i) => "<div><small>" + x + '</small><b id="metric19-' + i + '">—</b></div>').join("")}</div>
 <div id="plot19" aria-label="Response time in milliseconds"></div>
 <small id="legend19"></small><details><summary>Recent server errors</summary><div id="errors19"></div></details>
 <details><summary>Schedule maintenance & member features</summary>
 <form method="post" action="/security/controls">
 <input type="hidden" name="account" value="schedule">
 <p>UTC. Leave both dates empty to clear the schedule. Manual maintenance takes priority. Main retains access.</p>
 ${["start", "end"].map((k) => "<label>" + k.toUpperCase() + '<input type="datetime-local" name="' + k + '" value="' + (config[k] ? new Date(config[k]).toISOString().slice(0, 16) : "") + '"></label>').join("")}
 ${["chat", "editing"].map((k) => '<label><input type="checkbox" name="' + k + '" value="yes" ' + (config[k] ? "checked" : "") + "> Pause member " + (k === "chat" ? "messaging" : "avatar saves") + "</label>").join("")}
 <label><input type="checkbox" name="preview" value="yes" ${config.preview?"checked":""}> Cloud drafts · Main preview only</label>
 ${fields("schedule")}<button class="primary">Update availability</button></form></details>
 <p>Daily collection mirror · ${process.env.LOCKER_MIRROR_DIR?"Configured · seven rotating copies":"Local volume only · no independent mirror configured"}</p>
 <a href="/security#section05">Encrypted backups & restore ↗</a> · <a href="/security#section04">Audit trail ↗</a></section>`;
}
module.exports = { watch, get, panel };
