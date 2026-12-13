(() => {
  const img = document.getElementById('avatar'), form = document.getElementById('items');
  if (!img || !form) return;
  const FIXED = ['scale', 'gender', 'style', 'rotation'];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const TURNS = 8;
  let rotation = 0;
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
  const hop = () => {
    if (!calm.matches) document.getElementById('hop').animate(
      [{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.04)' }, { transform: 'scale(1.03, .97)' }, { transform: 'none' }],
      { duration: 420, easing: 'ease-out' });
  };
  let timer;
  const update = () => {
    const changes = typed(), changed = Object.keys(changes).length > 0;
    const target = lookWith(changes);
    target.searchParams.set('rotation', rotation);
    const url = target.href;
    title.textContent = changed ? 'Preview' : 'Your Bitmoji now';
    hint.textContent = changed ? 'Not saved yet.' : '';
    document.getElementById('undo').hidden = !changed;
    if (img.src !== url) img.src = url;
  };
  form.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(update, 400); });
  img.addEventListener('error', () => { hint.textContent = 'No picture for that combination. Try another ID.'; });
  img.addEventListener('load', () => { if (hint.textContent.startsWith('No picture')) hint.textContent = Object.keys(typed()).length ? 'Not saved yet.' : ''; });

  // Drag, swipe or press the buttons to spin.
  const stage = document.getElementById('stage'), figure = document.getElementById('figure');
  const turn = step => { rotation = (rotation + step + TURNS) % TURNS; update(); };
  document.querySelector('.turn').hidden = false;
  document.getElementById('left').addEventListener('click', () => turn(-1));
  document.getElementById('right').addEventListener('click', () => turn(1));
  let from = null;
  stage.addEventListener('pointerdown', e => { from = e.clientX; stage.setPointerCapture(e.pointerId); });
  for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, () => { from = null; });
  // The figure leans towards the pointer.
  stage.addEventListener('pointermove', e => {
    if (from !== null && Math.abs(e.clientX - from) > 35) { turn(e.clientX > from ? 1 : -1); from = e.clientX; }
    if (calm.matches) return;
    const box = stage.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - .5, y = (e.clientY - box.top) / box.height - .5;
    figure.style.transform = `perspective(700px) rotateY(${x * 16}deg) rotateX(${y * -8}deg)`;
  });
  stage.addEventListener('pointerleave', () => { figure.style.transform = ''; });

  document.getElementById('undo').addEventListener('click', () => {
    form.reset();
    // reset() goes back to what the page loaded with, which may include a draft.
    for (const input of form.querySelectorAll('input')) input.value = '';
    for (const tile of document.querySelectorAll('.tile.on')) tile.classList.remove('on');
    update();
    hop();
  });
  // Enter in the name box saves the look, not the avatar.
  const nameBox = document.getElementById('look-name');
  if (nameBox) nameBox.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); form.requestSubmit(document.getElementById('keep')); }
  });
  if (Object.keys(typed()).length) update();

  const dataTag = document.getElementById('catalog');
  if (!dataTag) return;
  const { known, confirmed, current } = JSON.parse(dataTag.textContent);
  const $ = id => document.getElementById(id);
  const PAGE = 24;
  const HEAD = /^(hair|hat|glasses|beard|brow|eye|ear|nose|mouth|jaw|face|cheek|lipstick|blush|pupil|skin)/;
  const label = k => k[0].toUpperCase() + k.slice(1).replace(/_/g, ' ');
  // One tidy menu. Colour slots such as top_tone2 are not categories of their own.
  const CLOTHES = ['outfit', 'top', 'bottom', 'footwear', 'outerwear', 'sock'];
  const listed = Object.keys(known);
  const explore = Object.keys(current).filter(k => !listed.includes(k) && !/_tone[0-9]*$/.test(k));
  const groups = { Clothes: [], 'Hair and accessories': [], Face: [], Body: [], Colours: [] };
  for (const k of [...listed, ...explore]) {
    const group = k.endsWith('_tone') ? 'Colours'
      : CLOTHES.includes(k) || explore.includes(k) ? 'Clothes'
      : /^(hair|hat|glasses|beard)$/.test(k) ? 'Hair and accessories'
      : /^(body|breast|face_proportion)$/.test(k) ? 'Body' : 'Face';
    groups[group].push(k);
  }
  const rank = k => (CLOTHES.indexOf(k) + 1) || 99;
  groups.Clothes.sort((a, b) => rank(a) - rank(b));
  for (const [name, keys] of Object.entries(groups)) {
    if (!keys.length) continue;
    const group = document.createElement('optgroup');
    group.label = name;
    group.append(...keys.map(k => new Option(label(k), k)));
    $('category').append(group);
  }

  // Colour pickers for the chosen piece of clothing.
  const showColours = key => {
    const slots = Object.keys(current).filter(k => k.startsWith(key + '_tone'))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    $('colours').hidden = !slots.length;
    $('wells').replaceChildren(...slots.map((slot, i) => {
      const well = document.createElement('input');
      well.type = 'color';
      well.title = well.ariaLabel = `${label(key)} colour ${i + 1}`;
      const now = Number(typed()[slot] ?? current[slot]);
      well.value = '#' + (now & 0xffffff).toString(16).padStart(6, '0');
      well.addEventListener('change', () => { choose(slot, parseInt(well.value.slice(1), 16)); show(); });
      return well;
    }));
  };
  let page = 0;

  const choose = (key, id, quiet) => {
    const input = form.querySelector(`input[name="${key}"]`);
    if (input) input.value = id;
    else {
      const rest = form.elements.other.value.split(/[\s,&]+/).filter(p => p && !p.toLowerCase().startsWith(key + '='));
      form.elements.other.value = [...rest, `${key}=${id}`].join(' ');
    }
    update();
    if (!quiet) hop();
  };

  const show = () => {
    const key = $('category').value, list = known[key];
    const tone = key.endsWith('_tone');
    $('range').hidden = !!list;
    showColours(key);
    markChip();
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
    $('tiles').scrollLeft = 0;
    const key = $('category').value;
    if (!known[key]) $('start').value = Math.max(0, (current[key] ?? 0) - 12);
    show();
  };
  // Quick buttons for the categories people change most.
  const QUICK = [['hat', 'Hats'], ['hair', 'Hair'], ['top', 'Tops'], ['bottom', 'Bottoms'], ['footwear', 'Shoes'], ['outerwear', 'Coats'], ['glasses', 'Glasses'], ['outfit', 'Outfits']];
  const offered = new Set(Object.values(groups).flat());
  const chips = QUICK.filter(([key]) => offered.has(key)).map(([key, text]) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.textContent = text;
    chip.dataset.key = key;
    chip.addEventListener('click', () => { $('category').value = key; reset(); });
    return chip;
  });
  $('chips').append(...chips);
  const markChip = () => {
    for (const chip of chips) chip.setAttribute('aria-pressed', chip.dataset.key === $('category').value);
  };

  // A random outfit, sometimes with a hat. Hair and face are left alone.
  // Tops, bottoms and shoes have no public ID list, so whole outfits are used.
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const real = key => (known[key] ?? []).filter(id => id >= 0);
  $('surprise').hidden = !real('outfit').length;
  $('surprise').addEventListener('click', () => {
    choose('outfit', pick(real('outfit')), true);
    if (real('hat').length) choose('hat', Math.random() < .5 ? -1 : pick(real('hat')), true);
    hop();
  });

  // One delegated handler for every category in the local finds index.
  $('finds')?.addEventListener('click', e => {
    const button = e.target.closest('button[data-find]');
    if (!button) return;
    choose(button.dataset.find, Number(button.value));
    for (const tile of document.querySelectorAll('.tile.on')) tile.classList.remove('on');
  });

  // Put a saved look back on.
  for (const button of document.querySelectorAll('.wear')) button.addEventListener('click', () => {
    for (const input of form.querySelectorAll('input')) input.value = '';
    for (const [key, id] of Object.entries(JSON.parse(button.dataset.look))) {
      if (!FIXED.includes(key) && current[key] !== id) choose(key, id, true);
    }
    update();
    hop();
  });

  $('category').addEventListener('change', reset);
  if (offered.has('hat')) $('category').value = 'hat';
  $('start').addEventListener('change', () => { page = 0; show(); });
  $('prev').addEventListener('click', () => { page--; $('tiles').scrollLeft = 0; show(); });
  $('next').addEventListener('click', () => { page++; $('tiles').scrollLeft = 0; show(); });
  reset();
})();
