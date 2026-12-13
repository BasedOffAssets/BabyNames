// Private website for the owner: same actions as the Discord commands, behind a password.
// Only starts when SITE_PASSWORD is set. The Bitmoji token is never shown or posted anywhere by the site.
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { parseChanges, fetchAvatar, saveAvatar } = require('./bitmoji');

const SESSION_MS = 12 * 60 * 60 * 1000;
const MAX_FAILS = 10;
const FAIL_WINDOW_MS = 15 * 60 * 1000;

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sha = s => crypto.createHash('sha256').update(s).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
const date = ms => new Date(ms).toLocaleString('en-GB', { timeZone: 'Europe/London', dateStyle: 'medium', timeStyle: 'short' });

const CSS = `
:root{color-scheme:light dark;--bg:#f5f3fb;--card:#fff;--text:#1d1930;--muted:#6b6685;--line:#e3dff0;--field:#faf9fd;--accent:#6d4aff;--ok:#0f7a4f;--bad:#c0344d}
@media (prefers-color-scheme:dark){:root{--bg:#121019;--card:#1c1926;--text:#efecf8;--muted:#a09bb8;--line:#302b41;--field:#15121e;--accent:#8b6dff;--ok:#4fd39b;--bad:#ff7d93}}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;padding:2rem 1rem 3rem;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--text);
  background:radial-gradient(60rem 30rem at 50% -10rem,color-mix(in srgb,var(--accent) 28%,transparent),transparent),var(--bg)}
main{max-width:42rem;margin:0 auto}
main.narrow{max-width:22rem;padding-top:12vh}
header{display:flex;align-items:center;gap:.8rem;margin-bottom:1.5rem}
.logo{display:grid;place-items:center;width:2.75rem;height:2.75rem;border-radius:.9rem;background:linear-gradient(135deg,var(--accent),#e05cc0);color:#fff;font-weight:800;font-size:1.1rem}
h1{font-size:1.35rem;margin:0;letter-spacing:-.02em}
h2{font-size:1rem;margin:0 0 .25rem}
.sub{margin:0;color:var(--muted);font-size:.85rem}
header form{margin-left:auto}
.card{background:var(--card);border:1px solid var(--line);border-radius:1.1rem;padding:1.4rem;margin-bottom:1rem;box-shadow:0 10px 30px -20px #0006}
label{display:block;margin-bottom:.3rem;font-size:.8rem;font-weight:600}
label span{float:right;font-weight:500;color:var(--muted)}
select,input{width:100%;padding:.65rem .75rem;font:inherit;color:inherit;background:var(--field);border:1px solid var(--line);border-radius:.65rem}
input:focus-visible,button:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
button{padding:.65rem 1.2rem;font:inherit;font-weight:600;color:#fff;background:var(--accent);border:0;border-radius:.65rem;cursor:pointer}
button:hover{filter:brightness(1.1)}
button.wide{width:100%;margin-top:1.1rem}
button.ghost{color:var(--muted);background:transparent;border:1px solid var(--line);padding:.4rem .8rem;font-size:.85rem}
.look{text-align:center}
.look img{display:block;margin:.5rem auto 0;width:100%;max-width:15rem;height:20rem;object-fit:contain}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(6rem,1fr));gap:.6rem;margin:.8rem 0}
.tile{padding:.3rem;color:var(--text);background:var(--field);border:1px solid var(--line);font-size:.75rem;font-weight:500}
.tile.on{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent)}
.tile img,.swatch{display:block;width:100%;height:6rem;object-fit:contain;border-radius:.4rem}
.wells{display:flex;flex-wrap:wrap;gap:.4rem;margin-bottom:.6rem}
.wells input{width:2.4rem;height:2.4rem;padding:.15rem;cursor:pointer}
.pager{display:flex;justify-content:space-between}
select,#range{margin-bottom:.6rem}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(8.5rem,1fr));gap:.9rem;margin:1.1rem 0}
summary{cursor:pointer;font-weight:700}
details form{margin-top:1rem}
.msg{margin:0 0 1rem;padding:.8rem 1rem;border-radius:.8rem;border:1px solid var(--bad);background:color-mix(in srgb,var(--bad) 12%,var(--card))}
.msg.good{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 12%,var(--card))}
ul{list-style:none;margin:.5rem 0 0;padding:0}
li{display:flex;justify-content:space-between;gap:1rem;padding:.75rem 0;border-top:1px solid var(--line)}
li:first-child{border-top:0}
code{font-weight:700}
.pill{align-self:flex-start;white-space:nowrap;padding:.1rem .6rem;border-radius:99px;font-size:.75rem;font-weight:700;color:var(--muted);background:color-mix(in srgb,currentColor 14%,transparent)}
.pill.good{color:var(--ok)}.pill.bad{color:var(--bad)}
`;

