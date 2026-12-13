// Keeps the owner and Bitmoji token on disk so they survive restarts.
// Point DATA_DIR at a persistent volume (Railway: mount one at /data).
const fs = require('fs');
const path = require('path');

const dir = process.env.DATA_DIR || '/data';
const file = path.join(dir, 'state.json');
const historyFile = path.join(dir, 'token-history.json');

function load() {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; }
}

function save(state) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(state), { mode: 0o600 });
    return true;
  } catch (e) {
    console.error(`Could not save settings (${e.code || e.message}); they will be lost on restart.`);
    return false;
  }
}

// Token history: when each token was added, last worked and was rejected.
// Only the last 4 characters are kept, enough to tell tokens apart, never the token itself.
const MAX_TOKENS = 30;
const fingerprint = token => `...${String(token).slice(-4)}`;

function history() {
  try { return JSON.parse(fs.readFileSync(historyFile, 'utf8')); } catch { return []; }
}

// event: 'added' | 'ok' | 'rejected'; status is the HTTP code for 'rejected'.
function logToken(token, event, status, now = Date.now()) {
  if (!token) return;
  const list = history();
  const fp = fingerprint(token);
  let entry = list.find(e => e.fp === fp && !e.rejectedAt);
  if (!entry) {
    entry = { fp, addedAt: now };
    list.push(entry);
  }
  if (event === 'ok') entry.lastOkAt = now;
  if (event === 'rejected') { entry.rejectedAt = now; entry.status = status; }
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(historyFile, JSON.stringify(list.slice(-MAX_TOKENS)), { mode: 0o600 });
  } catch (e) {
    console.error(`Could not save token history (${e.code || e.message}).`);
  }
}

module.exports = { load, save, history, logToken };
