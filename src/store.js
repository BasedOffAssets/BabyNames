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
// The full token is kept (file mode 0600, on your own volume), so you can see exactly which one changed.
const MAX_TOKENS = 30;

function history() {
  try { return JSON.parse(fs.readFileSync(historyFile, 'utf8')); } catch { return []; }
}

// event: 'added' | 'ok' | 'rejected'; status is the HTTP code for 'rejected'.
// Returns true the first time a token is seen working.
function logToken(token, event, status, now = Date.now()) {
  if (!token) return false;
  const list = history();
  let entry = list.find(e => e.token === token && !e.rejectedAt);
  if (!entry) {
    entry = { token, addedAt: now };
    list.push(entry);
  }
  const firstOk = event === 'ok' && !entry.lastOkAt;
  if (event === 'ok') entry.lastOkAt = now;
  if (event === 'rejected') { entry.rejectedAt = now; entry.status = status; }
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(historyFile, JSON.stringify(list.slice(-MAX_TOKENS)), { mode: 0o600 });
  } catch (e) {
    console.error(`Could not save token history (${e.code || e.message}).`);
  }
  return firstOk;
}

// Item IDs seen on your own avatar, per category, so they can be offered again.
const seenFile = path.join(dir, 'seen-ids.json');

function seen() {
  try { return JSON.parse(fs.readFileSync(seenFile, 'utf8')); } catch { return {}; }
}

function addSeen(optionIds) {
  const all = seen();
  let changed = false;
  for (const [key, id] of Object.entries(optionIds)) {
    if (!Number.isInteger(id) || all[key]?.includes(id)) continue;
    all[key] = [...(all[key] ?? []), id].slice(-200);
    changed = true;
  }
  if (!changed) return;
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(seenFile, JSON.stringify(all), { mode: 0o600 });
  } catch (e) {
    console.error(`Could not save seen IDs (${e.code || e.message}).`);
  }
}

// Saved looks: a name plus the item IDs that make up the outfit.
const looksFile = path.join(dir, 'looks.json');
const MAX_LOOKS = 24;

function looks() {
  try { return JSON.parse(fs.readFileSync(looksFile, 'utf8')); } catch { return []; }
}

function saveLooks(list) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(looksFile, JSON.stringify(list), { mode: 0o600 });
    return true;
  } catch (e) {
    console.error(`Could not save looks (${e.code || e.message}).`);
    return false;
  }
}

module.exports = { load, save, history, logToken, seen, addSeen, looks, saveLooks, MAX_LOOKS };
