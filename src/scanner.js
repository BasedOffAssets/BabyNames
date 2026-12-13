// Tries a range of IDs for one item and records which ones Bitmoji keeps.
const MAX_IDS = 50;
const RECHECK_MS = 1000; // only when a save doesn't show up straight away
const MAX_ERRORS_IN_A_ROW = 3;

const wait = ms => new Promise(r => setTimeout(r, ms));
const mustStop = e => e.auth || e.status === 429;

// api: { fetchAvatar, saveAvatar }. store: { record, setPending, getPending }.
async function scan({ api, store, token, item, from, to, onProgress = async () => {}, shouldStop = () => false, sleep = wait }) {
  const set = async (base, value) => {
    await api.saveAvatar({ ...base, option_ids: { ...base.option_ids, [item]: value } }, token);
    const read = async () => (await api.fetchAvatar(token)).option_ids[item];
    const got = await read();
    if (got === value) return got;
    await sleep(RECHECK_MS);
    return read();
  };

  const original = await api.fetchAvatar(token);
  const before = original.option_ids[item];
  if (before === undefined) throw new Error(`Your avatar has no ${item} right now, so it could not be put back afterwards. Put one on first.`);
  // Written first, so a restart mid-scan can still be undone next time.
  if (!store.setPending({ item, value: before })) throw new Error('No storage volume, so scan results cannot be saved.');

  const counts = { accepted: 0, rejected: 0, unknown: 0 };
  let tested = 0, errors = 0, stopped = null, authError = false;

  for (let id = from; id <= to && !stopped; id++) {
    if (shouldStop()) { stopped = 'You stopped it.'; break; }
    let status;
    try {
      status = (await set(original, id)) === id ? 'accepted' : 'rejected';
      errors = 0;
    } catch (e) {
      if (mustStop(e)) {
        authError = e.auth;
        stopped = e.auth ? 'Bitmoji rejected your token.' : 'Bitmoji said too many requests. Leave it alone for a while.';
        break;
      }
      // A 4xx is Bitmoji refusing this ID; anything else tells us nothing about it.
      const refused = e.status >= 400 && e.status < 500;
      status = refused ? 'rejected' : 'unknown';
      errors = refused ? 0 : errors + 1;
      if (errors >= MAX_ERRORS_IN_A_ROW) stopped = `${errors} errors in a row (${e.message}).`;
    }
    store.record(item, id, status);
    counts[status]++;
    tested++;
    await onProgress({ tested, total: to - from + 1, counts });
  }

  // Put the original back. No more requests if Bitmoji told us to stop.
  let restored = false;
  if (!stopped?.startsWith('Bitmoji')) {
    try { restored = (await set(original, before)) === before; } catch (e) { authError ||= !!e.auth; }
  }
  if (restored) store.setPending(null);
  return { tested, counts, stopped, restored, before, authError };
}

// Undo a scan that could not put the item back (restart, rate limit, dead token).
async function restorePending({ api, store, token, sleep = wait }) {
  const pending = store.getPending();
  if (!pending) return;
  const avatar = await api.fetchAvatar(token);
  avatar.option_ids[pending.item] = pending.value;
  await api.saveAvatar(avatar, token);
  await sleep(RECHECK_MS);
  if ((await api.fetchAvatar(token)).option_ids[pending.item] !== pending.value) {
    throw new Error(`Could not put your ${pending.item} back to ${pending.value}. Set it with /bitmoji-save, then scan again.`);
  }
  store.setPending(null);
}

// [1,2,3,7] -> "1-3, 7"
function ranges(ids) {
  const out = [];
  for (const id of [...ids].sort((a, b) => a - b)) {
    const last = out[out.length - 1];
    if (last && id === last[1] + 1) last[1] = id;
    else out.push([id, id]);
  }
  return out.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(', ');
}

function formatResults(item, results) {
  const entries = Object.entries(results);
  if (!entries.length) return `No results for ${item} yet. Run /bitmoji-scan.`;
  const lines = ['accepted', 'rejected', 'unknown'].map(status => {
    const ids = entries.filter(([, s]) => s === status).map(([id]) => Number(id));
    const text = ids.length ? ranges(ids) : 'none';
    return `**${status}** (${ids.length}): ${text.length > 550 ? `${text.slice(0, 550)}...` : text}`;
  });
  return `Results for ${item}:\n${lines.join('\n')}\n"accepted" means Bitmoji stored the ID, not that it shows in Snapchat.`;
}

module.exports = { scan, restorePending, formatResults, ranges, MAX_IDS };
