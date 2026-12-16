// Keeps the encrypted account connection on disk so they survive restarts.
// Point DATA_DIR at a persistent volume (Railway: mount one at /data).
const fs = require('fs');
const path = require('path');

const dir = process.env.DATA_DIR || '/data';
const file = path.join(dir, 'state.json');
const historyFile = path.join(dir, 'token-history.json');

const sec=require('./security');
function load() {
  let saved;
  try { saved=JSON.parse(fs.readFileSync(file,'utf8')); }
  catch(e){if(e.code==='ENOENT')return {};throw e;}
  if(saved.box){
    const data=sec.unseal(saved,'settings');
    if(Object.keys(data).every(k=>k==='token'))return data;
    saved=data;
  }
  saved={token:saved.token??null};
  // Upgrade legacy data only after successful authenticated encryption.
  sec.atomic(file,sec.seal(saved,'settings'));
  return saved;
}
function save(state) {
  try { sec.atomic(file,sec.seal(state,'settings'));return true; }
  catch {console.error('Could not persist encrypted settings.');return false;}
}

const fingerprint = token => sec.digest(token).toString('hex').slice(0,24);
// Logs contain irreversible fingerprints only.
const MAX_TOKENS = 30;

function history() {
  let rows;
  try {rows=JSON.parse(fs.readFileSync(historyFile,'utf8'));}
  catch(e){if(e.code==='ENOENT')return [];throw e;}
  if(rows.some(r=>Object.hasOwn(r,'token'))){
    rows=rows.map(({token,fp,addedAt,lastOkAt,rejectedAt,status})=>({fp:token?fingerprint(token):fp,addedAt,lastOkAt,rejectedAt,status}));
    sec.atomic(historyFile,rows);
  }
  return rows;
}

// event: 'added' | 'ok' | 'rejected'; status is the HTTP code for 'rejected'.
// Returns true the first time a token is seen working.
function logToken(token, event, status, now = Date.now()) {
  if (!token) return false;
  const list = history();
  let entry = list.find(e => e.fp === fingerprint(token) && !e.rejectedAt);
  if (!entry) {
    entry = { fp:fingerprint(token), addedAt: now };
    list.push(entry);
  }
  const firstOk = event === 'ok' && !entry.lastOkAt;
  if (event === 'ok') entry.lastOkAt = now;
  if (event === 'rejected') { entry.rejectedAt = now; entry.status = status; }
  try {
    fs.mkdirSync(dir, { recursive: true });
    sec.atomic(historyFile,list.slice(-MAX_TOKENS));
  } catch (e) {
    console.error(`Could not save token history (${e.code || e.message}).`);
  }
  return firstOk;
}

// Item IDs seen on your own avatar, per category, so they can be offered again.
const seenFile = () => path.join(require('./profiles').directory(), 'seen-ids.json');

function privateData(file,purpose,empty){
  let data;
  try{data=JSON.parse(fs.readFileSync(file,'utf8'));}
  catch(e){if(e.code==='ENOENT')return empty;throw e;}
  if(data?.box)return sec.unseal(data,purpose);
  if(!data||typeof data!=='object'||Array.isArray(data)!==Array.isArray(empty))throw Error('Unexpected wardrobe file');
  sec.atomic(file,sec.seal(data,purpose));
  return data;
}
function seen() {
  return privateData(seenFile(),'seen-ids',{});
}

function addSeen(optionIds) {
  const all = seen();
  let changed = false;
  for (const [key, id] of Object.entries(optionIds)) {
    if (!Number.isInteger(id) || all[key]?.includes(id)) continue;
    all[key] = [...(all[key] ?? []), id].slice(-200);
    changed = true;
  }
  if (!changed) return;
  try {
    fs.mkdirSync(dir, { recursive: true });
    sec.atomic(seenFile(),sec.seal(all,'seen-ids'));
  } catch (e) {
    console.error(`Could not save seen IDs (${e.code || e.message}).`);
  }
}

// Saved looks: a name plus the item IDs that make up the outfit.
const looksFile = () => path.join(require('./profiles').directory(), 'looks.json');
const MAX_LOOKS = 24;

function looks() {
  return privateData(looksFile(),'saved-looks',[]);
}

function saveLooks(list) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    sec.atomic(looksFile(),sec.seal(list,'saved-looks'));
    return true;
  } catch (e) {
    console.error(`Could not save looks (${e.code || e.message}).`);
    return false;
  }
}

module.exports = { load, save, history, logToken, seen, addSeen, looks, saveLooks, MAX_LOOKS };
