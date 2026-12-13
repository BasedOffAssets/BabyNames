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

const CSS = fs.readFileSync(path.join(__dirname, 'site.css'), 'utf8');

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
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Bitmoji ID changer</title><meta name="description" content="A private panel for changing the item IDs on your own Bitmoji.">
<style>${CSS}</style></head><body>
<header class="top"><div class="top-in"><div><h1>Bitmoji ID changer</h1><p class="sub">Your private wardrobe panel</p></div>${action}</div></header>
<main${narrow ? ' class="narrow"' : ''}>
${body}</main><script>${SCRIPT}</script></body></html>`;

const loginForm = message => page(`${note(message)}<div class="panel"><form method="post" action="/login"><label for="p">Password</label>
<input id="p" name="password" type="password" autocomplete="current-password" required autofocus><button class="primary">Sign in</button></form></div>`, { narrow: true });

function startWeb({ password, port, items, state, persist, store }) {
  const sessions = new Map(); // session id -> expiry
  let fails = [];
  let busy = false;

  const sessionId = req => /(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie ?? '')?.[1];
  const signedIn = req => (sessions.get(sessionId(req)) ?? 0) > Date.now();

  const dashboard = (message, avatar) => {
    const current = avatar?.option_ids;
    const look = avatar ? `<section class="look"><h2 id="look-title">Your Bitmoji now</h2><p class="sub" id="look-hint" role="status"></p><img id="avatar" src="${esc(previewUrl(avatar))}" alt="Your current Bitmoji"></section>` : '';
    const fields = items.map(n => `<div><label for="${n}">${n[0].toUpperCase()}${n.slice(1)}${current?.[n] !== undefined ? ` <span>now ${esc(current[n])}</span>` : ''}</label>
<input id="${n}" name="${n}" type="number" min="-1" step="1" placeholder="Keep"></div>`).join('');
    const history = store.history().reverse().map(e => {
      const [kind, label] = e.rejectedAt ? ['bad', 'Rejected'] : e.lastOkAt ? ['good', 'Working'] : ['', 'Not tried yet'];
      const detail = [`Added ${date(e.addedAt)}`, e.lastOkAt && `last worked ${date(e.lastOkAt)}`, e.rejectedAt && `rejected ${date(e.rejectedAt)} (HTTP ${esc(e.status ?? '?')})`].filter(Boolean);
      return `<li><div><code>•••• ${esc(String(e.token ?? e.fp).slice(-4))}</code><p class="sub">${detail.map(d => `<span>${d}</span>`).join('')}</p></div><span class="chip ${kind}">${label}</span></li>`;
    }).join('');
    const tokenForm = `<form method="post" action="/token"><label for="t">bitmoji_bsauth_token cookie value</label>
<input id="t" name="token" type="password" autocomplete="off" required><button class="${state.token ? 'quiet' : 'primary'}">Save token</button></form>`;
    const data = avatar ? { known: CATALOG[`${avatar.gender}-${avatar.style}`] ?? {}, confirmed: store.seen(), current } : null;
    const picker = data && state.token ? `<section id="picker"><h2>Browse items</h2><p class="sub intro">Tap a picture to try it on, then press Save to Bitmoji.</p>
<label for="category">Category</label><select id="category"></select>
<div id="range" hidden><label for="start">Start at ID</label><input id="start" type="number" min="0" step="1"></div>
<div id="colours" hidden><label>Colours</label><div id="wells" class="wells"></div></div>
<p class="sub" id="picker-info" role="status"></p><div id="tiles" class="tiles"></div>
<div class="pager"><button type="button" id="prev">Previous</button><button type="button" id="next">Next</button></div></section>
<script type="application/json" id="catalog">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : '';
    const work = `<div class="panel">
${state.token ? `<section><h2>Change items</h2><p class="sub intro">Fill in only what you want to change. Blank boxes stay as they are.</p>
<form id="items" method="post" action="/save"><div class="grid">${fields}</div>
<label for="other">Other settings</label><input id="other" name="other" placeholder="hat_tone1=123 hair_tone=456"><button class="primary">Save to Bitmoji</button></form></section>
${picker}
<details><summary>Replace token</summary>${tokenForm}</details>`
      : `<section><h2>Add your token</h2><p class="sub intro">You need this before you can change anything.</p>${tokenForm}</section>`}
<section><h2>Token history</h2><ul class="history">${history || '<li class="sub">No tokens yet.</li>'}</ul></section></div>`;
    return page(`${note(message)}${look ? `<div class="bench">${look}${work}</div>` : work}`,
    { action: '<form method="post" action="/logout"><button>Sign out</button></form>' });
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
