// Talks to Bitmoji's avatar-builder API using your Bitmoji-Token.
const API = 'https://us-east-1-bitmoji.api.snapchat.com/api/avatar-builder-v3/avatar';

// Same headers the bitmoji.com editor sends, so the request looks like a normal browser save.
const headers = token => ({
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-GB,en;q=0.8',
  'Bitmoji-Token': token,
  Origin: 'https://www.bitmoji.com',
  Referer: 'https://www.bitmoji.com/',
  'Sec-Fetch-Dest': 'empty',
  'Sec-Fetch-Mode': 'cors',
  'Sec-Fetch-Site': 'cross-site',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36',
});

// Errors from a 401/403 are flagged so Locker can forget the dead token.
function apiError(message, status) {
  const e = new Error(message);
  e.status = status;
  e.auth = status === 401 || status === 403;
  return e;
}


// Only read explicit selfie fields on the active avatar and its parent.
// Keep the profile response out of save payloads and wardrobe snapshots.
const profiles = new WeakMap();
function profileSelfie(avatar) { return profiles.get(avatar) || null; }
function readSelfie(node) {
  if (!node || typeof node !== 'object') return null;
  const s = node.current_selfie ?? node.currentSelfie ?? node.selfie;
  const id = node.current_selfie_id ?? node.currentSelfieId ?? node.selfie_id ?? node.selfieId ?? s?.id ?? s;
  const url = node.selfie_url ?? node.selfieUrl ?? s?.url ?? s;
  const result = {};
  if (['string','number'].includes(typeof id) && /^[1-9]\d{0,14}$/.test(String(id))) result.id = String(id);
  if (typeof url === 'string' && /^https:\/\/preview\.bitmoji\.com\/[a-zA-Z0-9_./-]{1,512}$/.test(url) && !url.includes('..')) result.url = url;
  return result.id || result.url ? result : null;
}

// Find {gender, style, option_ids} anywhere in the GET /avatar response.
function findAvatar(node, parent = {}, capture) {
  if (!node || typeof node !== 'object') return null;
  if (node.option_ids && typeof node.option_ids === 'object') {
    capture?.(readSelfie(node) || readSelfie(node.option_ids) || parent.selfie);
    return { gender: node.gender ?? parent.gender, style: node.style ?? parent.style, option_ids: node.option_ids };
  }
  if (typeof (node.hat ?? node.bottom ?? node.top) === 'number') {
    capture?.(readSelfie(node) || parent.selfie);
    return { gender: parent.gender, style: parent.style, option_ids: node };
  }
  for (const v of Object.values(node)) {
    const found = findAvatar(v, { gender: node.gender ?? parent.gender, style: node.style ?? parent.style, selfie: readSelfie(node) ?? parent.selfie }, capture);
    if (found) return found;
  }
  return null;
}

// Read your current avatar and return a save-ready payload.
async function fetchAvatar(token) {
  const res = await fetch(API, { redirect:'error', signal:AbortSignal.timeout(12000), headers: headers(token) });
  if (!res.ok) throw apiError(`Bitmoji returned ${res.status} when reading your avatar.`, res.status);
  let json;
  try { json = await res.json(); } catch { throw new Error('Bitmoji sent back something that is not JSON.'); }
  let selfie;
  const found = findAvatar(json, {}, value => { selfie = value; });
  if (!found) throw new Error(`Could not find your item IDs in Bitmoji's reply.`);
  const avatar = { gender: Number(found.gender ?? 1), style: Number(found.style ?? 5), mode: 'edit', option_ids: { ...found.option_ids } };
  if (selfie) profiles.set(avatar, selfie);
  return avatar;
}

async function saveAvatar(payload, token) {
  const res = await fetch(API, {
    method: 'POST', redirect:'error', signal:AbortSignal.timeout(12000),
    headers: { ...headers(token), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  if (!res.ok) throw apiError(`Bitmoji returned ${res.status}`, res.status);
  try { return JSON.parse(text); } catch { return {}; }
}

module.exports = { findAvatar, fetchAvatar, saveAvatar, profileSelfie };
