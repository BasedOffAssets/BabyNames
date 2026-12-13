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

module.exports = { parseChanges, applyChanges };
