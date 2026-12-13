// Finds item IDs that change the preview picture. Uses no token, login or avatar ID.
// Usage: node scanner/scan.js <category> <from> <to> [--gender 1|2]
// Example: node scanner/scan.js top 1 1000
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BASE = process.env.SCAN_BASE || 'https://preview.bitmoji.com/avatar-builder-v3/preview';
const AT_ONCE = 8;
const PER_SECOND = 10; // overall cap, so the service is not flooded
const sleep = ms => new Promise(r => setTimeout(r, ms));

const args = process.argv.slice(2);
const at = args.indexOf('--gender');
const gender = at >= 0 ? args.splice(at, 2)[1] : '1';
const [key, fromText, toText] = args;
const from = Number(fromText), to = Number(toText);
if (!/^[a-z_0-9]+$/.test(key ?? '') || !['1', '2'].includes(gender) || !Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < from) {
  console.error('Usage: node scanner/scan.js <category> <from> <to> [--gender 1|2]');
  process.exit(1);
}

// A generic avatar: the first real ID of each basic feature.
const catalog = require('../src/catalog.json')[`${gender}-5`];
const generic = {};
for (const k of ['hair', 'brow', 'eye', 'ear', 'nose', 'mouth', 'jaw']) generic[k] = catalog[k].find(v => v > 0);

let pause = 0, nextSlot = 0, refused = 0;

async function picture(id) {
  const params = new URLSearchParams({ scale: 1, gender, style: 5, rotation: 0, ...generic });
  if (id !== undefined) params.set(key, id);
  for (let attempt = 0; attempt < 4; attempt++) {
    const slot = Math.max(Date.now(), nextSlot, pause);
    nextSlot = slot + 1000 / PER_SECOND;
    await sleep(slot - Date.now());
    try {
      const res = await fetch(`${BASE}/body?${params}`, { signal: AbortSignal.timeout(15000) });
      if (res.status === 429 || res.status === 403 || res.status >= 500) {
        if (++refused > 20) throw Object.assign(new Error(`Stopped: Bitmoji keeps refusing (HTTP ${res.status}).`), { fatal: true });
        pause = Date.now() + 5000 * (attempt + 1);
        continue;
      }
      refused = 0;
      if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) return null;
      return crypto.createHash('sha256').update(Buffer.from(await res.arrayBuffer())).digest('hex');
    } catch (e) {
      if (e.fatal) throw e;
    }
  }
  return undefined; // gave up; not the same as "no picture"
}

async function main() {
  const [plain, again, nonsense] = [await picture(), await picture(), await picture(999999999)];
  if (!plain) throw new Error('Could not load the plain picture, so nothing can be compared.');
  if (plain !== again) throw new Error('The same request gave two different pictures, so comparing them will not work.');

  const seen = new Set([plain, nonsense]);
  const found = [];
  let next = from, unknown = 0, done = 0;
  const total = to - from + 1;
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (next <= to) {
      const id = next++;
      const hash = await picture(id);
      if (hash === undefined) unknown++;
      else if (hash && !seen.has(hash)) { seen.add(hash); found.push(id); }
      if (++done % 50 === 0) console.log(`${done}/${total} checked, ${found.length} found`);
    }
  }));

  const file = path.join(__dirname, 'found.json');
  let all = {};
  try { all = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  const name = `${gender}-5`;
  all[name] ??= {};
  all[name][key] = [...new Set([...(all[name][key] ?? []), ...found])].sort((a, b) => a - b);
  fs.writeFileSync(file, JSON.stringify(all));
  console.log(`IDs: ${found.sort((a, b) => a - b).join(',')}`);
  console.log(`Done: ${found.length} distinct of ${total} checked${unknown ? `, ${unknown} could not be checked` : ''}. Saved to ${file}`);
}

main().catch(e => { console.error(e.message); process.exit(1); });
