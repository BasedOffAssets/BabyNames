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
const clothing=require('./clothing');
const baseline = new Set();
for(const [k,refs] of Object.entries(require('./outfits').garmentRefs))
  for(const id of Object.keys(refs))baseline.add(pair(k,id));
for (const fields of Object.values(catalog)) add(baseline, fields);
function known(store) {
  const index = new Set(baseline);
  add(index, store.seen());
  for (const look of store.looks()) add(index, look.option_ids);
  if (fs.existsSync(dir)) {
    for (const name of fs.readdirSync(dir)) {
      if (/^finds-\d+-\d+\.json$/.test(name)) {
        const data = JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
        add(index,data);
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
      !state.rows.every(r => item(r.key) && valid(r.id) && ['Public','Import','Archive'].includes(r.source))) throw Error('bad data');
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
  function push(key,id,record) {
    if (typeof id === 'string' && /^\d+$/.test(id)) id = Number(id);
    if (item(key) && valid(id) && (!clothing.keys.includes(key)||clothing.valid(key,id))) {
      const row={key,id};
      for(const [field,value] of [['title',record?.outfit||record?.label||record?.title],['collection',record?.collection||record?.brand]]){
        if(typeof value==='string' && /^[\p{L}\p{N} _.'’&()-]{1,70}$/u.test(value))row[field]=value;
      }
      for(const k of ['limitedSource','unavailableSource','sourceURL']){
        const v=record?.[k];if(typeof v==='string'&&v.length<=300&&/^https:\/\/[^\s]+$/.test(v))row[k]=v;
      }
      if(row.unavailableSource&&/^20\d\d-\d\d-\d\d$/.test(record?.checked))row.checked=record.checked;
      if(typeof record?.colour==='string')row.colour=record.colour.slice(0,40);
      rows.push(row);
    }
    if (rows.length > 200000) throw new Notice('Too many entries. Split the input into smaller catalogues.');
  }
  function walk(obj, depth) {
    if (!obj || typeof obj !== 'object' || depth > 20) return;
    if (Array.isArray(obj)) {
      for (const value of obj) walk(value,depth+1);
      return;
    }
    // Whitelist garment fields only. No account or other appearance metadata.
    if(obj.option_ids||obj.optionIds||imported&&(depth<=1||obj.values)){
      const values=obj.option_ids||obj.optionIds||obj.values||obj;
      for(const k of clothing.keys){
        const n=values[k];
        if((typeof n==='number'||typeof n==='string'&&/^\d+$/.test(n))&&clothing.valid(k,+n))push(k,+n);
      }
    }
    if (clothing.keys.includes(obj.type)&&obj.optionId!=null)push(obj.type,obj.optionId);
    if (obj.category && obj.id != null && !obj.options && !obj.outfits) push(obj.category,obj.id,obj);
    const category = obj.key || obj.category || obj.trait || obj.name || obj.id;
    if (item(category) && Array.isArray(obj.options))
      for (const value of obj.options) push(category,value?.id ?? value?.value ?? value,value);
    for (const [name,values] of Object.entries(obj)) {
      const key = name === 'outfits' ? 'outfit' : name;
      if (Array.isArray(values) && (categories.has(key) || (imported && depth === 0 && item(key)))) {
        for (const value of values) {
          if (value?.outfits || value?.options) continue;
          push(key,value?.id ?? value?.value ?? value,value);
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
  cache = extract(await download(feed));
  return cache;
}
const feed = 'https://api.bitmoji.com/avatar-builder-v3/assets';
async function download(url) {
  let text = '';
  try {
    const res = await fetch(url,{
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
  return parse(text);
}
function parse(text) {
  try { return JSON.parse(text); }
  catch { throw new Notice('Invalid JSON. Check the catalogue format.'); }
}
function imported(text) {
  if (!/^category,id\s*$/im.test(text)) return extract(parse(text),true);
  const lines = text.split(/\r?\n/).filter(line=>line.trim());
  return lines.slice(1).map((line,i)=>{
    const [key,value,extra] = line.split(',').map(v=>v.trim());
    if (!item(key) || clothing.keys.includes(key)&&!clothing.valid(key,Number(value)) || !/^\d+$/.test(value) || !valid(Number(value)) || extra !== undefined)
      throw new Notice('Invalid category,id CSV on line '+(i+2));
    return {key,id:Number(value)};
  });
}
let lastArchive = 0;
async function archiveRows(year) {
  if (!/^20\d\d$/.test(year)) throw new Notice('Choose an archive year.');
  if (Date.now()-lastArchive < 30000) throw new Notice('Wait 30 seconds before another archive request.');
  lastArchive = Date.now();
  const result = await download('https://archive.org/wayback/available?url='+encodeURIComponent(feed)+'&timestamp='+year+'0701');
  const stamp = result.archived_snapshots?.closest?.timestamp;
  if (!/^\d{14}$/.test(stamp) || !stamp.startsWith(year)) throw new Notice('No matching snapshot returned for '+year+'. Try another year or import an archive.');
  const rows = extract(await download('https://web.archive.org/web/'+stamp+'id_/'+feed));
  return {stamp,rows};
}
function observe(state, rows, source, stamp, today) {
  state.history ||= {};
  if (source === 'Import') return;
  const date = stamp ? stamp.slice(0,4)+'-'+stamp.slice(4,6)+'-'+stamp.slice(6,8) : today;
  const present = new Set(rows.map(r=>pair(r.key,r.id)));
  const keys = new Set(rows.map(r=>r.key));
  // Retain the most recent twelve dates per source, independent of import filters.
  const groups=Object.create(null);
  for(const tag of present){
    const [key,id]=tag.split(':');
    (groups[key] ||= []).push(Number(id));
  }
  const editions=state.editions||[];
  const same=editions.filter(e=>e.source===source&&e.date!==date);
  same.push({source,date,groups});
  state.editions=editions.filter(e=>e.source!==source).concat(same.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12));
  for (const tag of present) {
    const h = state.history[tag] ||= {first:date,last:date};
    if (date < h.first) h.first = date;
    if (date > h.last) h.last = date;
    if (stamp) h.archive = date;
    else {
      if(h.missing && (h.live || h.archive<h.missing))h.returned=today;
      if(!h.live)h.firstLive=today;
      h.live = today; delete h.missing;
    }
  }
  if (!stamp) {
    state.checked = today;
    for (const [tag,h] of Object.entries(state.history)) {
      if (!present.has(tag) && keys.has(tag.split(':')[0])) h.missing ||= today;
    }
    state.coverage = [...keys];
  } else if (state.checked) {
    for (const tag of present) {
      const h = state.history[tag];
      if (!h.live && state.coverage?.includes(tag.split(':')[0])) h.missing ||= state.checked;
    }
  }
}
function wardrobe() {
  const byKey = Object.create(null);
  for (const row of load().rows) {
    if (!categories.has(row.key)||clothing.keys.includes(row.key)) continue;
    (byKey[row.key] ||= []).push(row.id);
  }
  for (const ids of Object.values(byKey)) ids.reverse();
  return byKey;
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
    const source = input ? 'Import' : form.get('year') ? 'Archive' : 'Public';
    const snapshot = source === 'Archive' ? await archiveRows(form.get('year')) : null;
    const records = input ? imported(input) : snapshot?.rows || await publicRows();
    const candidates = records.filter(r=>categories.has(r.key) && item(r.key));
    if (!candidates.length) throw new Notice('No supported item categories found.');
    const index = known(store), state = load();
    const today = new Date().toISOString().slice(0,10);
    observe(state,candidates,source,snapshot?.stamp,today);
    if (source === 'Public' && !filter && Number(from)<=1 && !form.get('to')) state.fullScan = today;
    for (const r of state.rows) index.add(pair(r.key,r.id));
    let matched = 0, added = 0;
    const counts = new Map();
    const covered = new Set();
    for (const {key,id,title,collection,...evidence} of candidates) {
      covered.add(key);
      if ((filter && filter !== key) || id < Number(from) || id > Number(to)) continue;
      matched++;
      const tag = pair(key,id);
      if(title||collection||Object.keys(evidence).length){
        state.details ||= {};
        const info=state.details[tag] ||= {};
        if(title)info.title=title;
        if(collection)info.collection=collection;
        Object.assign(info,evidence);
      }
      if (index.has(tag)) continue;
      index.add(tag);
      state.rows.push({key,id,source,added:today});
      added++;
      counts.set(key,(counts.get(key)||0)+1);
    }
    if (state.rows.length > 100000) throw new Notice('Results exceed 100,000 items. Narrow the range.');
    const summary = source+(snapshot?' '+snapshot.stamp:'')+' · '+(filter||'all')+' · '+from+'–'+(form.get('to')||'end')+
      ' · '+candidates.length+' read · '+(records.length-candidates.length)+' unsupported · '+covered.size+' categories · '+matched+' in range · '+(matched-added)+' duplicates · '+added+
      ' new · '+(Date.now()-started)+' ms';
    if (filter && !covered.has(filter)) throw new Notice('The source has no recognised records in this category. Try another list.');
    state.runs = [{time:Date.now(),source,added,matched,duplicates:matched-added,ms:Date.now()-started,counts:Object.fromEntries(counts)},...(state.runs||[])].slice(0,40);
    state.logs.unshift(new Date().toISOString()+' · '+summary+' '+[...counts].slice(0,50).map(([k,v])=>k+' +'+v).join(' '));
    state.logs.length = Math.min(20,state.logs.length);
    save(state);
    return summary;
  } finally { busy = false; }
}
function monitor(store) {
  const tick = async () => {
    for (const archive of [false,true]) {
      try {
        const state = load();
        if (state.paused) return;
        if (archive && Date.now()-(state.archiveAttempt||0) < 7*86400000) continue;
        if (!archive && state.fullScan === new Date().toISOString().slice(0,10)) continue;
        const params = new URLSearchParams({from:'1'});
        if (archive) {
          const year = state.nextYear || new Date().getUTCFullYear()-1;
          params.set('year',String(year));
          state.archiveAttempt = Date.now();
          state.nextYear = year > 2018 ? year-1 : new Date().getUTCFullYear()-1;
          save(state);
        }
        await run(params,store);
      } catch (err) {
        const message = (archive?'Archive':'Public')+' monitor · '+(err instanceof Notice?err.message:'Storage error');
        console.error(message);
        try {
          const state = load();
          state.logs = [new Date().toISOString()+' · '+message,...state.logs].slice(0,20);
          save(state);
        } catch { /* Leave damaged files untouched. */ }
      }
    }
  };
  const first = setTimeout(tick,60000);
  const timer = setInterval(tick,6*3600000);
  first.unref(); timer.unref();
  return () => {clearTimeout(first);clearInterval(timer);};
}
module.exports = {save,monitor,wardrobe,observe,run,known,load,Notice,item,pair,categories,extract};
