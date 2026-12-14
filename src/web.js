// Private website for the owner: same actions as the Discord commands, behind a password.
// Only starts when SITE_PASSWORD is set. The Bitmoji token is never shown or posted anywhere by the site.
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { parseChanges, fetchAvatar, saveAvatar } = require('./bitmoji');

const security = require('./security');
const extras=require('./extras-server');
const SESSION_MS = 8 * 60 * 60 * 1000;
const MAX_FAILS = 10;
const FAIL_WINDOW_MS = 15 * 60 * 1000;

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sha = s => crypto.createHash('sha256').update(s).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
const date = ms => new Date(ms).toLocaleString('en-GB', { timeZone: 'Europe/London', dateStyle: 'medium', timeStyle: 'short' });

const accounts=require('./accounts');
const archive = require('./archive');
const CSS = fs.readFileSync(path.join(__dirname, 'site.css'), 'utf8');

// Bitmoji's own preview renderer draws an avatar from its item IDs. The token is not part of the address.
const PREVIEW = 'https://preview.bitmoji.com';
const previewUrl = ({ gender, style, option_ids }) => {
  const ids = Object.entries(option_ids).filter(([, v]) => Number.isInteger(v));
  return `${PREVIEW}/avatar-builder-v3/preview/body?${new URLSearchParams([['scale', 2], ['gender', gender], ['style', style], ['rotation', 0], ...ids])}`;
};

// Only the fitting room uses the editor. Keep preferences on every page.
const readScript = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const SHARED = [readScript('motion.js'),readScript('locker.js')].join('\n;\n');
const EDITOR = [SHARED, readScript('outfits.js'), readScript('collection.js'), readScript('wardrobe.js'), readScript('mutation.js'), readScript('appearance.js'), readScript('discover.js'), readScript('extras.js'), readScript('studio.js'), readScript('client.js')].join('\n;\n');
const SCRIPT_HASHES = [SHARED, EDITOR].map(script => "'sha256-" + sha(script).toString('base64') + "'").join(' ');
// Known item IDs, keyed by "gender-style".
const CATALOG = require('./catalog.json');

// Index only values read back from an avatar. Never probe candidate IDs.
const catalogIndex = new Map(Object.entries(CATALOG).map(([style, categories]) =>
  [style, new Map(Object.entries(categories).map(([key, ids]) => [key, new Set(ids)]))]));

function scanFinds(avatar) {
  const style = String(avatar.gender) + '-' + String(avatar.style);
  const index = catalogIndex.get(style);
  if (!index) return '<section id="finds"><h2>Finds</h2><p>No matching catalogue for this avatar style.</p></section>';
  const dir = accounts.dir();
  const file = path.join(dir, 'finds-' + style + '.json');
  const groups = new Map();
  const collect = (key, id) => {
    if (!/^[a-z][a-z0-9_]*$/.test(key) || !Number.isSafeInteger(id) || id < 0 ||
        /_tone\d*$/.test(key) || ['gender','style','rotation','scale','face_proportion','eye_size','eye_spacing'].includes(key) ||
        index.get(key)?.has(id)) return;
    if (!groups.has(key)) groups.set(key, new Set());
    groups.get(key).add(id);
  };
  try {
    const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const [key, ids] of Object.entries(rows)) for (const id of ids) collect(key, id);
  } catch (e) {
    if (e.code !== 'ENOENT') return '<section id="finds"><h2>Finds</h2><p role="alert">Could not read saved finds. The file was left untouched.</p></section>';
  }
  const count = () => [...groups.values()].reduce((n, set) => n + set.size, 0);
  const before = count();
  for (const [key, id] of Object.entries(avatar.option_ids)) collect(key, id);
  const added = count() - before;
  let status = added + ' new this scan';
  if (added) {
    try {
      fs.mkdirSync(dir, {recursive:true});
      const rows = Object.fromEntries([...groups].map(([key, ids]) => [key, [...ids]]));
      fs.writeFileSync(file + '.tmp', JSON.stringify(rows), {mode:0o600});
      fs.renameSync(file + '.tmp', file);
    } catch {
      status = 'Could not save new finds to disk';
    }
  }
  const cards = [...groups].sort(([a],[b]) => a.localeCompare(b)).map(([key, ids]) =>
    '<details><summary>' + esc(key.replace(/_/g, ' ')) + ' · ' + ids.size + '</summary><div class="chips" style="margin-top:12px">' +
    [...ids].reverse().map(id => '<button type="button" title="Preview item" data-find="' +
      esc(key) + '" value="' + id + '">#' + id + '</button>').join('') +
    '</div></details>').join('');
  return '<section id="finds"><h2>Finds · ' + count() + '</h2><p class="sub intro" role="status">' + status +
    '</p><p>Worn IDs outside this style’s catalogue. Checked when your avatar loads. Choose an ID to preview it without saving.</p>' +
    (cards || '<p class="sub">No new items yet.</p>') + '</section>';
}

const note = message => message ? `<p class="msg${/^(Bitmoji confirms|Token saved|Look saved|Look deleted)/.test(message) ? ' good' : ''}" role="status">${esc(message)}</p>` : '';

