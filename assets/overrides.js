// Applies the changes saved from admin.html (data.json) on top of the pages.
(async function () {
  let d;
  try { d = await (await fetch('data.json', { cache: 'no-store' })).json(); } catch (e) { return; }
  const all = s => document.querySelectorAll(s), https = u => /^(https:\/\/|images\/[\w.-]+$)/.test(u || '');
  const photo = (box, url) => {
    if (!box || !https(url)) return;
    let img = box.querySelector('img');
    if (!img) { img = document.createElement('img'); img.referrerPolicy = 'no-referrer'; img.alt = ''; box.appendChild(img); }
    img.src = url;
  };
  const set = (el, v) => { if (el && v != null) el.textContent = v; };
  for (const [id, o] of Object.entries(d.items || {})) {
    all('[data-item="' + +id + '"]').forEach(el => {
      if (o.hidden) return el.remove();
      const bar = el.tagName === 'LI';
      set(el.querySelector(bar ? 'div b' : 'h4'), o.name);
      set(el.querySelector(bar ? 'div span' : '.body p'), o.description);
      photo(el.querySelector('.ph'), o.image);
      if (o.price != null) set(el.querySelector(bar ? 'em' : '.foot b'), o.price > 0 ? 'KES ' + (+o.price).toLocaleString('en-KE') : (bar ? 'Ask us' : 'Ask your server'));
      let add = el.querySelector('.add');
      if (!bar && o.price > 0 && !add) { add = document.createElement('button'); add.className = 'add'; add.dataset.id = +id; add.textContent = '+ Add'; add.dataset.n = el.querySelector('h4').textContent; el.querySelector('.foot').appendChild(add); }
      if (add) { if (o.price != null) o.price > 0 ? add.dataset.p = o.price : add.remove(); if (o.name) add.dataset.n = o.name; }
    });
  }
  // keep a saved cart in line with current prices
  try {
    const cart = JSON.parse(localStorage.getItem('cart')) || {};
    for (const [id, line] of Object.entries(cart)) { const o = (d.items || {})[id]; if (!o) continue; if (o.hidden || o.price === 0) delete cart[id]; else { if (o.price) line.p = +o.price; if (o.name) line.n = o.name; } }
    localStorage.setItem('cart', JSON.stringify(cart));
  } catch (e) {}
  for (const [id, o] of Object.entries(d.banners || {})) {
    all('[data-banner="' + +id + '"]').forEach(el => {
      if (o.hidden) return el.remove();
      set(el.querySelector('h1, h3'), o.title); set(el.querySelector('.b-text p'), o.body); photo(el.querySelector('.ph'), o.image);
    });
  }
  for (const [id, o] of Object.entries(d.branches || {})) {
    if (!o.whatsapp) continue;
    const n = o.whatsapp.replace(/\D/g, ''); if (window.WA) window.WA[id] = n;
    [document, ...[...all('template')].map(t => t.content)].forEach(root => root.querySelectorAll('[data-wab="' + +id + '"]').forEach(a => a.href = 'https://wa.me/' + n));
  }
  if (d.announcement != null) set(document.querySelector('.topbar span'), d.announcement);
  document.dispatchEvent(new Event('contentchange'));
})();
