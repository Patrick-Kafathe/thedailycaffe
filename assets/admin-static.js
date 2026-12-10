(function () {
  // The password only locks this screen. Changing the live site needs a GitHub token.
  const HASH = 'f49af95e58daaf8a3ed9df6b81b9291a171d099040e8acff34f700f839c023ef';
  const $ = s => document.querySelector(s);
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const P = { dash: 'M5 20V10M12 20V4M19 20v-7', box: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9', image: 'M4 4h16v16H4zM4 17l5-5 4 4 3-3 4 4', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', pin: 'M12 21s7-6 7-12a7 7 0 00-14 0c0 6 7 12 7 12zM12 11a2 2 0 100-4 2 2 0 000 4z', home: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', gear: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z', out: 'M10 4H4v16h6M9 12h12M17 8l4 4-4 4', lock: 'M6 11h12v10H6zM8 11V7a4 4 0 018 0v4', check: 'M4 12l5 5L20 6', x: 'M6 6l12 12M18 6L6 18' };
  const ico = n => { const s = el('span'); s.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + P[n] + '"/></svg>'; return s.firstChild; };
  const NAV = { dashboard: ['Dashboard', 'dash'], items: ['Menu items', 'box'], pics: ['Menu photos', 'image'], banners: ['Banners & Slides', 'image'], branches: ['Branches', 'pin'], details: ['Restaurant details', 'home'], settings: ['Settings', 'gear'] };
  let cat, data, page = 'dashboard', repo = '', token = '', dirty = false;
  $('#signin').prepend(ico('lock'));
  $('#save').prepend(ico('check'));

  $('#login').addEventListener('submit', async e => {
    e.preventDefault();
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode($('#pw').value));
    if ([...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('') !== HASH) { $('#bad').hidden = false; return; }
    try {
      cat = await (await fetch('assets/catalog.json', { cache: 'no-store' })).json();
      data = await (await fetch('data.json', { cache: 'no-store' })).json();
    } catch (x) { alert('Open this page from the published website, not from a file on your computer.'); return; }
    const m = location.hostname.match(/^([^.]+)\.github\.io$/);
    if (m) repo = m[1] + '/' + (location.pathname.split('/').filter(p => p && !p.endsWith('.html'))[0] || m[1] + '.github.io');
    $('#login').remove(); document.body.className = ''; $('#panel').hidden = false; side(); go('dashboard');
  });
  addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

  function side() {
    const s = $('#side');
    s.append(el('div', { className: 'brand' }, el('img', { src: 'assets/logo.png', alt: '' }), el('div', {}, el('b', { textContent: 'The Daily' }), el('small', { textContent: 'Admin panel' }))));
    for (const [k, [label, i]] of Object.entries(NAV)) { const b = el('button', { type: 'button' }, ico(i), label); b.dataset.page = k; b.onclick = () => go(k); s.append(b); }
    s.append(el('div', { className: 'foot' }, el('a', { href: 'index.html', target: '_blank' }, ico('eye'), 'View website'), el('button', { type: 'button', onclick: () => location.reload() }, ico('out'), 'Sign out')));
  }
  function go(p) {
    page = p; $('#title').textContent = NAV[p][0];
    document.querySelectorAll('#side [data-page]').forEach(b => b.classList.toggle('on', b.dataset.page === p));
    $('#view').replaceChildren(); VIEWS[p]($('#view')); scrollTo(0, 0);
  }
  const note = (text, bad) => { const m = $('#msg'); m.hidden = !text; m.textContent = text; m.className = bad ? 'alert' : 'ok'; };
  const get = (kind, id, key, original) => data[kind]?.[id]?.[key] ?? original;
  function put(kind, id, key, value, original) {
    data[kind] ??= {}; data[kind][id] ??= {};
    if (value === original) delete data[kind][id][key]; else data[kind][id][key] = value;
    if (!Object.keys(data[kind][id]).length) delete data[kind][id];
    dirty = true;
  }
  function field(kind, id, key, original, type, label) {
    const input = el(type === 'area' ? 'textarea' : 'input');
    if (type === 'check') { input.type = 'checkbox'; input.checked = get(kind, id, key, false); input.onchange = () => put(kind, id, key, input.checked, false); return el('label', { className: 'check' }, input, label); }
    if (type === 'number') { input.type = 'number'; input.min = 0; }
    input.value = get(kind, id, key, original);
    input.oninput = () => put(kind, id, key, type === 'number' ? Math.max(0, parseInt(input.value, 10) || 0) : input.value.trim(), original);
    return el('label', {}, label, input);
  }
  function editor(kind, row, name, fields) {
    $('#view').replaceChildren();
    const form = el('div', { className: 'card form' }, el('h2', { textContent: name }));
    fields.forEach(([key, type, label]) => form.append(field(kind, row.id, key, type === 'check' ? false : row[key], type, label)));
    form.append(el('button', { type: 'button', className: 'btn line', textContent: '← Back to list', onclick: () => go(page) }));
    $('#view').append(form); scrollTo(0, 0);
  }
  function listing(v, kind, rows, titleKey, sub, fields) {
    const search = el('input', { type: 'search', placeholder: 'Search…' }), body = el('table');
    const draw = () => body.replaceChildren(...rows.filter(r => (get(kind, r.id, titleKey, r[titleKey]) + ' ' + sub(r)).toLowerCase().includes(search.value.toLowerCase())).map(r => {
      const name = get(kind, r.id, titleKey, r[titleKey]);
      return el('tr', {}, el('td', {}, el('b', { textContent: name }), el('br'), el('small', { textContent: sub(r) + (get(kind, r.id, 'hidden', false) ? ' · hidden' : '') })),
        el('td', { className: 'tc' }, el('button', { type: 'button', className: 'btn line', textContent: 'Edit', onclick: () => editor(kind, r, name, fields) })));
    }));
    search.oninput = draw; draw();
    v.append(el('div', { className: 'filters' }, search), el('div', { className: 'scroll' }, body));
  }
  async function api(path, options = {}) {
    return fetch('https://api.github.com/repos/' + repo + '/contents/' + path, { cache: 'no-store', ...options, headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' } });
  }
  const ready = () => /^[\w.-]+\/[\w.-]+$/.test(repo) && token;
  async function upload(item, file, img) {
    if (!ready()) { go('settings'); note('Enter your repository and token first, then upload photos.', true); return; }
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.type];
    if (!ext || file.size > 2 * 1048576) { note('Use a JPG, PNG or WEBP photo under 2 MB.', true); return; }
    note('Uploading photo…');
    const content = await new Promise(done => { const r = new FileReader(); r.onload = () => done(r.result.split(',')[1]); r.readAsDataURL(file); });
    const path = 'images/item-' + item.id + '-' + Date.now() + '.' + ext;
    try {
      const res = await api(path, { method: 'PUT', body: JSON.stringify({ message: 'Add menu photo', content }) });
      if (!res.ok) throw new Error('GitHub refused the photo (' + res.status + ').');
      put('items', item.id, 'image', path, item.image); img.src = URL.createObjectURL(file);
      note('Photo uploaded. Press Save changes to show it on the website.');
    } catch (x) { note(x.message, true); }
  }

  const VIEWS = {
    dashboard(v) {
      const cats = {}; cat.items.forEach(i => cats[i.cat] = (cats[i.cat] || 0) + 1);
      const hidden = Object.values(data.items || {}).filter(o => o.hidden).length;
      const stats = el('div', { className: 'stats' });
      [['box', cat.items.length, 'Menu items'], ['grid', Object.keys(cats).length, 'Categories'], ['image', cat.banners.length, 'Banners'], ['pin', cat.branches.length, 'Branches'], ['x', hidden, 'Hidden items']]
        .forEach(([i, n, l]) => stats.append(el('div', { className: 'card' }, el('span', { className: 'tile' }, ico(i)), el('div', {}, el('b', { textContent: n }), el('small', { textContent: l })))));
      const per = el('div', { className: 'card' }, el('h2', { textContent: 'Menu items per category' })), max = Math.max(...Object.values(cats));
      for (const [name, n] of Object.entries(cats)) { const bar = el('i'); bar.style.cssText = 'display:block;width:' + Math.round(n / max * 100) + '%'; per.append(el('div', { className: 'meter' }, el('span', { textContent: name }), el('span', {}, bar), el('b', { textContent: n }))); }
      const orders = el('div', { className: 'card' }, el('h2', { textContent: 'Orders and reservations' }), el('p', { className: 'muted', textContent: 'On GitHub hosting these arrive on each branch’s WhatsApp. For an order inbox and dispatch screen, use the Truehost version.' }));
      const quick = el('div', { className: 'quick' });
      [['Edit menu', 'items', 'box'], ['Edit banners', 'banners', 'image'], ['Restaurant details', 'details', 'home']].forEach(([l, p, i], n) => quick.append(el('button', { type: 'button', className: n ? 'btn line' : 'btn', onclick: () => go(p) }, ico(i), l)));
      quick.append(el('a', { className: 'btn line', href: 'index.html', target: '_blank' }, ico('eye'), 'View website'));
      v.append(stats, el('div', { className: 'two' }, per, orders), el('div', { className: 'card' }, el('h2', { textContent: 'Quick actions' }), quick));
    },
    items(v) { listing(v, 'items', cat.items, 'name', i => i.cat + ' · KES ' + get('items', i.id, 'price', i.price), [['name', 'text', 'Name'], ['price', 'number', 'Price (KES, 0 = ask)'], ['description', 'area', 'Description'], ['image', 'text', 'Photo link'], ['hidden', 'check', 'Hide this item']]); },
    pics(v) {
      const search = el('input', { type: 'search', placeholder: 'Find a dish…' }), grid = el('div', { className: 'pics' });
      cat.items.forEach(i => {
        const img = el('img', { className: 'ph', loading: 'lazy', referrerPolicy: 'no-referrer', src: get('items', i.id, 'image', i.image) || 'assets/logo.png', alt: '' });
        const file = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', onchange: () => file.files[0] && upload(i, file.files[0], img) });
        grid.append(el('div', { className: 'card' }, img, el('b', { textContent: get('items', i.id, 'name', i.name) }), file));
      });
      search.oninput = () => [...grid.children].forEach(c => c.hidden = !c.textContent.toLowerCase().includes(search.value.toLowerCase()));
      v.append(el('div', { className: 'filters' }, search), grid);
    },
    banners(v) { listing(v, 'banners', cat.banners, 'title', b => b.body, [['title', 'text', 'Headline'], ['body', 'area', 'Message'], ['image', 'text', 'Photo link'], ['hidden', 'check', 'Hide this banner']]); },
    branches(v) { const f = el('div', { className: 'card form' }, el('h2', { textContent: 'WhatsApp number for each branch' })); cat.branches.forEach(b => f.append(field('branches', b.id, 'whatsapp', b.whatsapp, 'text', b.name))); v.append(f); },
    details(v) {
      const input = el('input', { value: data.announcement ?? cat.announcement, oninput: () => { data.announcement = input.value; dirty = true; } });
      v.append(el('div', { className: 'card form' }, el('label', {}, 'Announcement at the top of the website', input)));
    },
    settings(v) {
      const r = el('input', { value: repo, placeholder: 'yourname/thedaily', oninput: () => repo = r.value.trim() });
      const t = el('input', { type: 'password', value: token, autocomplete: 'off', placeholder: 'github_pat_…', oninput: () => token = t.value.trim() });
      v.append(el('div', { className: 'card form' }, el('h2', { textContent: 'Publishing' }), el('label', {}, 'GitHub repository (owner/name)', r), el('label', {}, 'GitHub access token (kept only until you leave this page)', t),
        el('button', { type: 'button', className: 'btn line', textContent: 'Download data.json instead', onclick: download })));
    }
  };
  const text = () => JSON.stringify(data, null, 1);
  function download() { el('a', { href: URL.createObjectURL(new Blob([text()], { type: 'application/json' })), download: 'data.json' }).click(); dirty = false; }
  $('#save').onclick = async () => {
    if (!ready()) { go('settings'); note('To publish, enter your repository and GitHub token here, then press Save changes again.', true); return; }
    note('Publishing…');
    try {
      const old = await api('data.json');
      if (!old.ok) throw new Error('Could not open data.json in that repository (' + old.status + ').');
      let bin = ''; new TextEncoder().encode(text()).forEach(b => bin += String.fromCharCode(b));
      const res = await api('data.json', { method: 'PUT', body: JSON.stringify({ message: 'Update website content', content: btoa(bin), sha: (await old.json()).sha }) });
      if (!res.ok) throw new Error('GitHub refused the change (' + res.status + '). Check the token has Contents: Read and write.');
      dirty = false; note('Published. The website updates in a minute or two.');
    } catch (x) { note(x.message, true); }
  };
})();
