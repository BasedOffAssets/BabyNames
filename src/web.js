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

const archive = require('./archive');
const studio=require('./private-studio');
const CSS = fs.readFileSync(path.join(__dirname, 'site.css'), 'utf8');

// Bitmoji's own preview renderer draws an avatar from its item IDs. The token is not part of the address.
const PREVIEW = 'https://preview.bitmoji.com';
const previewUrl = ({ gender, style, option_ids }) => {
  const ids = Object.entries(option_ids).filter(([k, v]) => Number.isInteger(v)&&!(v===-1&&['outfit','outerwear','sock'].includes(k)));
  return `${PREVIEW}/avatar-builder-v3/preview/body?${new URLSearchParams([['scale', 2], ['gender', gender], ['style', style], ['rotation', 0], ...ids])}`;
};

// Only the fitting room uses the editor. Keep preferences on every page.
const readScript = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const WINTER=readScript('winter.js');
const SHARED = [WINTER,readScript('motion.js'),readScript('locker.js')].join('\n;\n');
const EXHIBIT = readScript('exhibit.js');
const GALLERY=[WINTER,EXHIBIT].join('\n;\n');
const toolsByName = {'showroom.js':readScript('showroom.js'),'discover.js':readScript('discover.js')};
const moduleHashes=Object.fromEntries(Object.entries(toolsByName).map(([name,source])=>[name,'sha256-'+sha(source).toString('base64')]));
const EDITOR = [SHARED, EXHIBIT, 'const lockerModules='+JSON.stringify(moduleHashes)+';', readScript('refine.js'), readScript('outfits.js'), readScript('collection.js'), readScript('wardrobe.js'), readScript('mutation.js'), readScript('appearance.js'), readScript('extras.js'), readScript('editions.js'), readScript('archive-ui.js'), readScript('collectors.js'), readScript('studio.js'), readScript('client.js')].join('\n;\n');
const SCRIPT_HASHES = [SHARED, EDITOR, GALLERY,...Object.values(toolsByName)].map(script => "'sha256-" + sha(script).toString('base64') + "'").join(' ');
// Known item IDs, keyed by "gender-style".
const CATALOG = require('./catalog.json');

// Index only values read back from an avatar. Never probe candidate IDs.
const catalogIndex = new Map(Object.entries(CATALOG).map(([style, categories]) =>
  [style, new Map(Object.entries(categories).map(([key, ids]) => [key, new Set(ids)]))]));

