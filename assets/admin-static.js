(function () {
  // The password only locks this screen. Changing the live site needs a GitHub token.
  const HASH = 'f49af95e58daaf8a3ed9df6b81b9291a171d099040e8acff34f700f839c023ef';
  const $ = s => document.querySelector(s);
  let cat, data;
  $('#login').addEventListener('submit', async e => {
    e.preventDefault();
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode($('#pw').value));
    if ([...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('') !== HASH) { $('#bad').hidden = false; return; }
    try {
      cat = await (await fetch('assets/catalog.json', { cache: 'no-store' })).json();
      data = await (await fetch('data.json', { cache: 'no-store' })).json();
    } catch (x) { alert('Open this page from the published website, not from a file on your computer.'); return; }
    $('#login').hidden = true; $('#panel').hidden = false; build();
  });
  function field(parent, kind, id, key, original, type, label) {
    const wrap = document.createElement('label'), input = document.createElement(type === 'area' ? 'textarea' : 'input');
    if (type === 'check') { input.type = 'checkbox'; input.checked = !!data[kind]?.[id]?.[key]; wrap.className = 'check'; wrap.append(input, label); }
    else { if (type === 'number') { input.type = 'number'; input.min = 0; } input.value = data[kind]?.[id]?.[key] ?? original; wrap.append(label, input); }
    input.addEventListener('input', () => {
      const v = type === 'check' ? input.checked : type === 'number' ? Math.max(0, parseInt(input.value, 10) || 0) : input.value.trim();
      data[kind] ??= {}; data[kind][id] ??= {};
      if (v === (type === 'check' ? false : original)) delete data[kind][id][key]; else data[kind][id][key] = v;
      if (!Object.keys(data[kind][id]).length) delete data[kind][id];
    });
    parent.appendChild(wrap);
  }
  function card(box, title) { const d = document.createElement('details'); d.className = 'card'; const s = document.createElement('summary'); s.textContent = title; d.appendChild(s); box.appendChild(d); return d; }
  function build() {
    $('#announcement').value = data.announcement ?? cat.announcement;
    $('#announcement').oninput = e => data.announcement = e.target.value;
    cat.branches.forEach(b => field($('#branches'), 'branches', b.id, 'whatsapp', b.whatsapp, 'text', b.name));
    cat.banners.forEach(b => { const d = card($('#banners'), b.title);
      field(d, 'banners', b.id, 'title', b.title, 'text', 'Headline'); field(d, 'banners', b.id, 'body', b.body, 'area', 'Message');
      field(d, 'banners', b.id, 'image', b.image, 'text', 'Photo link (https://)'); field(d, 'banners', b.id, 'hidden', false, 'check', 'Hide this banner'); });
    cat.items.forEach(i => { const d = card($('#items'), i.name + ' · ' + i.cat);
      field(d, 'items', i.id, 'name', i.name, 'text', 'Name'); field(d, 'items', i.id, 'price', i.price, 'number', 'Price (KES, 0 = ask)');
      field(d, 'items', i.id, 'description', i.description, 'area', 'Description'); field(d, 'items', i.id, 'image', i.image, 'text', 'Photo link (https://)');
      field(d, 'items', i.id, 'hidden', false, 'check', 'Hide this item'); });
    const m = location.hostname.match(/^([^.]+)\.github\.io$/);
    if (m) $('#repo').value = m[1] + '/' + (location.pathname.split('/').filter(p => p && !p.endsWith('.html'))[0] || m[1] + '.github.io');
  }
  $('#find').addEventListener('input', e => { const q = e.target.value.toLowerCase(); document.querySelectorAll('#items details,#banners details').forEach(d => d.hidden = !d.querySelector('summary').textContent.toLowerCase().includes(q)); });
  const text = () => JSON.stringify(data, null, 1);
  $('#download').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text()], { type: 'application/json' })); a.download = 'data.json'; a.click(); };
  $('#publish').onclick = async () => {
    const repo = $('#repo').value.trim(), token = $('#token').value.trim(), msg = $('#msg');
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !token) { msg.textContent = 'Enter the repository and your token.'; return; }
    const url = 'https://api.github.com/repos/' + repo + '/contents/data.json', headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
    msg.textContent = 'Publishing…';
    try {
      const old = await fetch(url, { headers, cache: 'no-store' });
      if (!old.ok) throw new Error('Could not open data.json in that repository (' + old.status + ').');
      const bytes = new TextEncoder().encode(text()); let bin = ''; bytes.forEach(b => bin += String.fromCharCode(b));
      const res = await fetch(url, { method: 'PUT', headers, body: JSON.stringify({ message: 'Update website content', content: btoa(bin), sha: (await old.json()).sha }) });
      if (!res.ok) throw new Error('GitHub refused the change (' + res.status + '). Check the token has Contents: Read and write.');
      msg.textContent = 'Published. The website updates in a minute or two.';
    } catch (x) { msg.textContent = x.message; }
  };
})();
