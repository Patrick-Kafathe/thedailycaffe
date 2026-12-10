(function () {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const store = {
    get(s, k) { try { return window[s].getItem(k); } catch (e) { return null; } },
    set(s, k, v) { try { window[s].setItem(k, v); } catch (e) {} }
  };
  // splash shows once per visit
  if (store.get('sessionStorage', 'splash')) document.documentElement.classList.add('seen');
  store.set('sessionStorage', 'splash', '1');
  // broken or blocked photos fall back to the logo tile
  const drop = i => i.remove();
  document.addEventListener('error', e => { if (e.target.tagName === 'IMG' && e.target.closest('.ph')) drop(e.target); }, true);
  $$('.ph img').forEach(i => { if (i.complete && !i.naturalWidth) drop(i); });

  $('#navBtn')?.addEventListener('click', () => $('#nav').classList.toggle('open'));

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // hero: the next slide comes in from the right
  const hero = $('#slider');
  if (hero) {
    const dots = $('.dots', hero); let n = 0, t;
    const list = () => $$(':scope > .slide', hero);
    const show = i => {
      const s = list(); if (!s.length) return;
      n = (i + s.length) % s.length;
      s.forEach((el, k) => { el.classList.toggle('on', k === n); el.classList.toggle('prev', k === (n - 1 + s.length) % s.length && s.length > 1); });
      if (dots.children.length !== s.length) { dots.textContent = ''; s.forEach((_, k) => { const b = document.createElement('button'); b.ariaLabel = 'Slide ' + (k + 1); b.onclick = () => show(k); dots.appendChild(b); }); }
      $$('button', dots).forEach((d, k) => d.classList.toggle('on', k === n));
      clearTimeout(t); if (!still) t = setTimeout(() => show(n + 1), 4500);
    };
    show(0);
    document.addEventListener('contentchange', () => show(n));
    let x = null;
    hero.addEventListener('touchstart', e => x = e.touches[0].clientX, { passive: true });
    hero.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x; if (Math.abs(d) > 40) show(n + (d < 0 ? 1 : -1)); });
  }

  // rails: dishes, banners, branches and photos slide left one card at a time
  $$('.rail').forEach(rail => {
    const box = document.createElement('div'); box.className = 'railbox'; rail.before(box); box.appendChild(rail);
    let hover = false, seen = false, hold = 0;
    const step = d => {
      const card = [...rail.children].find(c => c.offsetWidth); if (!card) return;
      const max = rail.scrollWidth - rail.clientWidth, w = card.offsetWidth + parseFloat(getComputedStyle(rail).columnGap || 0);
      let to = rail.scrollLeft + d * w;
      if (d > 0 && rail.scrollLeft >= max - 4) to = 0;
      if (d < 0 && rail.scrollLeft <= 4) to = max;
      rail.scrollTo({ left: to, behavior: still ? 'auto' : 'smooth' });
    };
    const arrow = (cls, txt, d, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'arrow ' + cls; b.textContent = txt; b.ariaLabel = label; b.onclick = () => { hold = Date.now() + 9000; step(d); }; box.appendChild(b); };
    arrow('l', '‹', -1, 'Previous'); arrow('r', '›', 1, 'Next');
    if (rail.hasAttribute('data-expand') && rail.children.length > 2) {
      const all = document.createElement('button'); all.type = 'button'; all.className = 'viewall'; all.textContent = 'View all (' + rail.children.length + ')';
      all.onclick = () => { const open = box.classList.toggle('open'); rail.classList.toggle('rail', !open); all.textContent = open ? 'Show less' : 'View all (' + rail.children.length + ')'; };
      box.after(all);
    }
    box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
    box.addEventListener('pointerleave', () => hover = false);
    ['touchstart', 'pointerdown', 'focusin'].forEach(ev => box.addEventListener(ev, () => hold = Date.now() + 9000, { passive: true }));
    new IntersectionObserver(es => seen = es[0].isIntersecting, { threshold: .3 }).observe(box);
    const fit = () => box.classList.toggle('fits', rail.scrollWidth <= rail.clientWidth + 4);
    new ResizeObserver(fit).observe(rail); fit();
    if (!still) setInterval(() => { if (seen && !hover && !document.hidden && !$('dialog[open]') && Date.now() > hold && rail.classList.contains('rail') && !box.classList.contains('fits')) step(1); }, +rail.dataset.rail || 5500);
  });

  // sections rise into view as you scroll
  if (!still && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -40px' });
    $$('main > section:not(.slider):not(.pagehead), footer .fgrid').forEach(el => { el.classList.add('reveal'); io.observe(el); });
  }

  // cart: {id: {n, p, q}}
  let cart = {};
  try { cart = JSON.parse(store.get('localStorage', 'cart')) || {}; } catch (e) {}
  if ($('[data-clearcart]')) cart = {};
  const money = v => 'KES ' + v.toLocaleString('en-KE');
  const sub = () => Object.values(cart).reduce((a, i) => a + i.p * i.q, 0);
  function draw() {
    store.set('localStorage', 'cart', JSON.stringify(cart));
    $('#cartCount').textContent = Object.values(cart).reduce((a, i) => a + i.q, 0);
    ['#drawerList', '#checkoutList'].forEach(sel => {
      const box = $(sel); if (!box) return; box.textContent = '';
      if (!Object.keys(cart).length) { box.innerHTML = '<p class="note">Nothing here yet. Add something tasty from the menu.</p>'; return; }
      for (const [id, i] of Object.entries(cart)) {
        const row = document.createElement('div'); row.className = 'line-item';
        const name = document.createElement('span'); name.textContent = i.n;
        const btn = (txt, d) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.onclick = () => { i.q += d; if (i.q < 1) delete cart[id]; draw(); }; return b; };
        const q = document.createElement('b'); q.textContent = i.q;
        const p = document.createElement('em'); p.textContent = money(i.p * i.q);
        row.append(name, btn('−', -1), q, btn('+', 1), p); box.appendChild(row);
      }
    });
    $('#drawerTotal').textContent = money(sub());
    const f = $('#checkout');
    if (f) {
      const delivery = f.type.value === 'delivery', fee = delivery ? +(f.branch_id.selectedOptions[0]?.dataset.fee || 0) : 0;
      $('#coSub').textContent = money(sub());
      $('#coFee').textContent = !delivery ? '—' : fee ? money(fee) : 'Confirmed by branch';
      $('#coTotal').textContent = money(sub() + fee);
      $('#addr').hidden = !delivery; $('#addr').style.display = delivery ? '' : 'none'; f.address.required = delivery;
      f.cart.value = JSON.stringify(Object.fromEntries(Object.entries(cart).map(([k, v]) => [k, v.q])));
    }
  }
  // pop-up with details for dishes, drinks and branches
  const modal = document.createElement('dialog'); modal.className = 'modal';
  modal.innerHTML = '<button type="button" class="m-close" aria-label="Close">✕</button><div></div>';
  document.body.appendChild(modal);
  const content = modal.lastElementChild;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('.m-close')) modal.close(); });
  const show = () => { $$('.ph img', content).forEach(i => i.loading = 'eager'); modal.showModal(); modal.scrollTop = 0; };
  function showDish(card) {
    const bar = card.tagName === 'LI', add = $('.add', card);
    const pic = el('span', 'ph m-photo'), img = $('.ph img', card);
    if (img) { const i = el('img'); i.referrerPolicy = 'no-referrer'; i.src = img.src; i.alt = img.alt; pic.appendChild(i); }
    const body = el('div', 'm-body');
    const section = card.closest('section')?.querySelector('h2');
    if (section) body.appendChild(el('small', '', section.textContent.trim()));
    body.append(el('h3', '', $(bar ? 'div b' : 'h4', card).textContent), el('p', '', $(bar ? 'div span' : '.body p', card)?.textContent || ''), el('strong', 'm-price', $(bar ? 'em' : '.foot b', card).textContent));
    const actions = el('div', 'm-actions');
    if (add) {
      let n = 1;
      const qty = el('div', 'qty'), count = el('b', '', '1'), go = el('button', 'btn');
      const label = () => { count.textContent = n; go.textContent = 'Add to order · ' + money(n * +add.dataset.p); };
      const btn = (t, d, name) => { const b = el('button', '', t); b.type = 'button'; b.ariaLabel = name; b.onclick = () => { n = Math.min(50, Math.max(1, n + d)); label(); }; return b; };
      go.type = 'button'; go.onclick = () => { addToCart(add.dataset.id, add.dataset.n, +add.dataset.p, n); modal.close(); open(true); };
      qty.append(btn('−', -1, 'Less'), count, btn('+', 1, 'More')); label(); actions.append(qty, go);
    } else { const a = el('a', 'btn', 'Reserve a table'); a.href = location.pathname.endsWith('.html') ? 'book.html' : 'book.php'; actions.appendChild(a); }
    body.appendChild(actions);
    content.replaceChildren(pic, body); show();
  }
  const POP = '.card.item, .barlist li, [data-pop]';
  const openFrom = card => {
    if (card.dataset.pop) { const t = document.getElementById(card.dataset.pop); if (!t) return false; content.replaceChildren(t.content.cloneNode(true)); show(); }
    else showDish(card);
    return true;
  };
  $$(POP).forEach(c => { c.classList.add('popable'); if (c.tagName !== 'A') c.tabIndex = 0; });
  document.addEventListener('click', e => {
    const card = e.target.closest(POP); if (!card || e.target.closest('button')) return;
    const link = e.target.closest('a'); if (link && link !== card) return;
    if (openFrom(card)) e.preventDefault();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.(POP) && e.target.tagName !== 'A') openFrom(e.target); });

  function addToCart(id, name, price, qty) {
    cart[id] = cart[id] || { n: name, p: price, q: 0 };
    cart[id].q += qty; draw();
    const c = $('#cartCount'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.add'); if (!b) return;
    addToCart(b.dataset.id, b.dataset.n, +b.dataset.p, 1); b.classList.add('done'); b.textContent = 'Added ✓';
    setTimeout(() => { b.classList.remove('done'); b.textContent = '+ Add'; }, 900);
  });
  const open = v => { $('#drawer').classList.toggle('open', v); $('#shade').classList.toggle('on', v); };
  $('#cartOpen').onclick = () => open(true); $('#cartClose').onclick = $('#shade').onclick = () => open(false);
  $('#checkout')?.addEventListener('change', draw);
  draw();

  $('#search')?.addEventListener('input', e => {
    const q = e.target.value.toLowerCase().trim();
    $$('.railbox').forEach(b => { const g = b.firstElementChild; g.classList.toggle('rail', !q && !b.classList.contains('open')); b.classList.toggle('searching', !!q); });
    $$('.viewall').forEach(v => v.hidden = !!q);
    $$('.menusec').forEach(s => { let any = false; $$('.item', s).forEach(i => { const m = i.dataset.name.includes(q); i.style.display = m ? '' : 'none'; any = any || m; }); s.style.display = any ? '' : 'none'; });
  });
  const r = +($('[data-refresh]')?.dataset.refresh || 0);
  if (r) setTimeout(() => location.replace(location.pathname + '?code=' + encodeURIComponent($('[data-refresh] h2').textContent)), r * 1000);
})();