// Bitmoji's own preview renderer draws an avatar from its item IDs. The token is not part of the address.
const PREVIEW = 'https://preview.bitmoji.com';
const previewUrl = ({ gender, style, option_ids }) => {
  const ids = Object.entries(option_ids).filter(([, v]) => Number.isInteger(v));
  return `${PREVIEW}/avatar-builder-v3/preview/body?${new URLSearchParams([['scale', 2], ['gender', gender], ['style', style], ['rotation', 0], ...ids])}`;
};

// The page's script lives in client.js. Its hash is allowed by the Content-Security-Policy.
const SCRIPT = fs.readFileSync(path.join(__dirname, 'client.js'), 'utf8');
const SCRIPT_HASH = `'sha256-${sha(SCRIPT).toString('base64')}'`;
// Known item IDs, keyed by "gender-style".
const CATALOG = require('./catalog.json');

const note = message => message ? `<p class="msg${/^(Bitmoji confirms|Token saved)/.test(message) ? ' good' : ''}" role="status">${esc(message)}</p>` : '';

const page = (body, { narrow = false, action = '' } = {}) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Bitmoji ID changer</title>
<style>${CSS}</style></head><body><main${narrow ? ' class="narrow"' : ''}>
<header><div class="logo" aria-hidden="true">ID</div><div><h1>Bitmoji ID changer</h1><p class="sub">Your private wardrobe panel</p></div>${action}</header>
${body}</main><script>${SCRIPT}</script></body></html>`;

const loginForm = message => page(`${note(message)}<div class="card"><form method="post" action="/login"><label for="p">Password</label>
<input id="p" name="password" type="password" autocomplete="current-password" required autofocus><button class="wide">Sign in</button></form></div>`, { narrow: true });

function startWeb({ password, port, items, state, persist, store }) {
  const sessions = new Map(); // session id -> expiry
  let fails = [];
  let busy = false;

  const sessionId = req => /(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie ?? '')?.[1];
  const signedIn = req => (sessions.get(sessionId(req)) ?? 0) > Date.now();

  const dashboard = (message, avatar) => {
    const current = avatar?.option_ids;
    const look = avatar ? `<section class="card look"><h2 id="look-title">Your Bitmoji now</h2><p class="sub" id="look-hint" role="status"></p><img id="avatar" src="${esc(previewUrl(avatar))}" alt="Your current Bitmoji"></section>` : '';
    const fields = items.map(n => `<div><label for="${n}">${n[0].toUpperCase()}${n.slice(1)}${current?.[n] !== undefined ? ` <span>now ${esc(current[n])}</span>` : ''}</label>
<input id="${n}" name="${n}" type="number" min="-1" step="1" placeholder="Keep"></div>`).join('');
    const history = store.history().reverse().map(e => {
      const [kind, label] = e.rejectedAt ? ['bad', 'Rejected'] : e.lastOkAt ? ['good', 'Working'] : ['', 'Not tried yet'];
      const detail = [`Added ${date(e.addedAt)}`, e.lastOkAt && `last worked ${date(e.lastOkAt)}`, e.rejectedAt && `rejected ${date(e.rejectedAt)} (HTTP ${esc(e.status ?? '?')})`].filter(Boolean);
      return `<li><div><code>•••• ${esc(String(e.token ?? e.fp).slice(-4))}</code><p class="sub">${detail.join(' · ')}</p></div><span class="pill ${kind}">${label}</span></li>`;
    }).join('');
    const tokenForm = `<form method="post" action="/token"><label for="t">bitmoji_bsauth_token cookie value</label>
<input id="t" name="token" type="password" autocomplete="off" required><button class="wide">Save token</button></form>`;
    const data = avatar ? { known: CATALOG[`${avatar.gender}-${avatar.style}`] ?? {}, confirmed: store.seen(), current } : null;
    const picker = data && state.token ? `<section class="card" id="picker"><h2>Browse items</h2><p class="sub">Tap a picture to try it on, then press Save to Bitmoji.</p>
