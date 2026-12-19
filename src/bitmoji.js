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
function apiError(message, status, headers) {
  const e = new Error(message);
  e.status = status;
  if(status===429){
    const retry=headers?.get?.("retry-after");
    const until=retry&&/^\d+$/.test(retry)?Date.now()+Number(retry)*1000:Date.parse(retry);
    if(Number.isSafeInteger(until))e.retryAt=until;
  }
  e.auth = status === 401 || status === 403;
  return e;
}

// Find {gender, style, option_ids} anywhere in the GET /avatar response.
function findAvatar(node, parent = {}) {
  if (!node || typeof node !== 'object') return null;
  if (node.option_ids && typeof node.option_ids === 'object') {
    return { gender: node.gender ?? parent.gender, style: node.style ?? parent.style, option_ids: node.option_ids };
  }
  if (typeof (node.hat ?? node.bottom ?? node.top) === 'number') {
    return { gender: parent.gender, style: parent.style, option_ids: node };
  }
  for (const v of Object.values(node)) {
    const found = findAvatar(v, { gender: node.gender ?? parent.gender, style: node.style ?? parent.style });
    if (found) return found;
  }
  return null;
}

// Read your current avatar and return a save-ready payload.
async function fetchAvatar(token) {
  const res = await fetch(API, { redirect:'error', signal:AbortSignal.timeout(12000), headers: headers(token) });
  if (!res.ok) throw apiError(`Bitmoji returned ${res.status} when reading your avatar.`, res.status, res.headers);
  let json;
  try { json = await res.json(); } catch { throw new Error('Bitmoji sent back something that is not JSON.'); }
  const found = findAvatar(json);
  if (!found) throw new Error(`Could not find your item IDs in Bitmoji's reply.`);
  return { gender: Number(found.gender ?? 1), style: Number(found.style ?? 5), mode: 'edit', option_ids: { ...found.option_ids } };
}

async function saveAvatar(payload, token) {
  const res = await fetch(API, {
    method: 'POST', redirect:'error', signal:AbortSignal.timeout(12000),
    headers: { ...headers(token), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  if (!res.ok) {
    const error=apiError(`Bitmoji returned ${res.status}`,res.status,res.headers);
    if([400,402,403,409,422].includes(res.status))
      error.purchase=require("./paid").purchase(text,payload.option_ids);
    throw error;
  }
  try { return JSON.parse(text); } catch { return {}; }
}

module.exports = { findAvatar, fetchAvatar, saveAvatar };