const page = (body, { narrow = false, editor = false, action = '' } = {}) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 40 40%27%3E%3Crect width=%2740%27 height=%2740%27 rx=%278%27/%3E%3Cpath fill=%27white%27 d=%27M13 6h8l-7 21h15l-3 7H4zM25 6h8l-5 16h-8z%27/%3E%3C/svg%3E"><title>Locker · Bitmoji studio</title><meta name="description" content="A private panel for changing the item IDs on your own Bitmoji.">
<link rel="manifest" href="/app.webmanifest"><link rel="apple-touch-icon" href="/locker-192.png"><meta name="theme-color" content="#0b0b0d"><style>${CSS}
@media(max-width:520px){body.inside .top-in:has(.accountPick) .jump{display:none}body.inside .top-in:has(.accountPick){gap:6px;padding-inline:9px}body.inside .top-in .accountPick{margin-left:auto;color:var(--paper)}}\n.panel:has(#finds:target) nav a[href="#finds"]{color:var(--accent);border-color:currentColor}</style></head><body>
<header class="top"><div class="top-in"><h1><svg viewBox="0 0 36 32" width="36" height="32" fill="currentColor" aria-hidden="true"><path d="M10 2h9l-8 21h10l-3 7H0zm13 0h9l-6 17h-9zm3 21h9l-3 7h-9z"/></svg>LOCKER</h1><span class="brand">Studio / 10</span>${action}</div></header>
<main${narrow ? ' class="narrow"' : ''}>
${body}</main><script>${editor ? EDITOR : SHARED}</script></body></html>`;

const scanner = require('./scanner');
const scanLink = '<a href="/scanner" style="margin-left:auto;padding:12px 4px">Scanner</a>';
const scanErrors = [];
function scanPage(store, results, query, message = '', avatar) {
  const state = scanner.load();
  const rows = [...state.rows].reverse();
  const mode = query.get('view') || '';
  const selected = query.get('category') || '';
  const keys = [...new Set([...scanner.categories,...rows.map(r=>r.key)])].filter(scanner.item).sort();
  const options = '<option value="">All categories</option>' + keys.map(k =>
    '<option '+(selected===k?'selected':'')+' value="'+k+'">'+k.replace(/_/g,' ')+'</option>').join('');
  const menu = '<nav><a href="/">Wardrobe</a><a href="/scanner">Scan</a><a href="/results">Results ('+rows.length+')</a></nav>';
  const log = '<details><summary>Debug log</summary>' +
    [...scanErrors,...state.logs].sort().reverse().slice(0,20).map(l=>'<p style="padding:10px 0;overflow-wrap:anywhere">'+esc(l)+'</p>').join('')+'</details>';
  if (!results) return page(menu + note(message) + `
    <h2>Scanner</h2><div id="metrics"></div>
    <p class="sub intro">Search the public Bitmoji catalogue or paste a list below. Only listed IDs are checked. Matches are unverified.</p>
    <form method="post" action="/scanner">
    <div class="grid"><div><label for="from">Start ID</label><input name="from" id="from" type="number" required min="0" value="1"></div>
    <div><label for="to">End ID</label><input name="to" id="to" type="number" min="0" placeholder="No limit"></div></div>
    <label for="scope">Category</label><select style="width:100%;max-width:none" name="category" id="scope">${options}</select>
    <label for="year">Source</label>
    <select id="year" name="year" style="width:100%;max-width:none"><option value="">Live public catalogue</option>
    ${Array.from({length:new Date().getUTCFullYear()-2017},(_,i)=>'<option value="'+(2018+i)+'">Wayback · '+(2018+i)+'</option>').reverse().join('')}</select>
    <details><summary>Import community JSON or CSV instead</summary>
    <p class="sub">Paste JSON or two-column CSV with a category,id header. Pasted data overrides the source. Import only trusted public lists.</p>
    <label for="json">Category map or array of item records · 1 MB encoded request limit</label>
    <textarea id="json" name="json" rows="5" style="width:100%;padding:12px;background:#191919;color:white" placeholder='{"hat":[123],"hair":[456]}'></textarea></details>
    <button class="primary">Start Scan</button></form>
    <p class="sub intro">The live list is checked daily and one archive year weekly, when available. Last live check: ${esc(state.checked || 'pending')}. New matches appear on your next wardrobe load. Your avatar stays unchanged.</p>`+log,{action:scanLink});
  const list = rows.filter(r=>{
    if (selected && r.key!==selected) return false;
    const h = state.history?.[scanner.pair(r.key,r.id)];
    if (mode==='missing') return h?.missing;
    if (mode==='archive') return h?.archive || r.source==='Archive';
    if (mode==='recent') return r.added && Date.now()-Date.parse(r.added)<30*86400000;
    if (mode==='import') return r.source==='Import';
    return true;
  });
  const pages = Math.max(1,Math.ceil(list.length/60));
  const n = Math.min(pages,Math.max(1,parseInt(query.get('p'),10)||1));
  const url = '/results?category='+encodeURIComponent(selected)+'&amp;view='+encodeURIComponent(mode)+'&amp;p=';
  const cards = list.slice((n-1)*60,n*60).map(r => {
    const h = state.history?.[scanner.pair(r.key,r.id)];
    let status = 'Unverified';
    if (h?.missing) status = 'Missing since '+h.missing;
    else if (h?.live) status = 'Listed';
    else if (h?.archive) status = 'Historical';
    const photo = avatar ? '<img loading="lazy" alt="Preview unavailable" src="'+esc(previewUrl({...avatar,option_ids:{...avatar.option_ids,[r.key]:r.id}}))+'">' : '';
    return '<li class="tile">'+photo+'<span class="sub">'+esc(r.key)+'</span><h3>#'+r.id+'</h3>'+
      esc(r.source)+'<p>'+esc(status)+'</p>'+
      (h?'<p class="sub">First seen '+esc(h.first)+'<br>Last seen '+esc(h.last)+'</p>':r.added?'<p>Added '+esc(r.added)+'</p>':'')+
      '<a style="display:block;padding:12px 0;text-decoration:underline" href="/#try='+r.key+':'+r.id+'">Try on ↗</a></li>';
  }).join('');
  return page(menu+'<h2>The Vault</h2><p class="sub intro">Dates reflect observed listings. Missing means absent from a later catalogue check. Rarity and wearability are unverified.</p>'+
    '<div class="chips">'+Object.entries({all:'All',recent:'Last 30 days',archive:'Archived',missing:'Missing',import:'Community'}).map(([value,title])=>'<a class="filter" aria-current="'+((mode||'all')===value)+'" href="/results?view='+value+'&amp;category='+encodeURIComponent(selected)+'">'+title+'</a>').join('')+'</div>'+
    '<form class="name-row" method="get" action="/results"><input type="hidden" name="view" value="'+esc(mode)+'"><select aria-label="Category" name="category">'+options+'</select><button>Filter</button></form>'+
    '<p class="intro">'+list.length+' results</p><ul class="tiles">'+cards+'</ul>'+
    '<div class="pager">'+(n>1?'<a href="'+url+(n-1)+'">Previous</a>':'')+'<span>'+n+' / '+pages+'</span>'+
    (n<pages?'<a href="'+url+(n+1)+'">Next</a>':'')+'</div>'+log,{action:scanLink});
}

const loginForm = message => page(`<style>
body:has(.entry){margin:0;background:#090a0c;color:#f0f2f6}
body:has(.entry) .top{display:none}
main.narrow:has(.entry):before{content:none}
main.narrow:has(.entry){border:0;border-radius:0;box-shadow:none;max-width:1100px;width:100%;margin:auto;padding:clamp(16px,4vw,60px);min-height:100svh;display:grid;align-items:center}
.entry{display:grid;grid-template-columns:1.08fr 1fr;isolation:isolate;border:1px solid #303236;border-radius:24px;overflow:hidden;background:#111216;box-shadow:0 26px 90px #0006}
.entryArt{display:flex;flex-direction:column;justify-content:space-between;position:relative;isolation:isolate;min-height:540px;padding:32px;overflow:hidden;background:radial-gradient(ellipse at 65% 30%,#515965,#252932 40%,#131519 80%)}
.entryArt:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(112deg,transparent 0 2px,#fff1 2px 3px);opacity:.24;z-index:-1}
.entryWord{font:900 24px/1 system-ui;letter-spacing:-.06em;display:flex;gap:10px;align-items:center;color:#fff}
.entryArt small,.accessTag,.entryPass{font:600 11px/1.4 ui-monospace,monospace;letter-spacing:.14em}
.entryArt small{color:#c4cbd6}
.entryPass{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-14deg) skewY(3deg);width:74%;aspect-ratio:1.57;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:6%;border:1px solid #fffd;border-radius:18px;background:repeating-radial-gradient(ellipse at 90% 60%,#fff4 0 1px,transparent 1px 3px),linear-gradient(126deg,#616775,#e9f3ff 30%,#aab4c3 58%,#e2d6f8 70%,#8ec9d3 81%,#e9f5ec);color:#17191e;box-shadow:0 36px 40px #0008,0 3px #697487,inset 0 0 0 3px #fff2}
.entryPass svg{position:absolute;top:24%;left:31%;width:38%;height:52%;filter:drop-shadow(0 1px 0 white)}
.entryPass:after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 39%,#fff8 49%,transparent 57%);background-size:260% 100%;animation:entryLight 10s ease-in-out infinite alternate}
@keyframes entryLight{from{background-position:100% 0}to{background-position:0 0}}
.entryPass b{align-self:end;font-size:10px}
.entry form{margin:auto;padding:clamp(24px,4vw,58px);width:100%;min-width:0;display:flex;flex-direction:column;gap:0}
.entry h1{display:block;margin:12px 0 26px;font:700 clamp(32px,4vw,52px)/1.04 system-ui;letter-spacing:-.065em;text-transform:none;color:#fff}
.entry label{margin:14px 0 8px;color:#cdd1d9;letter-spacing:0;text-transform:none;font:500 14px system-ui}
.entry input{margin:0;padding:14px;min-height:52px;width:100%;font-size:16px;background:#090a0d;border:1px solid #424650;border-radius:10px;color:white}
.entry input:focus{outline:2px solid #b0cefa;outline-offset:2px}
.entry .accessTag{color:#b8c7da}
.entry button.primary{display:flex;align-items:center;justify-content:space-between;background:#edf2fa;color:#111216;padding:0 18px;border-radius:11px;min-height:52px;margin:22px 0 0;font-weight:700}
.entry button.primary:after{content:'→';font-size:21px}
.entry button.primary:hover{background:#c8dbf5}
.entry .msg{margin:0;overflow-wrap:anywhere}
@media(max-width:760px){
main.narrow:has(.entry){display:block;padding:0}
.entry{grid-template-columns:minmax(0,1fr);border:0;border-radius:0;min-height:100svh;grid-template-rows:clamp(140px,29svh,260px) 1fr}
.entryArt{min-height:0;padding:22px}
.entryArt small{display:none}
.entryPass{width:min(60%,290px);left:69%;top:67%;font-size:8px;padding:4%}
.entryWord{font-size:18px}
.entry form{margin:0 auto;max-width:470px;padding:32px 24px 48px}
.entry h1{margin:10px 0 18px}
}
@media(prefers-reduced-motion:reduce){.entryPass:after{animation:none}}
</style>
<section class="entry">
<div class="entryArt" aria-hidden="true">
<div class="entryWord"><svg viewBox="0 0 36 32" width="29" height="26" fill="currentColor"><path d="M10 2h9l-8 21h10l-3 7H0zm13 0h9l-6 17h-9zm3 21h9l-3 7h-9z"/></svg>LOCKER</div>
<div class="entryPass"><span>ACCESS / 01</span><svg viewBox="0 0 36 32" fill="currentColor"><path d="M10 2h9l-8 21h10l-3 7H0zm13 0h9l-6 17h-9zm3 21h9l-3 7h-9z"/></svg><b>LOCKER</b></div>
<small>PRIVATE WARDROBE</small></div>
<form method="post" action="/login"><div class="accessTag">LOCKER / SIGN IN</div><h1>Open your locker</h1>
${note(message)}<label for="p">Locker password</label>
<input id="p" name="password" type="password" autocomplete="current-password" required>
${security.factor()?'<label for="code">Locker authenticator or recovery code</label><input name="code" id="code" required maxlength="32" autocapitalize="none" autocomplete="one-time-code">':''}
<button class="primary">Sign in</button></form></section>`, { narrow: true });

function startWeb({ password, port, items, state, persist, store }) {
  const sessions = new Map();
  const profiles=new Map([['main',state]]);
  for(const [key,value] of Object.entries(process.env)){
    const m=/^LOCKER_ACCOUNT_([A-Z][A-Z0-9_]{0,23})$/.exec(key);
    if(m&&m[1]!=='MAIN'&&value&&/^[!-~]+$/.test(value)&&![...profiles.values()].some(p=>p.token===value))
      profiles.set(m[1],{token:value});
  }
  const active=()=>profiles.get(accounts.id());
  const registryFile=path.join(process.env.DATA_DIR||'/data','profiles.json');
  let registry={};
  try{registry=security.unseal(JSON.parse(fs.readFileSync(registryFile,'utf8')),'owner-profiles-v1');}
  catch(e){if(e.code!=='ENOENT')throw e;}
  const titleOf=id=>registry[id]?.name||(id==='main'?'Main':id.replaceAll('_',' '));
  const label=id=>esc(titleOf(id));
  const ids=()=>[...new Set([...profiles.keys(),...Object.keys(registry)])];
  function manage(message=''){
    const mfa=!!security.factor();
    const cards=ids().filter(k=>!registry[k]?.removed);
    const archived=ids().filter(k=>registry[k]?.removed);
    const fields='<label>Locker password<input name="password" type="password" autocomplete="current-password" required></label>'+
      (mfa?'<label>Locker authenticator or recovery code<input name="code" autocomplete="one-time-code" required maxlength="32"></label>':'<p class="sub"><a href="/security">Enable Locker two-factor sign-in</a> to manage profiles.</p>');
    const form=(mode,id,body,submit)=>'<form method="post" action="/accounts"><input type="hidden" name="action" value="'+mode+'"><input type="hidden" name="profile" value="'+id+'">'+body+(mode==='switch'?'':fields)+'<button '+(mode!=='switch'&&!mfa?'disabled':'')+' class="primary">'+submit+'</button></form>';
    const nick=v=>'<label>Profile name<input name="nickname" required maxlength="32" autocomplete="off" value="'+esc(v)+'"></label>';
    function row(id){
      const selected=id===accounts.id(),ready=!!profiles.get(id)?.token;
      return '<section><h3>'+label(id)+'</h3><p class="sub">'+(selected?'Active · ':'')+(ready?'Connection configured':'Waiting for a server connection')+'</p>'+
        (!ready&&id!=='main'?'<p class="sub">Server setting · <code>LOCKER_ACCOUNT_'+id+'</code></p>':'')+
        (!selected&&(ready||id==='main')?form('switch',id,'','Switch to '+label(id)):'')+
        '<details><summary>Rename</summary>'+form('rename',id,nick(titleOf(id)),'Save name')+'</details>'+
        (id!=='main'?'<details><summary>Remove from switcher</summary>'+form('remove',id,'<p>Preserves saved looks and the server connection. You can restore this profile later.</p>','Remove profile')+'</details>':'')+'</section>';
    }
    return page('<style>.manager{max-width:620px;margin:28px auto;padding:0 16px;overflow-wrap:anywhere}.manager section{border:1px solid var(--line);padding:18px;margin:15px 0;border-radius:16px;background:var(--panel)}.manager h3{margin:0 0 8px;font-size:22px}.manager input,.manager form button{width:100%;min-height:46px;font-size:16px;margin:7px 0 12px}.manager label{display:block;margin-top:12px}.manager summary{font-size:16px;padding:10px 0}.manager code{user-select:all}</style>'+
      '<div class="manager"><a href="/">← Locker</a><h2>My accounts</h2>'+note(message)+
      '<p class="sub">Switching changes this browser session. Reload other tabs before saving. Discord stays on Main.</p>'+
      '<details><summary>＋ Add account</summary>'+form('add','',nick('')+'<p class="sub">Create a private profile. A new Snapchat connection still requires separate server setup. Never enter Snapchat credentials here.</p>','Create profile')+'</details>'+
      cards.map(row).join('')+(archived.length?'<details><summary>Removed profiles</summary>'+archived.map(id=>form('restore',id,'','Restore '+label(id))).join('')+'</details>':'')+'</div>');
  }
  function editProfiles(req,res,form){
    const auth=session(req),mode=form.get('action')||'switch',id=form.get('profile');
    const fail=(msg,status=400)=>send(res,status,manage(msg));
    if(busy)return fail('Wait for the current save to finish.',409);
    if(mode==='switch'){
      if(!profiles.has(id)||registry[id]?.removed||(id!=='main'&&!profiles.get(id).token))return fail('Account unavailable.');
      auth.profile=id;auth.csrf=security.random();delete auth.setup;
      return send(res,303,'',{Location:'/'});
    }
    if(!['add','rename','remove','restore'].includes(mode)||(mode!=='add'&&!ids().includes(id)))return fail('Unknown profile.');
    const name=(form.get('nickname')||'').trim();
    if(['add','rename'].includes(mode)){
      if(!name||name.length>32||/[<>\x00-\x1f]/.test(name))return fail('Use a short profile name.');
      if(ids().some(k=>(mode==='add'||k!==id)&&titleOf(k).toLowerCase()===name.toLowerCase()))return fail('That name is in use.');
    }
    if(mode==='add'&&ids().length>=32)return fail('Restore an existing profile instead. The limit is 32.');
    if(id==='main'&&mode==='remove')return fail('Main cannot be removed.');
    auth.attempts=auth.attempts.filter(t=>Date.now()-t<FAIL_WINDOW_MS);
    if(auth.attempts.length>=5)return fail('Please wait 15 minutes.',429);
    if(!security.factor()||!same(form.get('password')||'',password)||!security.verify((form.get('code')||'').trim())){
      auth.attempts.push(Date.now());return fail('Confirm your Locker password and a fresh Locker code.',403);
    }
    const key=mode==='add'?'P'+crypto.randomBytes(5).toString('hex').toUpperCase():id;
    const next={...registry,[key]:{name:['add','rename'].includes(mode)?name:titleOf(key),removed:mode==='remove'||(mode==='rename'&&!!registry[key]?.removed)}};
    security.atomic(registryFile,security.seal(next,'owner-profiles-v1'));registry=next;
    if(mode==='remove')for(const s of sessions.values())if(s.profile===key){s.profile='main';s.csrf=security.random();delete s.setup;}
    auth.csrf=security.random();auth.attempts=[];archive.audit('Account profile '+mode);
    return send(res,303,'',{Location:'/accounts'});
  }
  let fails = [];
  let lastFailureEvent=0;
  let busy = false;
  const sessionId = req => /(?:^|;\s*)__Host-locker=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
  function session(req) {
    const id=sessionId(req);
    const value=sessions.get(id);
    const now=Date.now();
    if(!value)return null;
    if(now>=value.expiry || now-value.active>=30*60000){sessions.delete(id);return null;}
    if(req.url!=='/collection')value.active=now;
    return value;
  }
  const signedIn=req=>Boolean(session(req));
  function issue(req,res){
    const id=security.random(), now=Date.now();
    sessions.delete(sessionId(req));
    for(const [key,v] of sessions)if(now>=v.expiry||now-v.active>=30*60000)sessions.delete(key);
    while(sessions.size>=4)sessions.delete(sessions.keys().next().value);
    const agent=req.headers['user-agent']||'';
    const device=/iPhone|iPad/.test(agent)?'iOS':/Android/.test(agent)?'Android':/Windows/.test(agent)?'Windows':/Macintosh/.test(agent)?'Mac':/Linux/.test(agent)?'Linux':'Browser';
    sessions.set(id,{profile:"main",device,ref:security.random(),created:now,expiry:now+SESSION_MS,active:now,csrf:security.random(),attempts:[]});
    return send(res,303,'',{Location:'/', 'Set-Cookie':cookie(id,SESSION_MS/1000)});
  }
  function guard(req,form){
    const auth=session(req);
    if(!auth || auth.profile!==accounts.id() || !same(form.get('_csrf')||'',auth.csrf))return false;
    return true;
  }
  const passwordField='<label for="confirm-password">Current site password</label><input id="confirm-password" type="password" name="password" autocomplete="current-password" required>';
  const otpField='<label for="otp">Authenticator or recovery code</label><input id="otp" name="code" autocomplete="one-time-code" autocapitalize="none" maxlength="32" required>';
  function securityPage(message='',req){
    const now=Date.now();
    const devices=[...sessions].filter(([,v])=>now<v.expiry&&now-v.active<1800000).map(([id,v])=>
      '<div class="part"><span>'+v.device+' · Last active '+new Date(v.active).toISOString().slice(0,16).replace('T',' ')+' UTC</span>'+
      (req&&sessionId(req)===id?'This session':'<form method="post" action="/security/revoke"><input type="hidden" name="ref" value="'+v.ref+'"><button>Sign out</button></form>')+'</div>').join('');
    let events='';
    try{events=archive.report().events.filter(e=>/^(Signed|Sign-in|Session|Two-factor|Account connection)/.test(e.action)).slice(0,12).map(e=>'<p class="sub">'+new Date(e.time).toISOString().slice(0,16).replace('T',' ')+' UTC · '+esc(e.action)+'</p>').join('');}catch{events='<p>History unavailable</p>';}

    const active=!!security.factor();
    return page('<a href="/">← Locker</a><h2>Security</h2>'+note(message)+
      '<p class="intro">Two-factor sign-in is '+(active?'on':'off')+'. Sessions expire after 30 minutes idle or 8 hours total.</p>'+
      '<form method="post" action="/security/'+(active?'disable':'start')+'">'+passwordField+(active?otpField:'')+
      '<button class="primary">'+(active?'Disable two-factor sign-in':'Set up authenticator')+'</button></form>'+
      '<h3>Active sessions</h3>'+devices+'<label><input type="checkbox" id="erase-local"> Clear local drafts, favourites and preferences on explicit sign-out here</label>'+
      '<form method="post" action="/security/end"><button class="quiet">Sign out on all devices</button></form><h3>Recent security events</h3>'+events);
  }
  function changeAccess(req,res,path,form){
    const auth=session(req);
    if(path==='/security/revoke'){
      for(const [id,v] of sessions)if(v.ref===form.get('ref')&&id!==sessionId(req)){
        sessions.delete(id);archive.audit('Session revoked');
      }
      return send(res,303,'',{Location:'/security'});
    }
    if(path==='/security/end'){
      archive.audit('Signed out on all devices');
      sessions.clear();
      return send(res,303,'',{Location:'/', 'Set-Cookie':cookie('',0)});
    }
    auth.attempts=auth.attempts.filter(t=>Date.now()-t<FAIL_WINDOW_MS);
    if(auth.attempts.length>=5)return send(res,429,securityPage('Wait 15 minutes before trying again.'));
    auth.attempts.push(Date.now());
    if(path==='/security/confirm'){
      const pending=auth.setup;
      const codes=pending && pending.until>Date.now() && security.enable(pending.secret,form.get('code')||'');
      if(!codes)return send(res,400,securityPage('Code invalid or setup expired. Start again.'));
      for(const id of sessions.keys())if(id!==sessionId(req))sessions.delete(id);
      archive.audit('Two-factor enabled');delete auth.setup;
      auth.attempts=[];
      return send(res,200,page('<h2>Two-factor sign-in enabled</h2><p class="intro">Save these single-use recovery codes in your password manager. They will only appear once. Other sessions have been signed out.</p><pre>'+codes.join('\n')+'</pre><a href="/">Return to Locker</a>'));
    }
    if(!same(form.get('password')||'',password))return send(res,403,securityPage('Could not confirm your identity.'));
    if(path==='/security/start' && !security.factor()){
      auth.setup={secret:crypto.randomBytes(20),until:Date.now()+600000};
      auth.attempts.pop();
      return send(res,200,page('<h2>Connect authenticator</h2><p class="intro">In your authenticator app, add a time-based account named Locker. Enter this setup key manually. Keep it private.</p><code style="overflow-wrap:anywhere">'+security.base32(auth.setup.secret)+'</code>'+
        '<form method="post" action="/security/confirm"><label for="code">Six-digit code</label><input id="code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required><button class="primary">Confirm and enable</button></form><a href="/security">Cancel</a>'));
    }
    if(path==='/security/disable' && security.factor() && security.verify(form.get('code')||'')){
      security.disable();archive.audit('Two-factor disabled');sessions.clear();return issue(req,res);
    }
    return send(res,400,securityPage('Could not confirm that change.'));
  }

  // The changes typed into the form, as { category: id }.
  const readChanges = form => {
    const changes = {};
    for (const name of new Set(['outfit', ...items])) {
      const v = (form.get(name) ?? '').trim();
      if (v === '') continue;
      if (!/^(-1|\d+)$/.test(v)) throw new Error(`${name} must be a whole number.`);
      changes[name] = Number(v);
    }
    const extra = parseChanges(form.get('other') ?? '');
    const merged = { ...changes, ...extra };
    if (changes.outfit !== undefined) merged.outfit = changes.outfit;
    if (merged.outfit !== undefined && (!Number.isSafeInteger(merged.outfit) || merged.outfit < -1))
      throw new Error('Invalid outfit ID.');
    return merged;
  };

  const savedLooks = avatar => {
    const key = `${avatar.gender}-${avatar.style}`;
    const cards = store.looks().filter(l => l.key === key).map(l => `<li>
<button type="button" class="wear" data-folder="${esc(l.folder || '')}" data-tags="${esc(l.tags || '')}" data-look="${esc(JSON.stringify(l.option_ids))}"><img loading="lazy" alt="" src="${esc(previewUrl({ ...avatar, option_ids: l.option_ids }))}"><span>${esc(l.name)}</span></button>
<form method="post" action="/looks/delete"><input type="hidden" name="id" value="${esc(l.id)}"><button class="remove" aria-label="Delete ${esc(l.name)}">Delete</button></form></li>`).join('');
    return `<section id="looks"><h2>Saved looks</h2><p class="sub intro">Name your preview to wear it again later.</p>
<div class="name-row"><input form="items" id="look-name" name="look_name" maxlength="40" placeholder="Name this look" aria-label="Name this look">
<button form="items" formaction="/looks" id="keep">Save this look</button></div>
<ul class="looks">${cards || '<li class="sub">No saved looks yet.</li>'}</ul></section>`;
  };

  // draft: what was typed, so the fitting room is not emptied when the page reloads.
  const dashboard = (message, avatar, draft = new URLSearchParams()) => {
    const current = avatar?.option_ids;
    const look = avatar ? `<section class="look"><div class="look-head"><span class="tag">Fitting room</span><h2 id="look-title">Your Bitmoji now</h2><p class="sub" id="look-hint" role="status"></p></div>
<div id="stage" class="stage"><div id="figure" class="figure"><div id="hop" class="hop"><img id="avatar" src="${esc(previewUrl(avatar))}" alt="Your current Bitmoji" draggable="false"></div></div></div>
<div class="turn" hidden><button type="button" id="left" aria-label="Turn left">↶</button><span class="sub">Drag to rotate</span><button type="button" id="right" aria-label="Turn right">↷</button></div>
<div class="actions"><button class="primary" form="items">Save to Bitmoji</button><button type="button" id="surprise" hidden>Shuffle</button><button type="button" id="undo" hidden>Reset</button></div></section>` : '';
    const fields = [...new Set(['outfit', ...items])].map(n => `<div><label for="${n}">${n==='outfit'?'Outfit ID':n[0].toUpperCase()+n.slice(1)}${current?.[n] !== undefined ? ` <span>now ${esc(current[n])}</span>` : ''}</label>
<input id="${n}" name="${n}" type="number" min="-1" step="1" placeholder="Keep" value="${esc(draft.get(n) ?? '')}"></div>`).join('');
    const history = store.history().reverse().map(e => {
      const [kind, label] = e.rejectedAt ? ['bad', 'Rejected'] : e.lastOkAt ? ['good', 'Working'] : ['', 'Not tried yet'];
      const detail = [`Added ${date(e.addedAt)}`, e.lastOkAt && `last worked ${date(e.lastOkAt)}`, e.rejectedAt && `rejected ${date(e.rejectedAt)} (HTTP ${esc(e.status ?? '?')})`].filter(Boolean);
      return `<li><div><code>Fingerprint ${esc(String(e.fp).slice(-8))}</code><p class="sub">${detail.map(d => `<span>${d}</span>`).join('')}</p></div><span class="chip ${kind}">${label}</span></li>`;
    }).join('');
    const tokenForm = accounts.id()!=='main'?'<a href="/accounts">Manage accounts</a>':`<form method="post" action="/token"><label for="t">bitmoji_bsauth_token cookie value</label>
<input id="t" name="token" type="password" autocomplete="off" required>${passwordField}${security.factor()?otpField:'<p>Set up Locker two-factor sign-in in Security before changing the connection.</p>'}<button class="${active().token ? 'quiet' : 'primary'}">Save token</button></form>`;
    let discovered = {};
    let warning = '';
    if (avatar) {
      try { discovered = scanner.wardrobe(); }
      catch { warning = note('Could not read discoveries. Your regular wardrobe is still available.'); }
    }
    const data = avatar ? { legacyHair: Object.fromEntries(['1','4'].filter(s=>s!==String(avatar.style)).map(s=>[s,CATALOG[avatar.gender+'-'+s]?.hair||[]]).filter(([,ids])=>ids.length)), styleKey: avatar.gender+'-'+avatar.style, known: CATALOG[`${avatar.gender}-${avatar.style}`] ?? {}, confirmed: store.seen(), discovered, current } : null;
    const picker = data && active().token ? `<nav id="fallback" aria-label="Studio" style="flex-wrap:wrap"><a href="#picker">Wardrobe</a><a href="#finds">Finds</a><a href="#looks">Looks</a><a href="#manual">Item IDs</a><a href="#account">Account</a></nav>
<section id="picker"><div class="heading"><h2>Wardrobe</h2><select aria-label="All categories" id="category"></select></div><p class="sub intro">Select an item to preview it. Save to apply your changes.</p>
${warning}<div class="name-row" style="margin-bottom:16px"><button type="button" id="discoveries" aria-pressed="false">Discoveries</button><a href="/results">History ↗</a></div>
<div id="chips" class="chips" role="group" aria-label="Quick categories"></div>

<div id="range" hidden><label for="start">Start at ID</label><input id="start" type="number" min="0" step="1"></div>
<div id="colours" hidden><label>Colours</label><div id="wells" class="wells"></div></div>
<p class="sub" id="picker-info" role="status"></p><div id="tiles" class="tiles"></div>
<div class="pager"><button type="button" id="prev">Previous</button><button type="button" id="next">Next</button></div></section>
<script type="application/json" id="catalog">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : '';
    const work = `<div class="panel">
${active().token ? `${picker}${avatar ? scanFinds(avatar) + savedLooks(avatar) : ''}
<details id="manual" class="exact"${avatar ? '' : ' open'}><summary>Exact item IDs</summary><p class="sub intro">Fill in only what you want to change. Blank boxes stay as they are.</p>
<form id="items" method="post" action="/save"><div class="grid">${fields}</div>
<label for="other">Other settings</label><input id="other" name="other" placeholder="hat_tone1=123 hair_tone=456" value="${esc(draft.get('other') ?? '')}">${avatar ? '' : '<button class="primary">Save to Bitmoji</button>'}</form></details>
<details id="account"><summary>Replace token</summary>${tokenForm}</details>`
      : `<section><h2>Add your token</h2><p class="sub intro">You need this before you can change anything.</p>${tokenForm}</section>`}
<section><h2>Token history</h2><ul class="history">${history || '<li class="sub">No tokens yet.</li>'}</ul></section></div>`;
    return page(`${note(message)}${look ? `<div class="bench">${look}${work}</div>` : work}`,
    { editor: Boolean(look), action: scanLink + '<a href="/accounts" style="font-size:12px;max-width:74px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" class="accountPick" aria-label="My accounts">'+label(accounts.id())+' ▾</a><a class="secureLink" href="/security" aria-label="Security" title="Security"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6"/></svg></a>' + '<form method="post" action="/logout"><button>Sign out</button></form>' });
  };

  const currentAvatar = async () => {
    if (!active().token) return undefined;
    try {
      const avatar = await fetchAvatar(active().token);
      store.addSeen(avatar.option_ids); // whatever you are wearing is known to work
      return avatar;
    } catch { return undefined; }
  };

  async function applyChanges(form) {
    if (!active().token) return 'Add your token first.';
    const token = active().token;
    try {
      const changes = readChanges(form);
      if (!Object.keys(changes).length) throw new Error('Pick at least one thing to change.');
      const {after}=await archive.change(token,changes,'Studio',()=>active().token===token,{fetchAvatar,saveAvatar});
      store.logToken(token, 'ok');
      const missed = Object.entries(changes).filter(([k, v]) => after[k] !== v).map(([k, v]) => `${k} (wanted ${v}, now ${after[k]})`);
      return missed.length ? `Bitmoji accepted the save but did NOT apply: ${missed.join(', ')}.` : `Bitmoji confirms: ${Object.keys(changes).join(', ')} changed.`;
    } catch (e) {
      if(e.backup)return 'No changes made. Check storage before saving again.';
      if (!e.auth) return 'Could not save. Check the item values and try again.';
      store.logToken(token, 'rejected', e.status);
      if (active().token === token) { active().token = null; if(accounts.id()==='main')persist(); }
      return `Bitmoji rejected your token (HTTP ${e.status}). Add a fresh one.`;
    }
  }

  const send = (res, status, html, extra = {}) => {
    const auth=sessions.get(sessionId(res.req));
    if(auth && typeof html==='string' && html.startsWith('<!doctype html>')){
      const hidden='<input type="hidden" name="_csrf" value="'+auth.csrf+'">';
      html=html.replace('<head>','<head><meta name="locker-account" content="'+accounts.id()+'"><meta name="csrf" content="'+auth.csrf+'">')
        .replace(/<form\b[^>]*method="post"[^>]*>/g,tag=>tag+hidden);
    }
    res.writeHead(status, {
      'Strict-Transport-Security':'max-age=31536000',
      'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
      'Cross-Origin-Opener-Policy':'same-origin',
      'Cross-Origin-Resource-Policy':'same-origin',
      'X-Frame-Options':'DENY',
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': `default-src 'none'; worker-src 'self'; manifest-src 'self'; img-src 'self' ${PREVIEW} data:; connect-src 'self' ${PREVIEW}; script-src ${SCRIPT_HASHES}; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
      'Referrer-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
      ...extra,
    });
    res.end(html);
  };
  const cookie = (value, maxAge) => `__Host-locker=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;

  const readForm = (req, limit = 10000) => new Promise((resolve, reject) => {
    req.setEncoding("utf8");
    let body = '', size=0;
    req.on('data', chunk => {
      if (size > limit) return;
      size+=Buffer.byteLength(chunk);
      if(size<=limit)body+=chunk;
      if (size > limit) reject(new scanner.Notice('Request too large. Split the input into smaller files.'));
    });
    req.on('end', () => resolve(new URLSearchParams(body)));
    req.on('error', reject);
  });

  async function handle(req, res) {
    const path = req.url.split('?')[0];
    if(req.method==='GET'&&extras.serve(path,res,send,esc,previewUrl))return;
    if(req.method==='POST'){
      const host=process.env.RAILWAY_PUBLIC_DOMAIN || req.headers.host;
      const source=req.headers.origin;
      if(!host || source!=='https://'+host || (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin')){
        return send(res,403,page('<p>Open Locker directly and try again.</p><a href="/">Reload</a>'));
      }
      if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers['content-type']||''))return send(res,415,'Unsupported form');
    }
    if(req.method==='GET'&&path==='/accounts')return signedIn(req)?send(res,200,manage()):send(res,401,loginForm());
    if(req.method==='GET' && path==='/security')return signedIn(req)?send(res,200,securityPage('',req)):send(res,401,loginForm('Sign in, then open the shield icon for Security.'));
    if (req.method === 'GET' && path === '/') {
      return send(res, 200, signedIn(req) ? dashboard('', await currentAvatar()) : loginForm());
    }
    if(req.method==='GET' && ['/backups','/database'].includes(path)){
      if(!signedIn(req))return send(res,401,'');
      const data=path==='/backups'?archive.report():archive.database();
      return send(res,200,JSON.stringify(data),{'Content-Type':'application/json'});
    }
    if (req.method === 'GET' && path === '/collection') {
      if (!signedIn(req)) return send(res,401,'');
      const data = scanner.load();
      const summary = {latest:data.rows.slice(-8).reverse(),count:data.rows.length, checked:data.checked, logs:data.logs, paused:!!data.paused, runs:data.runs||[]};
      if (req.url === '/collection?editions') summary.editions = data.editions || [];
      if (req.url === '/collection?export') summary.rows = data.rows.map(row=>({...row,...data.history?.[scanner.pair(row.key,row.id)]}));
      return send(res,200,JSON.stringify(summary),{'Content-Type':'application/json'});
    }
    if (path === '/scanner' || path === '/results') {
      if (!signedIn(req)) return send(res,401,loginForm('Please sign in.'));
      const query = new URLSearchParams(req.url.split('?')[1]);
      try {
        if (req.method === 'GET') return send(res,200,scanPage(store,path === '/results',query,'',path === '/results' && active().token ? await currentAvatar() : null));
        if (req.method !== 'POST' || path !== '/scanner') return send(res,405,page('<p>Method not allowed.</p>'));
        const params = await readForm(req,1000000);
        if(!guard(req,params))return send(res,403,page('<a href="/">Session changed. Reload Locker.</a>'));
        await scanner.run(params,store);
        return send(res,303,'',{Location:'/results'});
      } catch (err) {
        const userError = err instanceof scanner.Notice;
        const message = userError ? err.message : 'Scan failed. Check storage permissions and saved JSON files.';
        scanErrors.unshift(new Date().toISOString()+' · '+message);
        scanErrors.splice(20);
        console.error('[scanner]',message,err.code || err.name);
        if (userError) return send(res,400,scanPage(store,false,query,message));
        return send(res,500,page(note(message)+'<a href="/">Back to wardrobe</a>'));
      }
    }
    if (req.method !== 'POST') return send(res, 404, page('<h2>Page not found</h2><a href="/">Back to Locker</a>'));

    if (path === '/login') {
      const form = await readForm(req);
      fails = fails.filter(t => Date.now() - t < FAIL_WINDOW_MS);
      if (fails.length >= MAX_FAILS) return send(res, 429, loginForm('Too many tries. Wait 15 minutes.'));
      if (!same(form.get('password') ?? '', password) || !security.verify((form.get('code')||'').trim())) {
        fails.push(Date.now());
        if(Date.now()-lastFailureEvent>=30000){archive.audit('Sign-in failed');lastFailureEvent=Date.now();}
        return send(res, 401, loginForm('Sign-in failed. Check your details and try again.'));
      }
      fails=[];
      archive.audit('Signed in');
      return issue(req,res);
    }

    if (!signedIn(req)) return send(res, 401, loginForm('Please sign in.'));
    const form = await readForm(req,path==='/editions'?48000:10000);

    if(!guard(req,form))return send(res,403,page('<a href="/">Session changed. Reload Locker.</a>'));
    if(path==='/accounts')return editProfiles(req,res,form);
    if(path==='/editions'&&accounts.id()!=='main')return send(res,403,'Sharing is only available on Main.');
    if(path==='/editions'&&req.method==='POST')return extras.share(form,res,send);
    if(path.startsWith('/security/'))return changeAccess(req,res,path,form);
    if(path==='/backups'){
      if(form.get('action')==='pin'){
        if(!archive.pin(form.get('id'),form.get('on')==='1'))return send(res,409,'Unavailable or pin limit reached');
      }else if(form.get('action')==='create'){
        const avatar=await currentAvatar();
        if(!avatar)return send(res,409,'Avatar unavailable');
        archive.snapshot(avatar,'Manual');
      }else return send(res,400,'Unknown action');
      return send(res,200,JSON.stringify(archive.report()),{'Content-Type':'application/json'});
    }
    if (path === '/monitor') {
      const data = scanner.load();
      data.paused = form.get('paused') === '1';
      scanner.save(data);
      return send(res,303,'',{Location:'/scanner'});
    }
    if (path === '/logout') {
      archive.audit('Signed out');
      sessions.delete(sessionId(req));
      return send(res, 303, '', { Location: '/', 'Set-Cookie': cookie('', 0) });
    }
    if (path === '/token') {
      if(accounts.id()!=='main'||busy)return send(res,403,'Connection managed on the server');
      const auth=session(req);
      auth.attempts=auth.attempts.filter(t=>Date.now()-t<FAIL_WINDOW_MS);
      if(auth.attempts.length>=5)return send(res,429,securityPage('Wait 15 minutes before trying again.'));
      if(!same(form.get('password')||'',password)){
        auth.attempts.push(Date.now());
        return send(res,403,securityPage('Password confirmation failed. Return to Locker and try again.'));
      }
      if(!security.factor()||!security.verify((form.get('code')||'').trim())){
        auth.attempts.push(Date.now());
        return send(res,403,securityPage('Set up Locker two-factor sign-in and confirm the change with a fresh Locker code.',req));
      }
      const token = (form.get('token') ?? '').trim();
      // Header values must be printable ASCII.
      if (!/^[\x21-\x7e]+$/.test(token)) return send(res, 400, dashboard('That does not look like a token.'));
      for(const id of sessions.keys())if(id!==sessionId(req))sessions.delete(id);
      archive.audit('Account connection changed');
      active().token = token;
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
    if (path === '/looks/edit') {
      const list = store.looks();
      const source = list.find(row => row.id === form.get('id'));
      const action = form.get('action');
      const name = (form.get('name') || '').trim().slice(0, 40);
      if (!source || !name || !['duplicate', 'update'].includes(action))
        return send(res, 400, page('<p>Check the look name and try again.</p><a href="/#looks">Back to fits</a>'));
      const metadata = { name, folder: (form.get('folder') || '').trim().slice(0,40),
        tags: (form.get('tags') || '').trim().slice(0,120) };
      if (action === 'duplicate') {
        if (list.length >= store.MAX_LOOKS)
          return send(res, 409, page('<p>No room for another look.</p><a href="/#looks">Back to fits</a>'));
        if (name === source.name) metadata.name = name.slice(0,33) + ' (copy)';
        list.push({ ...source, ...metadata, id: crypto.randomBytes(8).toString('hex') });
      } else Object.assign(source, metadata);
      if (!store.saveLooks(list))
        return send(res, 500, page('<p>Could not save changes.</p><a href="/#looks">Back to fits</a>'));
      return send(res, 303, '', {Location:'/#looks'});
    }
    if (path === '/looks') {
      const avatar = await currentAvatar();
      if (!avatar) return send(res, 400, dashboard('Could not read your Bitmoji, so the look was not saved.', avatar, form));
      let changes;
      try { changes = readChanges(form); } catch (e) { return send(res, 400, dashboard(`Error: ${e.message}`, avatar, form)); }
      const list = store.looks();
      if (list.length >= store.MAX_LOOKS) return send(res, 400, dashboard(`You can keep ${store.MAX_LOOKS} looks. Delete one first.`, avatar, form));
      const option_ids = Object.fromEntries(Object.entries({ ...avatar.option_ids, ...changes }).filter(([, v]) => Number.isInteger(v)));
      const name = (form.get('look_name') ?? '').trim().slice(0, 40) || `Look ${list.length + 1}`;
      list.push({ id: crypto.randomBytes(8).toString('hex'), name, key: `${avatar.gender}-${avatar.style}`, option_ids });
      const ok = store.saveLooks(list);
      if(ok)archive.audit('Saved a fit');
      return send(res, 200, dashboard(ok ? `Look saved: ${name}.` : 'Could not save the look: no storage volume.', avatar, form));
    }
    if (path === '/looks/delete') {
      store.saveLooks(store.looks().filter(l => l.id !== form.get('id')));
      return send(res, 200, dashboard('Look deleted.', await currentAvatar()));
    }
    return send(res, 404, page('<p>Not found.</p>'));
  }

  const server = http.createServer((req, res) => {
    accounts.run(sessions.get(sessionId(req))?.profile||"main",()=>handle(req,res)).catch(e => {
      if(e instanceof scanner.Notice && !res.headersSent)return send(res,413,'Request too large.');
      console.error('Web request failed',e.name);
      if (!res.headersSent) send(res, 500, page('<p>Something went wrong.</p>'));
    });
  });
  server.maxHeadersCount=64;
  server.headersTimeout=10000;
  server.requestTimeout=30000;
  server.keepAliveTimeout=5000;
  server.maxRequestsPerSocket=100;
  archive.schedule(server);
  server.once('close',scanner.monitor(store));
  server.listen(port, () => console.log(`Website listening on port ${port}`));
  return server;
}

module.exports = { startWeb };
