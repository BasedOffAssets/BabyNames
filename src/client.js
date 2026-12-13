(() => {
  const img = document.getElementById('avatar'), form = document.getElementById('items');
  if (!img || !form) return;
  const FIXED = ['scale', 'gender', 'style', 'rotation'];
  const ID = /^(-1|[0-9]+)$/;
  const saved = img.src, title = document.getElementById('look-title'), hint = document.getElementById('look-hint');

  // What is typed in the form, as { category: id }.
  const typed = () => {
    const pairs = [...form.querySelectorAll('input[type=number]')].map(i => [i.name, i.value.trim()]);
    for (const part of form.elements.other.value.split(/[\s,&]+/)) pairs.push(part.toLowerCase().split('='));
    return Object.fromEntries(pairs.filter(([k, v]) => k && !FIXED.includes(k) && ID.test(v ?? '')));
  };
  const lookWith = changes => {
    const url = new URL(saved);
    for (const [k, v] of Object.entries(changes)) url.searchParams.set(k, v);
    return url;
  };
  let timer;
  const update = () => {
    const changes = typed(), changed = Object.keys(changes).length > 0;
    const url = lookWith(changes).href;
    title.textContent = changed ? 'Preview' : 'Your Bitmoji now';
    hint.textContent = changed ? 'Not saved yet.' : '';
    if (img.src !== url) img.src = url;
  };
  form.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(update, 400); });
  img.addEventListener('error', () => { hint.textContent = 'No picture for that combination. Try another ID.'; });
  img.addEventListener('load', () => { if (hint.textContent.startsWith('No picture')) hint.textContent = img.src === saved ? '' : 'Not saved yet.'; });

  const dataTag = document.getElementById('catalog');
  if (!dataTag) return;
  const { known, confirmed, current } = JSON.parse(dataTag.textContent);
  const $ = id => document.getElementById(id);
  const PAGE = 24;
  const HEAD = /^(hair|hat|glasses|beard|brow|eye|ear|nose|mouth|jaw|face|cheek|lipstick|blush|pupil|skin)/;
  const label = k => k[0].toUpperCase() + k.slice(1).replace(/_/g, ' ');
  // Categories with a list of IDs first, then the ones that can only be explored by number.
  const clothes = ['top', 'bottom', 'footwear', 'outerwear', 'sock', ...Object.keys(current)];
  const listed = Object.keys(known);
  const explore = [...new Set(clothes)].filter(k => k in current && !listed.includes(k) && !k.endsWith('_tone'));
  for (const k of [...listed, ...explore]) {
    $('category').add(new Option(label(k) + (listed.includes(k) ? ` (${known[k].length})` : ' (explore)'), k));
  }
  let page = 0;

  const choose = (key, id) => {
    const input = form.querySelector(`input[name="${key}"]`);
    if (input) input.value = id;
    else {
      const rest = form.elements.other.value.split(/[\s,&]+/).filter(p => p && !p.toLowerCase().startsWith(key + '='));
      form.elements.other.value = [...rest, `${key}=${id}`].join(' ');
    }
    update();
  };

  const show = () => {
    const key = $('category').value, list = known[key];
    const tone = key.endsWith('_tone');
    $('range').hidden = !!list;
    const first = Math.max(0, parseInt($('start').value, 10) || 0);
    const mine = confirmed[key] ?? [];
    const ids = list
      ? [...new Set([...mine, ...list])].slice(page * PAGE, (page + 1) * PAGE)
      : [...new Set([...(page === 0 ? mine : []), ...Array.from({ length: PAGE }, (_, i) => first + page * PAGE + i)])];
    const total = list ? new Set([...mine, ...list]).size : Infinity;
    $('prev').disabled = page === 0;
    $('next').disabled = (page + 1) * PAGE >= total;
    let failed = 0;
    const base = list ? 'From a public list. "✓" means you have worn it.' : 'No public list for this one. These are just numbers in order; some may not be real items. "✓" means you have worn it.';
    $('picker-info').textContent = base;
    $('tiles').replaceChildren(...ids.map(id => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      let pic;
      if (tone) {
        pic = document.createElement('span');
        pic.className = 'swatch';
        pic.style.background = id < 0 ? 'transparent' : '#' + (id & 0xffffff).toString(16).padStart(6, '0');
      } else {
        const url = lookWith({ ...typed(), [key]: id });
        if (HEAD.test(key)) url.pathname = url.pathname.replace(/body$/, 'head');
        url.searchParams.set('scale', 1);
        pic = document.createElement('img');
        pic.loading = 'lazy';
        pic.alt = '';
        pic.addEventListener('error', () => {
          tile.remove();
          $('picker-info').textContent = `${base} Hidden ${++failed} with no picture.`;
        });
        pic.src = url.href;
      }
      tile.append(pic, `${id === -1 ? 'None' : id}${mine.includes(id) ? ' ✓' : ''}`);
      tile.addEventListener('click', () => {
        for (const other of $('tiles').children) other.classList.remove('on');
        tile.classList.add('on');
        choose(key, id);
      });
      return tile;
    }));
  };

  const reset = () => {
    page = 0;
    const key = $('category').value;
    if (!known[key]) $('start').value = Math.max(0, (current[key] ?? 0) - 12);
    show();
  };
  $('category').addEventListener('change', reset);
  $('start').addEventListener('change', () => { page = 0; show(); });
  $('prev').addEventListener('click', () => { page--; show(); });
  $('next').addEventListener('click', () => { page++; show(); });
  reset();
})();
