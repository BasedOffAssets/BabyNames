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

// Errors from a 401/403 are flagged so the bot can forget the dead token.
function apiError(message, status) {
  const e = new Error(message);
  e.status = status;
  e.auth = status === 401 || status === 403;
  return e;
}

// "hat_tone1=123 hair_tone=456" -> { hat_tone1: 123, hair_tone: 456 }
function parseChanges(text) {
  const changes = {};
  for (const part of text.split(/[\s,&]+/).filter(Boolean)) {
    const m = part.match(/^([a-z_0-9]+)=(-1|\d+)$/i);
    if (!m) throw new Error(`Bad entry "${part}". Use key=number, e.g. hat_tone1=123`);
    changes[m[1].toLowerCase()] = Number(m[2]);
  }
  return changes;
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
  if (!res.ok) throw apiError(`Bitmoji returned ${res.status} when reading your avatar.`, res.status);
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
  if (!res.ok) throw apiError(`Bitmoji returned ${res.status}`, res.status);
  try { return JSON.parse(text); } catch { return {}; }
}

module.exports = { parseChanges, findAvatar, fetchAvatar, saveAvatar };