function scanFinds(avatar) {
  const style = String(avatar.gender) + '-' + String(avatar.style);
  const index = catalogIndex.get(style);
  if (!index) return '<section id="finds"><h2>Finds</h2><p>No matching catalogue for this avatar style.</p></section>';
  const dir = process.env.DATA_DIR || '/data';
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

const page = (body, { narrow = false, editor = false, gallery = false, action = '' } = {}) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect%20width%3D%2240%22%20height%3D%2240%22%20rx%3D%2213%22%20fill%3D%22%23ffed24%22/%3E%3Cpath%20d%3D%22M12%2018v-4a8%208%200%200116%200v4%22%20stroke%3D%22%23101010%22%20fill%3D%22none%22%20stroke-width%3D%223.5%22/%3E%3Crect%20x%3D%227%22%20y%3D%2216%22%20width%3D%2226%22%20height%3D%2218%22%20rx%3D%227%22%20fill%3D%22%23101010%22/%3E%3Cpath%20d%3D%22M15%2022v5m10-5v5%22%20stroke%3D%22%23ffed24%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22/%3E%3C/svg%3E"><title>Locker · Bitmoji studio</title><meta name="description" content="A private panel for changing the item IDs on your own Bitmoji.">
<link rel="manifest" href="/app.webmanifest"><link rel="apple-touch-icon" href="/locker-192.png"><meta name="theme-color" content="#0b0b0d"><style>${CSS}\n.panel:has(#finds:target) nav a[href="#finds"]{color:var(--accent);border-color:currentColor}</style></head><body class="club ${editor?'editorView':gallery?'galleryView':narrow?'compactView':'serviceView'}">
<header class="top"><div class="top-in"><h1><svg width="37" height="37" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="13" fill="currentColor"/><path d="M12 18v-4a8 8 0 0116 0v4" stroke="#101010" fill="none" stroke-width="3.5"/><rect x="7" y="16" width="26" height="18" rx="7" fill="#101010"/><path d="M15 22v5m10-5v5" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>Locker</h1><span class="brand">Avatar studio</span>${action}</div></header>
<main${narrow ? ' class="narrow"' : ''}>
${body}</main><script>${gallery ? GALLERY : editor ? EDITOR : SHARED}</script></body></html>`;

const scanner = require('./scanner');
const clothing = require('./clothing');
function clothingPage(query){
  const rows=Object.values(clothing.display(clothing.read()));
  const paused=scanner.load().paused;
  const filters={all:()=>true,new:r=>!r.starter&&r.preview&&Date.now()-Date.parse(r.preview)<7*86400000,
    ready:r=>r.preview,pending:r=>!r.preview&&!r.error,retry:r=>r.error,similar:r=>r.similar,saved:r=>r.saved};
  const mode=Object.hasOwn(filters,query.get('view'))?query.get('view'):'all';
  const list=rows.filter(filters[mode]).sort((a,b)=>b.first.localeCompare(a.first)||Number(!!a.starter)-Number(!!b.starter));
  const pages=Math.max(1,Math.ceil(list.length/36));
  const n=Math.min(pages,Math.max(1,parseInt(query.get('p'),10)||1));
  const pager=p=>'/clothing?view='+mode+'&amp;p='+p;
  const tabs=Object.entries({all:'All',new:'New this week',ready:'Preview verified',pending:'Queued',retry:'Retry later',similar:'Lookalikes',saved:'Save confirmed'}).map(([k,v])=>
    '<a class="filter" aria-current="'+(mode===k?'page':'false')+'" href="/clothing?view='+k+'">'+v+' '+rows.filter(filters[k]).length+'</a>').join('');
  const cards=list.slice(36*(n-1),36*n).map(r=>{
    const badges=[r.preview?'Preview verified':r.error?'Retry later':'Queued',r.worn?'Previously worn':'',r.saved?'Save confirmed':''].filter(Boolean);
    return '<article>'+(r.preview?'<img loading="lazy" alt="" src="'+esc(clothing.url(r.key,r.id))+'">':'')+
      '<h3>'+esc(r.key)+' #'+r.id+'</h3><div class="proofs">'+badges.map(b=>'<span>'+b+'</span>').join('')+'</div>'+
      '<p>'+esc(r.sources.join(' · '))+' · '+esc(r.first)+'</p>'+
      (r.similar?'<p>Matches #'+r.similar+' on the sample avatar.</p>':'')+
      (r.error?'<p>'+esc(r.error)+' · queued for another check</p>':'')+
      (r.preview?'<a href="/#try='+r.key+':'+r.id+'">Try on ↗</a>':'')+'</article>';
  }).join('');
  return page('<nav><a href="/">Wardrobe</a><a href="/scanner">Scanner</a></nav><div class="serviceMark">Style 5</div><h2>Clothing discovery</h2>'+
    '<p class="sub intro">'+(paused?'Automatic checks paused. ':'Checks run in small batches every two minutes. ')+
    'Previews use a sample avatar. A matching image can hide differences. Only a save read back from Bitmoji earns Save confirmed.</p>'+
    '<form method="post" action="/clothing"><button class="primary">Check next batch</button> <a href="/scanner">Import appearances ↗</a></form>'+
    '<div class="chips">'+tabs+'</div><p role="status">'+(query.has('check')?'Check requested. Refresh for updated results. ':'')+
    list.length+' pieces · Page '+n+' of '+pages+' · <a href="'+pager(n)+'">Refresh</a></p>'+
    '<div class="pieceReport">'+(cards||'<p>No matching pieces yet.</p>')+'</div><div class="pager">'+
    (n>1?'<a href="'+pager(n-1)+'">Previous</a>':'')+(n<pages?'<a href="'+pager(n+1)+'">Next</a>':'')+'</div>');
}
const scanLink = (studio.available?'<a style="margin-left:auto" href="/studio">Locker 2.0 ↗</a>':'')+'<a href="/scanner" style="margin-left:auto;padding:12px 4px">Scanner</a>';
const scanErrors = [];
function scanPage(store, results, query, message = '', avatar) {
  const state = scanner.load();
  const rows = [...state.rows].reverse();
  const mode = query.get('view') || '';
  const selected = query.get('category') || '';
  const keys = [...new Set([...scanner.categories,...rows.map(r=>r.key)])].filter(scanner.item).sort();
  const options = '<option value="">All categories</option>' + keys.map(k =>
    '<option '+(selected===k?'selected':'')+' value="'+k+'">'+k.replace(/_/g,' ')+'</option>').join('');
  const menu = '<nav><a href="/">Wardrobe</a><a href="/clothing">Clothing</a><a href="/scanner">Scan</a><a href="/results">Results ('+rows.length+')</a></nav>';
  const log = '<details><summary>Debug log</summary>' +
    [...scanErrors,...state.logs].sort().reverse().slice(0,20).map(l=>'<p style="padding:10px 0;overflow-wrap:anywhere">'+esc(l)+'</p>').join('')+'</details>';
  if (!results) return page(menu + note(message) + `
    <div class="serviceMark">Discovery</div><h2>Catalogue scan</h2><div id="metrics"></div>
    <p class="sub intro">Search the public Bitmoji catalogue or paste a list below. Only listed IDs are checked. Matches are unverified.</p>
    <form method="post" action="/scanner">
    <div class="grid"><div><label for="from">Start ID</label><input name="from" id="from" type="number" required min="0" value="1"></div>
    <div><label for="to">End ID</label><input name="to" id="to" type="number" min="0" placeholder="No limit"></div></div>
    <label for="scope">Category</label><select style="width:100%;max-width:none" name="category" id="scope">${options}</select>
    <label for="year">Source</label>
    <select id="year" name="year" style="width:100%;max-width:none"><option value="">Live public catalogue</option>
    ${Array.from({length:new Date().getUTCFullYear()-2017},(_,i)=>'<option value="'+(2018+i)+'">Wayback · '+(2018+i)+'</option>').reverse().join('')}</select>
    <details><summary>Import community JSON or CSV instead</summary>
    <p class="sub">Paste an appearance with option_ids, a JSON list or two-column CSV with a category,id header. Pasted data overrides the source. JSON records can include category, id, title, collection, colour, sourceURL, limitedSource, unavailableSource and checked (YYYY-MM-DD). Cite public HTTPS sources for release claims. Import only trusted public lists.</p>
    <label for="json">Category map or array of item records · 1 MB encoded request limit</label>
    <textarea id="json" name="json" rows="5" style="width:100%;padding:12px;background:#191919;color:white" placeholder='{"hat":[123],"hair":[456]}'></textarea></details>
    <button class="primary">Start Scan</button></form>
    <p class="sub intro">The live list is checked daily and one archive year weekly, when available. Last live check: ${esc(state.checked || 'pending')}. Clothing goes through preview checks before appearing on your next wardrobe load. Your avatar stays unchanged.</p>`+log,{action:scanLink});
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
    if(clothing.keys.includes(r.key))return '<li class="tile"><h3>'+esc(r.key)+' #'+r.id+'</h3><p>'+esc(r.source)+' · '+esc(r.added)+'</p><a href="/clothing">Check status ↗</a></li>';
    const photo = avatar ? '<img loading="lazy" alt="Preview unavailable" src="'+esc(previewUrl({...avatar,option_ids:{...avatar.option_ids,[r.key]:r.id}}))+'">' : '';
    return '<li class="tile">'+photo+'<span class="sub">'+esc(r.key)+'</span><h3>#'+r.id+'</h3>'+
      esc(r.source)+'<p>'+esc(status)+'</p>'+
      (h?'<p class="sub">First seen '+esc(h.first)+'<br>Last seen '+esc(h.last)+'</p>':r.added?'<p>Added '+esc(r.added)+'</p>':'')+
      '<a style="display:block;padding:12px 0;text-decoration:underline" href="/#try='+r.key+':'+r.id+'">Try on ↗</a></li>';
  }).join('');
  return page(menu+'<div class="serviceMark">Collection</div><h2>Saved IDs</h2><p class="sub intro">Dates reflect observed listings. Missing means absent from a later catalogue check. Rarity and wearability are unverified.</p>'+
    '<div class="chips">'+Object.entries({all:'All',recent:'Last 30 days',archive:'Archived',missing:'Missing',import:'Community'}).map(([value,title])=>'<a class="filter" aria-current="'+((mode||'all')===value)+'" href="/results?view='+value+'&amp;category='+encodeURIComponent(selected)+'">'+title+'</a>').join('')+'</div>'+
    '<form class="name-row" method="get" action="/results"><input type="hidden" name="view" value="'+esc(mode)+'"><select aria-label="Category" name="category">'+options+'</select><button>Filter</button></form>'+
    '<p class="intro">'+list.length+' results</p><ul class="tiles">'+cards+'</ul>'+
    '<div class="pager">'+(n>1?'<a href="'+url+(n-1)+'">Previous</a>':'')+'<span>'+n+' / '+pages+'</span>'+
    (n<pages?'<a href="'+url+(n+1)+'">Next</a>':'')+'</div>'+log,{action:scanLink});
}

const loginForm = message => page(`
<section class="frontDoor">
<div class="doorArt" aria-hidden="true"><div class="loopType">LOCKER<br>LOCKER<br>LOCKER</div><svg class="cabinet" viewBox="0 0 600 620" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
 <linearGradient id="metal" x2=".9" y2=".5"><stop stop-color="#62646b"/><stop offset=".32" stop-color="#2d2e33"/><stop offset=".72" stop-color="#16161a"/><stop offset="1" stop-color="#34353b"/></linearGradient>
 <linearGradient id="chrome" x2=".3" y2="1"><stop stop-color="#eff3fc"/><stop offset=".22" stop-color="#747b87"/><stop offset=".44" stop-color="#fff"/><stop offset=".57" stop-color="#8f92a5"/><stop offset=".68" stop-color="#30333b"/><stop offset=".87" stop-color="#d8dde2"/><stop offset="1" stop-color="#fff"/></linearGradient>
 <linearGradient id="edge"><stop stop-color="#060607"/><stop offset=".8" stop-color="#26262a"/><stop offset="1" stop-color="#4a4a50"/></linearGradient>
 <pattern id="check" width="34" height="34" patternUnits="userSpaceOnUse"><rect width="34" height="34" fill="#fff"/><path d="M0 0h17v17H0zM17 17h17v17H17z"/></pattern>
 <g id="vent"><rect width="162" height="10" rx="5" fill="#ffffff3d"/><rect y="-3" width="162" height="10" rx="5" fill="#09090b"/><path d="M3 0H159" stroke="#000" stroke-width="3"/></g>
 <path id="flash" d="M0-72Q5-6 56 0Q4 5 0 72Q-5 5-56 0Q-5-7 0-72"/>
</defs>
<ellipse cx="300" cy="570" rx="155" ry="11" fill="#191905" opacity=".22"/>
<g class="floatDoor">
<g transform="translate(129 66) rotate(-8 158 241)" stroke-linejoin="round">
 <path d="M2 18L65 -4 325 8 281 33Z" fill="#74757a" stroke="#121216" stroke-width="5"/>
 <path d="M281 24 325 8V467L281 494Z" fill="url(#edge)" stroke="#101013" stroke-width="6"/>
 <rect x="0" y="17" width="284" height="475" rx="15" fill="url(#metal)" stroke="#101013" stroke-width="7"/>
 <rect x="14" y="32" width="255" height="445" rx="8" fill="none" stroke="#030305" stroke-width="4"/>
 <rect x="17" y="35" width="249" height="439" rx="6" fill="none" stroke="#ffffff40" stroke-width="2"/>
 <g transform="translate(58 68)"><use href="#vent"/><use href="#vent" y="20"/><use href="#vent" y="40"/><use href="#vent" y="348"/><use href="#vent" y="368"/><use href="#vent" y="388"/></g>
 <g fill="url(#chrome)" stroke="#161619" stroke-width="3"><rect x="259" y="80" width="15" height="52" rx="6"/><rect x="259" y="363" width="15" height="52" rx="6"/></g>
 <g transform="rotate(15 166 187)"><rect x="69" y="139" width="192" height="89" rx="44" fill="#fff"/><rect x="75" y="145" width="180" height="77" rx="40" fill="#121216"/>
 <g fill="white" transform="skewX(-10)"><ellipse cx="177" cy="183" rx="23" ry="34"/><ellipse cx="227" cy="183" rx="23" ry="34"/><g fill="#111114" class="pupils"><ellipse cx="186" cy="184" rx="13" ry="22"/><ellipse cx="236" cy="184" rx="13" ry="22"/></g></g></g>
 <path d="M117 286l162-31 4 31-157 34z" fill="url(#check)"/>
 <g transform="translate(185 335) rotate(12)"><circle r="65" fill="#ffed24" stroke="#fff" stroke-width="7"/><circle r="55" fill="none" stroke="#101012" stroke-width="3"/>
 <path d="M-32 8Q-7 62 34 9M-27-29l16 21m-15 0 17-21M11-29l16 21m-15 0 17-21" fill="none" stroke="#101012" stroke-linecap="round" stroke-width="8"/></g>
 <rect x="31" y="192" width="43" height="131" rx="13" fill="#09090b" stroke="#888" stroke-width="2"/>
 <path d="M50 227v-18q0-30 22-25t20 34v21" fill="none" stroke="#060608" stroke-width="22"/>
 <path d="M50 227v-18q0-30 22-25t20 34v21" fill="none" stroke="url(#chrome)" stroke-width="15"/>
 <rect x="20" y="220" width="100" height="88" rx="21" fill="#101012" stroke="#09090b" stroke-width="8"/>
 <rect x="17" y="216" width="97" height="85" rx="18" fill="url(#chrome)"/>
 <circle cx="65" cy="251" r="13" fill="#09090b"/><path d="M61 251h8l6 29H55z" fill="#09090b"/>
 <g transform="rotate(-10 62 370)"><path d="M-11 353h138v41H-11z" fill="white"/><text x="0" y="382" style="font:italic 1000 29px Arial;letter-spacing:-2px;fill:#101012">LOCKER</text></g>
</g>
<use href="#flash" x="478" y="107" fill="white" stroke="#111" stroke-width="5"/>
<use href="#flash" transform="translate(88 394) scale(.67)" fill="white" stroke="#111" stroke-width="6"/>
<use href="#flash" transform="translate(514 182) scale(.3)" fill="#111"/>
</g></svg>

<span class="artSeal">Made for your Bitmoji</span></div>
<div class="accessSide"><div class="wordLock"><svg width="37" height="37" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="13" fill="currentColor"/><path d="M12 18v-4a8 8 0 0116 0v4" stroke="#101010" fill="none" stroke-width="3.5"/><rect x="7" y="16" width="26" height="18" rx="7" fill="#101010"/><path d="M15 22v5m10-5v5" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>Locker</div>
<form method="post" action="/login"><span class="accessBadge">Private studio</span>
<h1>Welcome <br>back<span>.</span></h1>
${note(message)}<label for="p">Locker password</label>
<input id="p" placeholder="Enter your password" name="password" type="password" autocomplete="current-password" required>
${security.factor()?'<label for="code">Locker authenticator or recovery code</label><input name="code" id="code" required maxlength="32" autocapitalize="none" autocomplete="one-time-code">':''}
<button class="primary">Unlock studio <span aria-hidden="true">↗</span></button></form>
<small>Use your private Locker password here.</small></div></section>`, { narrow: true });

function startWeb({ password, port, items, state, persist, store }) {
  const sessions = new Map();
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
  function issue(req,res,location='/'){
    const id=security.random(), now=Date.now();
    sessions.delete(sessionId(req));
    for(const [key,v] of sessions)if(now>=v.expiry||now-v.active>=30*60000)sessions.delete(key);
    while(sessions.size>=4)sessions.delete(sessions.keys().next().value);
    const agent=req.headers['user-agent']||'';
    const device=/iPhone|iPad/.test(agent)?'iOS':/Android/.test(agent)?'Android':/Windows/.test(agent)?'Windows':/Macintosh/.test(agent)?'Mac':/Linux/.test(agent)?'Linux':'Browser';
    sessions.set(id,{device,ref:security.random(),created:now,expiry:now+SESSION_MS,active:now,csrf:security.random(),attempts:[]});
    return send(res,303,'',{Location:location, 'Set-Cookie':cookie(id,SESSION_MS/1000)});
  }
  function guard(req,form){
    const auth=session(req);
    if(!auth || !same(form.get('_csrf')||'',auth.csrf))return false;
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
    return page('<a href="/">← Locker</a><div class="serviceMark">Private studio</div><h2>Security</h2>'+note(message)+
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
  // Compare the rendered base with the fresh avatar immediately before writing.
  const revision = avatar => sha(JSON.stringify([avatar.gender,avatar.style,
    Object.entries(avatar.option_ids).sort(([a],[b])=>a<b?-1:a>b?1:0)])).toString('hex');
  const stale = (form,avatar) => form.has('_base') && form.get('_base')!==revision(avatar);
  const conflict = 'Your avatar changed elsewhere. Review the preview before saving again.';
  // Receipts keep refresh from replaying a successful POST. A different tab
  // cannot consume the notice just by opening the dashboard.
  function receipt(req,res,message,section,draft){
    const auth=session(req);
    if(!auth)return send(res,303,'',{Location:'/'});
    const id=crypto.randomBytes(12).toString('hex');
    if(draft)draft=new URLSearchParams([...draft].filter(([key])=>['outfit','other',...items].includes(key)));
    auth.receipts=[{id,message,draft,until:Date.now()+120000},...(auth.receipts||[]).slice(0,3)];
    return send(res,303,'',{Location:'/?receipt='+id+'#'+section});
  }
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
    for(const [key,id] of Object.entries(merged)){
      if(!/^[a-z][a-z_0-9]{0,39}$/.test(key)||['gender','style','scale','rotation'].includes(key)||
         !Number.isSafeInteger(id)||id< -1)throw new Error('Invalid cosmetic field or ID.');
    }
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
    const look = avatar ? `<section class="look"><div class="look-head"><span class="tag">Live view</span><h2 id="look-title">My avatar</h2><p class="sub" id="look-hint" role="status"></p></div>
<div id="stage" class="stage"><div id="figure" class="figure"><div id="hop" class="hop"><img id="avatar" src="${esc(previewUrl(avatar))}" alt="Your current Bitmoji" draggable="false"></div></div></div>
<div class="turn" hidden><button type="button" id="left" aria-label="Turn left">↶</button><span class="sub">Drag to rotate</span><button type="button" id="right" aria-label="Turn right">↷</button></div>
<div class="actions"><button class="primary" form="items">Save to Bitmoji ↗</button><button type="button" id="surprise" hidden>Shuffle</button><button type="button" id="undo" hidden>Reset</button></div></section>` : '';
    const fields = [...new Set(['outfit', ...items])].map(n => `<div><label for="${n}">${n==='outfit'?'Outfit ID':n[0].toUpperCase()+n.slice(1)}${current?.[n] !== undefined ? ` <span>now ${esc(current[n])}</span>` : ''}</label>
<input id="${n}" name="${n}" type="number" min="-1" step="1" placeholder="Keep" value="${esc(draft.get(n) ?? '')}"></div>`).join('');
    const history = store.history().reverse().map(e => {
      const [kind, label] = e.rejectedAt ? ['bad', 'Rejected'] : e.lastOkAt ? ['good', 'Working'] : ['', 'Not tried yet'];
      const detail = [`Added ${date(e.addedAt)}`, e.lastOkAt && `last worked ${date(e.lastOkAt)}`, e.rejectedAt && `rejected ${date(e.rejectedAt)} (HTTP ${esc(e.status ?? '?')})`].filter(Boolean);
      return `<li><div><code>Fingerprint ${esc(String(e.fp).slice(-8))}</code><p class="sub">${detail.map(d => `<span>${d}</span>`).join('')}</p></div><span class="chip ${kind}">${label}</span></li>`;
    }).join('');
    const tokenForm = `<form method="post" action="/token"><label for="t">bitmoji_bsauth_token cookie value</label>
<input id="t" name="token" type="password" autocomplete="off" required>${passwordField}${security.factor()?otpField:'<p>Set up Locker two-factor sign-in in Security before changing the connection.</p>'}<button class="${state.token ? 'quiet' : 'primary'}">Save token</button></form>`;
    let discovered = {}, proofs={};
    let warning = '';
    if (avatar) {
      try {
        discovered = scanner.wardrobe();
        if(avatar.style===5){
          proofs=Object.fromEntries(Object.entries(clothing.display(clothing.read())).filter(([,r])=>r.preview||r.worn||r.saved));
          for(const r of Object.values(proofs)){
            if(!r.preview&&!r.saved)continue;
            if(!r.starter)(discovered[r.key]||=[]).push(r.id);
          }
        }
      }
      catch { warning = note('Could not read discoveries. Your regular wardrobe is still available.'); }
    }
    const data = avatar ? { legacyHair: Object.fromEntries(['1','4'].filter(s=>s!==String(avatar.style)).map(s=>[s,CATALOG[avatar.gender+'-'+s]?.hair||[]]).filter(([,ids])=>ids.length)), styleKey: avatar.gender+'-'+avatar.style, known: CATALOG[`${avatar.gender}-${avatar.style}`] ?? {}, confirmed: store.seen(), discovered, proofs, current } : null;
    const picker = data && state.token ? `<nav id="fallback" aria-label="Studio" style="flex-wrap:wrap"><a href="#picker">Wardrobe</a><a href="#finds">Finds</a><a href="#looks">Looks</a><a href="#manual">Item IDs</a><a href="#account">Account</a></nav>
<section id="picker"><div class="heading"><h2>Closet</h2><select aria-label="All categories" id="category"></select></div><p class="sub intro">Select an item to preview it. Save to apply your changes.</p>
${warning}<div class="name-row" style="margin-bottom:16px"><button type="button" id="discoveries" aria-pressed="false">Discoveries</button><a href="/results">History ↗</a></div>
<div id="chips" class="chips" role="group" aria-label="Quick categories"></div>

<div id="range" hidden><label for="start">Start at ID</label><input id="start" type="number" min="0" step="1"></div>
<div id="colours" hidden><label>Colours</label><div id="wells" class="wells"></div></div>
<p class="sub" id="picker-info" role="status"></p><div id="tiles" class="tiles"></div>
<div class="pager"><button type="button" id="prev">Previous</button><button type="button" id="next">Next</button></div></section>
<script type="application/json" id="catalog">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : '';
    const work = `<div class="panel">
${state.token ? `${picker}${avatar ? scanFinds(avatar) + savedLooks(avatar) : ''}
<details id="manual" class="exact"${avatar ? '' : ' open'}><summary>Exact item IDs</summary><p class="sub intro">Fill in only what you want to change. Blank boxes stay as they are.</p>
<form id="items" method="post" action="/save">${avatar ? '<input type="hidden" name="_base" value="'+revision(avatar)+'">' : ''}<div class="grid">${fields}</div>
<label for="other">Other settings</label><input id="other" name="other" placeholder="hat_tone1=123 hair_tone=456" value="${esc(draft.get('other') ?? '')}">${avatar ? '' : '<button class="primary">Save to Bitmoji ↗</button>'}</form></details>
<details id="account"><summary>Replace token</summary>${tokenForm}</details>`
      : `<section><h2>Add your token</h2><p class="sub intro">You need this before you can change anything.</p>${tokenForm}</section>`}
<section><h2>Token history</h2><ul class="history">${history || '<li class="sub">No tokens yet.</li>'}</ul></section></div>`;
    return page(`${note(message)}${look ? `<div class="bench">${look}${work}</div>` : work}`,
    { editor: Boolean(look), action: scanLink + '<a class="secureLink" href="/security" aria-label="Security" title="Security"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6"/></svg></a>' + '<form method="post" action="/logout"><button>Sign out</button></form>' });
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
      let submitted=false;
      const changes = readChanges(form);
      if (!Object.keys(changes).length) throw new Error('Pick at least one thing to change.');
      const {after}=await archive.change(token,changes,'Studio',()=>state.token===token,{
        async fetchAvatar(t){
          const avatar=await fetchAvatar(t);
          if(!submitted&&stale(form,avatar))throw Object.assign(Error(conflict),{stale:true});
          return avatar;
        },
        saveAvatar(payload,t){submitted=true;return saveAvatar(payload,t);}
      });
      store.logToken(token, 'ok');
      const missed = Object.entries(changes).filter(([k, v]) => after[k] !== v).map(([k, v]) => `${k} (wanted ${v}, now ${after[k]})`);
      return missed.length ? `Bitmoji accepted the save but did NOT apply: ${missed.join(', ')}.` : `Bitmoji confirms: ${Object.keys(changes).join(', ')} changed.`;
    } catch (e) {
      if(e.stale)return conflict;
      if(e.backup)return 'No changes made. Check storage before saving again.';
      if (!e.auth) return 'Could not save. Check the item values and try again.';
      store.logToken(token, 'rejected', e.status);
      if (state.token === token) { state.token = null; persist(); }
      return `Bitmoji rejected your token (HTTP ${e.status}). Add a fresh one.`;
    }
  }

  const send = (res, status, html, extra = {}) => {
    const auth=sessions.get(sessionId(res.req));
    if(auth && typeof html==='string' && !html.includes('<section id="exhibit"') && html.startsWith('<!doctype html>')){
      const hidden='<input type="hidden" name="_csrf" value="'+auth.csrf+'">';
      html=html.replace('<head>','<head><meta name="csrf" content="'+auth.csrf+'">')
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
    const reply=(status,data)=>send(res,status,JSON.stringify(data),{'Content-Type':'application/json','Referrer-Policy':'no-referrer'});
    if(req.method==='GET'&&Object.hasOwn(studio.assets,path)){
      if(!signedIn(req))return send(res,401,'');
      const asset=studio.assets[path];
      return send(res,200,asset.body,{'Content-Type':asset.type});
    }
    if(req.method==='GET'&&path==='/studio'){
      if(!signedIn(req))return send(res,200,loginForm('Sign in to open Locker 2.0.'));
      if(!studio.available)return send(res,503,page('<a href="/">Open classic Locker</a>'));
      const token=state.token,avatar=await currentAvatar();
      if(!signedIn(req)||token!==state.token)return send(res,401,loginForm('Sign in again.'));
      if(!avatar)return send(res,503,page('<h2>Avatar unavailable</h2><p>Your Bitmoji could not be loaded. No changes were made.</p><a href="/studio">Retry</a> · <a href="/">Open classic Locker</a>'));
      const view=studio.studioState(avatar,store,revision);
      const viewer=session(req);
      view.saved=!!viewer.studioSaved;
      delete viewer.studioSaved;
      return send(res,200,studio.html(view),{'Content-Security-Policy':studio.csp,'Referrer-Policy':'same-origin'});
    }
    if(req.method==='GET'&&path.startsWith('/ui/')&&Object.hasOwn(toolsByName,path.slice(4))){
      return send(res,200,toolsByName[path.slice(4)],{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'private, max-age=86400'});
    }
    if(req.method==='GET'&&extras.serve(path,res,send,esc,previewUrl))return;
    if(req.method==='POST'){
      const host=process.env.RAILWAY_PUBLIC_DOMAIN || req.headers.host;
      const source=req.headers.origin;
      if(!host || source!=='https://'+host || (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin')){
        return send(res,403,page('<p>Open Locker directly and try again.</p><a href="/">Reload</a>'));
      }
      if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers['content-type']||''))return send(res,415,'Unsupported form');
    }
    if(req.method==='GET' && path==='/gallery'){
      const options=Object.fromEntries(Object.entries(CATALOG).map(([style,groups])=>[style,
        Object.fromEntries(['hat','glasses','hair','hair_tone','pupil_tone','brow_tone','outfit'].filter(k=>groups[k]?.length).map(k=>[k,groups[k].slice(0,24)]))
      ]));
      const viewer='<section id="exhibit" class="workpage"><p>Open a complete collection link to view looks.</p></section><script type="application/json" id="remixOptions">'+JSON.stringify(options)+'</script>';
      return send(res,200,page(viewer,{gallery:true}),{'Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex'});
    }
    if(req.method==='GET' && path==='/security')return signedIn(req)?send(res,200,securityPage('',req)):send(res,401,loginForm('Sign in, then open the shield icon for Security.'));
    if (req.method === 'GET' && path === '/') {
      const auth=session(req);
      if(!auth)return send(res,200,loginForm());
      const id=new URLSearchParams(req.url.split('?')[1]).get('receipt');
      const result=auth.receipts?.find(r=>r.id===id&&r.until>Date.now());
      if(result)auth.receipts=auth.receipts.filter(r=>r!==result);
      return send(res,200,dashboard(result?.message||'',await currentAvatar(),result?.draft));
    }
    if(req.method==='GET'&&path==='/clothing'){
      if(!signedIn(req))return send(res,401,loginForm('Sign in to view clothing.'));
      return send(res,200,clothingPage(new URLSearchParams(req.url.split('?')[1])));
    }
    if(req.method==='GET' && ['/backups','/database'].includes(path)){
      if(!signedIn(req))return send(res,401,'');
      let data=path==='/backups'?archive.report():archive.database();
      if(path==='/database'){
        const verified=clothing.read();
        data=data.filter(r=>!clothing.keys.includes(r.key)||r.worn||verified[scanner.pair(r.key,r.id)]?.preview||verified[scanner.pair(r.key,r.id)]?.saved);
      }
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
        if (req.method === 'GET') return send(res,200,scanPage(store,path === '/results',query,'',path === '/results' && state.token ? await currentAvatar() : null));
        if (req.method !== 'POST' || path !== '/scanner') return send(res,405,page('<p>Method not allowed.</p>'));
        const params = await readForm(req,1000000);
        if(!guard(req,params))return send(res,403,page('<a href="/">Session changed. Reload Locker.</a>'));
        await scanner.run(params,store);
        checkClothing();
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
      return issue(req,res,studio.available&&state.token?'/studio':'/');
    }

    if (!signedIn(req)) return send(res, 401, loginForm('Please sign in.'));
    const form = await readForm(req,path==='/editions'?48000:10000);

    if(!guard(req,form))return send(res,403,page('<a href="/">Session changed. Reload Locker.</a>'));
    if(['/studio/apply','/studio/fit','/studio/photo'].includes(path)){
      const base=form.get('_base');
      if(!base||!state.token)return reply(409,{error:'Reload your connected avatar first.'});
      let delta;
      try{delta=studio.changes(form);}catch{return reply(400,{error:'Unsupported item or ID.'});}
      if(path==='/studio/apply'){
        if(form.get('reviewed')!=='yes'||!Object.keys(delta).length)return reply(400,{error:'Review the changes first.'});
        if(busy)return reply(409,{error:'A save is already in progress.'});
        busy=true;
        try{
          const patch=new URLSearchParams({_base:base,other:Object.entries(delta).map(([k,n])=>k+'='+n).join(' ')});
          const message=await applyChanges(patch);
          if(!message.startsWith('Bitmoji confirms'))return reply(409,{error:message});
          const viewer=session(req);
          if(viewer)viewer.studioSaved=true;
          return reply(200,{ok:true});
        }finally{busy=false;}
      }
      const token=state.token,avatar=await currentAvatar();
      if(!avatar||!signedIn(req)||state.token!==token||stale(form,avatar))return reply(409,{error:conflict});
      const values={...avatar.option_ids,...delta};
      if(path==='/studio/photo'){
        const rotation=Number(form.get('rotation'));
        if(!Number.isInteger(rotation)||rotation<0||rotation>7)return reply(400,{error:'Invalid rotation'});
        const u=new URL(previewUrl({...avatar,option_ids:studio.filter(values)}));
        u.searchParams.set('rotation',String(rotation));u.searchParams.set('scale','1');
        try{
          const image=await fetch(u,{signal:AbortSignal.timeout(15000),redirect:'error',credentials:'omit'});
          if(!image.ok||!image.headers.get('content-type')?.startsWith('image/png'))throw Error();
          const chunks=[];let size=0;
          for await(const part of image.body){size+=part.length;if(size>5000000)throw Error();chunks.push(part)}
          return send(res,200,Buffer.concat(chunks),{'Content-Type':'image/png'});
        }catch{return reply(502,{error:'Preview unavailable.'});}
      }
      const list=store.looks();
      if(list.length>=store.MAX_LOOKS)return reply(409,{error:'Saved fits are full. Manage them in classic Locker.'});
      const look={id:crypto.randomBytes(8).toString('hex'),key:avatar.gender+'-'+avatar.style,name:(form.get('name')||'').trim().slice(0,40)||'My fit',option_ids:studio.filter(values)};
      if(!store.saveLooks([...list,look]))return reply(503,{error:'Storage unavailable. Your fit was not saved.'});
      archive.audit('Saved a studio fit');
      return reply(200,{ok:true,id:look.id});
    }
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
    if(path==='/clothing'){
      clothing.tick(scanner,store,archive,true).catch(()=>console.error('Clothing check unavailable'));
      return send(res,303,'',{Location:'/clothing?check=1'});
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
        return receipt(req,res,message,'picker',message.startsWith('Bitmoji confirms')?undefined:form);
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
      if(stale(form,avatar))return receipt(req,res,conflict,'picker',form);
      let changes;
      try { changes = readChanges(form); } catch (e) { return send(res, 400, dashboard(`Error: ${e.message}`, avatar, form)); }
      const list = store.looks();
      if (list.length >= store.MAX_LOOKS) return send(res, 400, dashboard(`You can keep ${store.MAX_LOOKS} looks. Delete one first.`, avatar, form));
      const option_ids = Object.fromEntries(Object.entries({ ...avatar.option_ids, ...changes }).filter(([, v]) => Number.isInteger(v)));
      const name = (form.get('look_name') ?? '').trim().slice(0, 40) || `Look ${list.length + 1}`;
      list.push({ id: crypto.randomBytes(8).toString('hex'), name, key: `${avatar.gender}-${avatar.style}`, option_ids });
      const ok = store.saveLooks(list);
      if(ok){archive.audit('Saved a fit');return receipt(req,res,'Look saved: '+name+'.','looks',form);}
      return send(res,500,dashboard('Could not save the look: no storage volume.',avatar,form));
    }
    if (path === '/looks/delete') {
      const looks=store.looks(),next=looks.filter(l=>l.id!==form.get('id'));
      if(next.length===looks.length)return receipt(req,res,'Look already removed.','looks');
      return receipt(req,res,store.saveLooks(next)?'Look deleted.':'Could not delete this look. Check storage.','looks');
    }
    return send(res, 404, page('<p>Not found.</p>'));
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch(e => {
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
  try{clothing.collect(scanner.load(),store,archive.report().entries);}catch{console.error('Clothing index unavailable');}
  const checkClothing=clothing.schedule(server,scanner,store,archive);
  archive.schedule(server);
  server.once('close',scanner.monitor(store));
  server.listen(port, () => console.log(`Website listening on port ${port}`));
  return server;
}

module.exports = { startWeb };
