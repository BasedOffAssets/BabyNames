// Swap parameters in a Bitmoji avatar-builder URL.
// Plain keys (hat, top, hair...) are item IDs; keys ending in _toneN are colours.
const HOST = 'sdk.bitmoji.com';

function parseChanges(text) {
  const changes = {};
  for (const part of text.split(/[\s,&]+/).filter(Boolean)) {
    const m = part.match(/^([a-z_0-9]+)=(\d+)$/i);
    if (!m) throw new Error(`Bad change "${part}". Use key=number, e.g. hat=1234`);
    changes[m[1].toLowerCase()] = m[2];
  }
  if (!Object.keys(changes).length) throw new Error('No changes given.');
  return changes;
}

function applyChanges(urlString, changes) {
  let url;
  try { url = new URL(urlString); } catch { throw new Error('That is not a valid URL.'); }
  if (url.hostname !== HOST) throw new Error(`URL must be a ${HOST} link.`);
  for (const [k, v] of Object.entries(changes)) url.searchParams.set(k, v);
  return url.toString();
}

const NON_OPTION = new Set(['gender', 'style', 'flow_mode', 'client']);
const SAVE_URL = 'https://us-east-1-bitmoji.api.snapchat.com/api/avatar-builder-v3/avatar';

// Turn a builder URL into the JSON body the Bitmoji editor posts on Save.
function buildPayload(urlString) {
  const url = new URL(urlString);
  const option_ids = {};
  for (const [k, v] of url.searchParams) {
    if (NON_OPTION.has(k)) continue;
    if (!/^\d+$/.test(v)) throw new Error(`Value for ${k} is not a number.`);
    option_ids[k] = Number(v);
  }
  return {
    gender: Number(url.searchParams.get('gender') ?? 1),
    style: Number(url.searchParams.get('style') ?? 5),
    mode: 'edit',
    option_ids,
  };
}

async function saveAvatar(payload, token) {
  const res = await fetch(SAVE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/plain, */*',
      'Bitmoji-Token': token,
      Origin: 'https://www.bitmoji.com',
      Referer: 'https://www.bitmoji.com/',
    },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Bitmoji returned ${res.status}${res.status === 401 || res.status === 403 ? ' (token expired? log in again and update BITMOJI_TOKEN)' : ''}: ${text.slice(0, 200)}`);
  return text;
}

// Find {gender, style, option_ids} anywhere in the GET /avatar response.
function findAvatar(node, parent = {}) {
  if (!node || typeof node !== 'object') return null;
  if (node.option_ids && typeof node.option_ids === 'object') {
    return { gender: node.gender ?? parent.gender, style: node.style ?? parent.style, option_ids: node.option_ids };
  }
  if (('hat' in node || 'bottom' in node || 'top' in node) && typeof (node.hat ?? node.bottom ?? node.top) === 'number') {
    return { gender: parent.gender, style: parent.style, option_ids: node };
  }
  for (const v of Object.values(node)) {
    const f = findAvatar(v, { gender: node.gender ?? parent.gender, style: node.style ?? parent.style });
    if (f) return f;
  }
  return null;
}

// Read the current avatar from Bitmoji and return a save-ready payload.
async function fetchAvatar(token) {
  const res = await fetch(SAVE_URL, {
    headers: {
      Accept: 'application/json, text/plain, */*',
      'Bitmoji-Token': token,
      Origin: 'https://www.bitmoji.com',
      Referer: 'https://www.bitmoji.com/',
    },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Bitmoji returned ${res.status} when reading your avatar${res.status === 401 || res.status === 403 ? ' (token expired? run /bitmoji-setup with a fresh one)' : ''}.`);
  let json;
  try { json = JSON.parse(text); } catch { throw new Error('Bitmoji sent back something that is not JSON.'); }
  const found = findAvatar(json);
  if (!found) throw new Error(`Could not find your item IDs in Bitmoji's reply (top-level keys: ${Object.keys(json).join(', ')}).`);
  return { gender: Number(found.gender ?? 1), style: Number(found.style ?? 5), mode: 'edit', option_ids: { ...found.option_ids } };
}

module.exports = { parseChanges, applyChanges, buildPayload, saveAvatar, fetchAvatar, findAvatar };
