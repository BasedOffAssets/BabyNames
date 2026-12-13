// Keeps the owner and Bitmoji token on disk so they survive restarts.
// Point DATA_DIR at a persistent volume (Railway: mount one at /data).
const fs = require('fs');
const path = require('path');

const dir = process.env.DATA_DIR || '/data';
const file = path.join(dir, 'state.json');
const scanFile = path.join(dir, 'scan.json');

function read(f) {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; }
}
const load = () => read(file);

function write(f, data) {
  try {
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify(data), { mode: 0o600 });
    return true;
  } catch (e) {
    console.error(`Could not save settings (${e.code || e.message}); they will be lost on restart.`);
    return false;
  }
}

const save = state => write(file, state);

// Scan results, plus the item to put back if a scan was interrupted.
const results = item => read(scanFile).results?.[item] ?? {};
function record(item, id, status) {
  const data = read(scanFile);
  ((data.results ??= {})[item] ??= {})[id] = status;
  return write(scanFile, data);
}
const getPending = () => read(scanFile).pending ?? null;
const setPending = pending => write(scanFile, { ...read(scanFile), pending });

module.exports = { load, save, results, record, getPending, setPending };
