'use strict';
const fs = require('node:fs');
const path = require('node:path');
const catalog = require('./catalog.json');
const dir = process.env.DATA_DIR || '/data';
const file = path.join(dir, 'scan-results.json');
const categories = new Set(['hat','hair','glasses','top','bottom','footwear','outerwear','sock','outfit','earring','necklace','bag','watch','bracelet','belt','ring','headwear','accessory']);
for (const fields of Object.values(catalog)) for (const key of Object.keys(fields)) categories.add(key);
const item = k => typeof k === 'string' && /^[a-z][a-z0-9_]{0,39}$/.test(k) &&
  !/_tone\d*$/.test(k) && !['scale','gender','style','rotation','face_proportion','eye_spacing','eye_size'].includes(k);
const valid = id => Number.isSafeInteger(id) && id >= 0;
const pair = (key,id) => key + ':' + id;
function add(index, fields) {
  for (const [key,values] of Object.entries(fields)) {
    for (const id of [].concat(values)) if (valid(id)) index.add(pair(key,id));
  }
}
const baseline = new Set();
for (const fields of Object.values(catalog)) add(baseline, fields);
function known(store) {
  const index = new Set(baseline);
  add(index, store.seen());
  for (const look of store.looks()) add(index, look.option_ids);
  if (fs.existsSync(dir)) {
    for (const name of fs.readdirSync(dir)) {
      if (/^finds-\d+-\d+\.json$/.test(name) || name === 'seen-ids.json' || name === 'looks.json') {
        const data = JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
        if (name === 'looks.json') for (const look of data) add(index,look.option_ids);
        else add(index,data);
      }
    }
  }
  return index;
}
class Notice extends Error {}
function load() {
  if (!fs.existsSync(file)) return {rows:[],logs:[]};
  const state = JSON.parse(fs.readFileSync(file,'utf8'));
  if (!Array.isArray(state.logs) || !Array.isArray(state.rows) ||
      !state.rows.every(r => item(r.key) && valid(r.id) && ['Public','Import'].includes(r.source))) throw Error('bad data');
  return state;
}
function save(state) {
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(file+'.tmp',JSON.stringify(state),{mode:0o600});
  fs.renameSync(file+'.tmp',file);
}

// Only inspect documented item containers. Never treat arbitrary metadata IDs as items.
function extract(data, imported=false) {
  const rows = [];
  function push(key,id) {
    if (typeof id === 'string' && /^\d+$/.test(id)) id = Number(id);
    if (item(key) && valid(id)) rows.push({key,id});
    if (rows.length > 200000) throw new Notice('Too many entries. Split the input into smaller catalogues.');
  }
  function walk(obj, depth) {
    if (!obj || typeof obj !== 'object' || depth > 20) return;
    if (Array.isArray(obj)) {
      for (const value of obj) walk(value,depth+1);
      return;
    }
    if (obj.category && obj.id != null && !obj.options && !obj.outfits) push(obj.category,obj.id);
    const category = obj.key || obj.category || obj.trait || obj.name || obj.id;
    if (item(category) && Array.isArray(obj.options))
      for (const value of obj.options) push(category,value?.id ?? value?.value ?? value);
    for (const [name,values] of Object.entries(obj)) {
      const key = name === 'outfits' ? 'outfit' : name;
      if (Array.isArray(values) && (categories.has(key) || (imported && depth === 0 && item(key)))) {
        for (const value of values) {
          if (value?.outfits || value?.options) continue;
          push(key,value?.id ?? value?.value ?? value);
        }
      }
      walk(values,depth+1);
    }
  }
  walk(data,0);
  if (!rows.length) throw new Notice('No recognised item records. Check the source format or paste a category map.');
  return rows;
}
let cache, lastAttempt = 0;
async function publicRows() {
  if (cache && Date.now()-lastAttempt < 900000) return cache;
  if (Date.now()-lastAttempt < 30000) throw new Notice('Wait 30 seconds before retrying the public source.');
  lastAttempt = Date.now();
  cache = null;
  let text = '';
  try {
    const res = await fetch('https://api.bitmoji.com/avatar-builder-v3/assets',{
      signal:AbortSignal.timeout(15000),redirect:'error',credentials:'omit'
    });
    if (!res.ok) throw new Notice('Public catalogue returned HTTP ' + res.status + '. Try importing JSON.');
    const decoder = new TextDecoder();
    for await (const chunk of res.body) {
      text += decoder.decode(chunk,{stream:true});
      if (text.length > 16000000) throw new Notice('Public catalogue exceeds the size limit.');
    }
    text += decoder.decode();
  } catch (err) {
    if (err instanceof Notice) throw err;
    throw new Notice('Public catalogue unavailable or timed out. Try importing JSON.');
  }
  cache = extract(parse(text));
  return cache;
}
function parse(text) {
  try { return JSON.parse(text); }
  catch { throw new Notice('Invalid JSON. Check the catalogue format.'); }
}
let busy = false;
async function run(form,store) {
  if (busy) throw new Notice('Another scan is in progress. Check results shortly.');
  busy = true;
  const started = Date.now();
  try {
    const from = form.get('from'), to = form.get('to') || String(Number.MAX_SAFE_INTEGER);
    if (![from,to].every(n => /^\d+$/.test(n) && valid(Number(n))) || Number(from)>Number(to))
      throw new Notice('Use whole IDs from 0 upwards. End must be at least Start.');
    const filter = form.get('category') || '';
    if (filter && !item(filter)) throw new Notice('Invalid category.');
    const input = (form.get('json') || '').trim();
    const source = input ? 'Import' : 'Public';
    const candidates = input ? extract(parse(input),true) : await publicRows();
    const index = known(store), state = load();
    state.rows = state.rows.filter(r => !index.has(pair(r.key,r.id)));
    for (const r of state.rows) index.add(pair(r.key,r.id));
    let matched = 0, added = 0;
    const counts = new Map();
    const covered = new Set();
    for (const {key,id} of candidates) {
      covered.add(key);
      if ((filter && filter !== key) || id < Number(from) || id > Number(to)) continue;
      matched++;
      const tag = pair(key,id);
      if (index.has(tag)) continue;
      index.add(tag);
      state.rows.push({key,id,source});
      added++;
      counts.set(key,(counts.get(key)||0)+1);
    }
    if (state.rows.length > 100000) throw new Notice('Results exceed 100,000 items. Narrow the range.');
    const summary = source+' · '+(filter||'all')+' · '+from+'–'+(form.get('to')||'end')+
      ' · '+candidates.length+' read across '+covered.size+' categories · '+matched+' in range · '+(matched-added)+' duplicates · '+added+
      ' new · '+(Date.now()-started)+' ms';
    if (filter && !covered.has(filter)) throw new Notice('The source has no recognised records in this category. Try another list.');
    state.logs.unshift(new Date().toISOString()+' · '+summary+' '+[...counts].slice(0,50).map(([k,v])=>k+' +'+v).join(' '));
    state.logs.length = Math.min(20,state.logs.length);
    save(state);
    return summary;
  } finally { busy = false; }
}
module.exports = {run,known,load,Notice,item,pair,categories,extract};
