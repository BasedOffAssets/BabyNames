// Keeps the owner and Bitmoji token on disk so they survive restarts.
// Point DATA_DIR at a persistent volume (Railway: mount one at /data).
const fs = require('fs');
const path = require('path');

const file = path.join(process.env.DATA_DIR || '/data', 'state.json');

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

module.exports = { load, save };
