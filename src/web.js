// Private website for the owner: same actions as the Discord commands, behind a password.
// Only starts when SITE_PASSWORD is set. The Bitmoji token is never shown or posted anywhere by the site.
const http = require('http');
const crypto = require('crypto');
const { parseChanges, fetchAvatar, saveAvatar } = require('./bitmoji');

const SESSION_MS = 12 * 60 * 60 * 1000;
const MAX_FAILS = 10;
const FAIL_WINDOW_MS = 15 * 60 * 1000;

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sha = s => crypto.createHash('sha256').update(s).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
const date = ms => new Date(ms).toLocaleString('en-GB', { timeZone: 'Europe/London', dateStyle: 'medium', timeStyle: 'short' });

const page = body => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Bitmoji ID changer</title>
<style>
:root{color-scheme:light dark}
body{font:16px/1.5 system-ui,sans-serif;max-width:34rem;margin:0 auto;padding:1.5rem 1rem}
h1{font-size:1.4rem}h2{font-size:1.1rem;margin-top:2rem}
label{display:block;font-size:.9rem;text-transform:capitalize}
input{box-sizing:border-box;width:100%;padding:.5rem;font:inherit}
button{margin-top:.75rem;padding:.6rem 1.2rem;font:inherit;cursor:pointer}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(9rem,1fr));gap:.75rem}
.msg{border:1px solid;border-radius:.5rem;padding:.75rem}
</style></head><body><h1>Bitmoji ID changer</h1>${body}</body></html>`;

const loginForm = message => page(`${message ? `<p class="msg">${esc(message)}</p>` : ''}
<form method="post" action="/login"><label for="p">Password</label>
<input id="p" name="password" type="password" autocomplete="current-password" required><button>Sign in</button></form>`);

function startWeb({ password, port, items, state, persist, store }) {
  const sessions = new Map(); // session id -> expiry
  let fails = [];
  let busy = false;

  const sessionId = req => /(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie ?? '')?.[1];
  const signedIn = req => (sessions.get(sessionId(req)) ?? 0) > Date.now();

  const dashboard = (message, current) => {
    const fields = items.map(n => `<div><label for="${n}">${n}${current?.[n] !== undefined ? ` (now ${esc(current[n])})` : ''}</label>
<input id="${n}" name="${n}" type="number" min="0" step="1"></div>`).join('');
    const history = store.history().reverse().map(e => `<li>…${esc(String(e.token ?? e.fp).slice(-4))}: added ${date(e.addedAt)}, ${
      e.lastOkAt ? `last worked ${date(e.lastOkAt)}` : 'never confirmed working'}${
      e.rejectedAt ? `, rejected ${date(e.rejectedAt)} (HTTP ${esc(e.status ?? '?')})` : ''}</li>`).join('');
    return page(`${message ? `<p class="msg">${esc(message)}</p>` : ''}
<h2>Change items</h2>${state.token ? `<p>Fill in only what you want to change.</p>
<form method="post" action="/save"><div class="grid">${fields}</div>
<label for="other">Other (e.g. hat_tone1=123 hair_tone=456)</label><input id="other" name="other"><button>Save to Bitmoji</button></form>`
      : '<p>Add your token below first.</p>'}
<h2>${state.token ? 'Replace token' : 'Add token'}</h2>
<form method="post" action="/token"><label for="t">bitmoji_bsauth_token cookie value</label>
<input id="t" name="token" type="password" autocomplete="off" required><button>Save token</button></form>
<h2>Token history</h2><ul>${history || '<li>No tokens yet.</li>'}</ul>
<form method="post" action="/logout"><button>Sign out</button></form>`);
  };

  const currentItems = async () => {
    if (!state.token) return undefined;
    try { return (await fetchAvatar(state.token)).option_ids; } catch { return undefined; }
  };

  async function applyChanges(form) {
    if (!state.token) return 'Add your token first.';
    const token = state.token;
    try {
      const changes = {};
      for (const name of items) {
        const v = (form.get(name) ?? '').trim();
        if (v === '') continue;
        if (!/^\d+$/.test(v)) throw new Error(`${name} must be a whole number.`);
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
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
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
      return send(res, 200, signedIn(req) ? dashboard('', await currentItems()) : loginForm());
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
      return send(res, 200, dashboard(`Token saved${stored ? '' : ' (until restart only: no storage volume)'}.`, await currentItems()));
    }
    if (path === '/save') {
      if (busy) return send(res, 409, dashboard('A save is already running. Try again in a moment.'));
      busy = true;
      try {
        const message = await applyChanges(form);
        return send(res, 200, dashboard(message, await currentItems()));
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