<label for="category">Category</label><select id="category"></select>
<div id="range" hidden><label for="start">Start at ID</label><input id="start" type="number" min="0" step="1"></div>
<div id="colours" hidden><label>Colours</label><div id="wells" class="wells"></div></div>
<p class="sub" id="picker-info" role="status"></p><div id="tiles" class="tiles"></div>
<div class="pager"><button type="button" class="ghost" id="prev">Previous</button><button type="button" class="ghost" id="next">Next</button></div></section>
<script type="application/json" id="catalog">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : '';
    return page(`${note(message)}${look}
${state.token ? `<section class="card"><h2>Change items</h2><p class="sub">Fill in only what you want to change. Blank boxes stay as they are.</p>
<form id="items" method="post" action="/save"><div class="grid">${fields}</div>
<label for="other">Other settings</label><input id="other" name="other" placeholder="hat_tone1=123 hair_tone=456"><button class="wide">Save to Bitmoji</button></form></section>
${picker}
<details class="card"><summary>Replace token</summary>${tokenForm}</details>`
      : `<section class="card"><h2>Add your token</h2><p class="sub">You need this before you can change anything.</p><br>${tokenForm}</section>`}
<section class="card"><h2>Token history</h2><ul>${history || '<li class="sub">No tokens yet.</li>'}</ul></section>`,
    { action: '<form method="post" action="/logout"><button class="ghost">Sign out</button></form>' });
  };

  const currentAvatar = async () => {
    if (!state.token) return undefined;
    try {
      const avatar = await fetchAvatar(state.token);
      store.addSeen(avatar.option_ids); // whatever you are wearing is known to work
      return avatar;
    } catch { return undefined; }
  };

  async function applyChanges(form) {
    if (!state.token) return 'Add your token first.';
    const token = state.token;
    try {
      const changes = {};
      for (const name of items) {
        const v = (form.get(name) ?? '').trim();
        if (v === '') continue;
        if (!/^(-1|\d+)$/.test(v)) throw new Error(`${name} must be a whole number.`);
        changes[name] = Number(v);
      }
      Object.assign(changes, parseChanges(form.get('other') ?? ''));
      if (!Object.keys(changes).length) throw new Error('Pick at least one thing to change.');
      const payload = await fetchAvatar(token);
      Object.assign(payload.option_ids, changes);
      await saveAvatar(payload, token);
      await new Promise(r => setTimeout(r, 1500));
      const after = (await fetchAvatar(token)).option_ids;
      store.logToken(token, 'ok');
      const missed = Object.entries(changes).filter(([k, v]) => after[k] !== v).map(([k, v]) => `${k} (wanted ${v}, now ${after[k]})`);
      return missed.length ? `Bitmoji accepted the save but did NOT apply: ${missed.join(', ')}.` : `Bitmoji confirms: ${Object.keys(changes).join(', ')} changed.`;
    } catch (e) {
      if (!e.auth) return `Error: ${e.message}`;
      store.logToken(token, 'rejected', e.status);
      if (state.token === token) { state.token = null; persist(); }
      return `Bitmoji rejected your token (HTTP ${e.status}). Add a fresh one.`;
    }
  }

  const send = (res, status, html, extra = {}) => {
    res.writeHead(status, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': `default-src 'none'; img-src ${PREVIEW}; script-src ${SCRIPT_HASH}; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
      'Referrer-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
      ...extra,
    });
    res.end(html);
  };
  const cookie = (value, maxAge) => `sid=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;

  const readForm = req => new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 10000) { reject(new Error('Too large')); req.destroy(); }
    });
    req.on('end', () => resolve(new URLSearchParams(body)));
    req.on('error', reject);
  });

  async function handle(req, res) {
    const path = req.url.split('?')[0];
    if (req.method === 'GET' && path === '/') {
      return send(res, 200, signedIn(req) ? dashboard('', await currentAvatar()) : loginForm());
    }
    if (req.method !== 'POST') return send(res, 404, page('<p>Not found.</p>'));

    if (path === '/login') {
      const form = await readForm(req);
      fails = fails.filter(t => Date.now() - t < FAIL_WINDOW_MS);
      if (fails.length >= MAX_FAILS) return send(res, 429, loginForm('Too many tries. Wait 15 minutes.'));
      if (!same(form.get('password') ?? '', password)) {
        fails.push(Date.now());
        return send(res, 401, loginForm('Wrong password.'));
      }
      const id = crypto.randomBytes(32).toString('hex');
      sessions.set(id, Date.now() + SESSION_MS);
      return send(res, 303, '', { Location: '/', 'Set-Cookie': cookie(id, SESSION_MS / 1000) });
    }

    if (!signedIn(req)) return send(res, 401, loginForm('Please sign in.'));
    const form = await readForm(req);

    if (path === '/logout') {
      sessions.delete(sessionId(req));
      return send(res, 303, '', { Location: '/', 'Set-Cookie': cookie('', 0) });
    }
    if (path === '/token') {
      const token = (form.get('token') ?? '').trim();
      // Header values must be printable ASCII.
      if (!/^[\x21-\x7e]+$/.test(token)) return send(res, 400, dashboard('That does not look like a token.'));
      state.token = token;
      store.logToken(token, 'added');
      const stored = persist();
      return send(res, 200, dashboard(`Token saved${stored ? '' : ' (until restart only: no storage volume)'}.`, await currentAvatar()));
    }
    if (path === '/save') {
      if (busy) return send(res, 409, dashboard('A save is already running. Try again in a moment.'));
      busy = true;
      try {
        const message = await applyChanges(form);
        return send(res, 200, dashboard(message, await currentAvatar()));
      } finally { busy = false; }
    }
    return send(res, 404, page('<p>Not found.</p>'));
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch(e => {
      console.error(`Web request failed: ${e.message}`);
      if (!res.headersSent) send(res, 500, page('<p>Something went wrong.</p>'));
    });
  });
  server.listen(port, () => console.log(`Website listening on port ${port}`));
  return server;
}

module.exports = { startWeb };
