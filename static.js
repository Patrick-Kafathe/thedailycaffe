// No server on static hosting: forms open WhatsApp with the details filled in.
(function () {
  const WA = window.WA = {"1": "254703452830", "2": "254703452830", "3": "254112364375", "4": "254703452830", "5": "254114875940"}, MAIN = "254703452830";
  const d = new Date(), today = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const wanted = new URLSearchParams(location.search).get('branch');
  document.querySelectorAll('input[type=date]').forEach(i => i.min = today);
  if (WA[wanted]) document.querySelectorAll('.booking [name=branch_id]').forEach(s => s.value = wanted);
  document.querySelectorAll('form[data-wa]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const v = n => (f.elements[n]?.value || '').trim();
    const branch = f.elements.branch_id?.selectedOptions[0];
    const lines = [];
    if (f.dataset.wa === 'order') {
      let cart = {};
      try { cart = JSON.parse(localStorage.getItem('cart')) || {}; } catch (x) {}
      const items = Object.values(cart);
      if (!items.length) { alert('Your cart is empty.'); return; }
      lines.push('NEW ORDER', 'Branch: ' + branch.text);
      items.forEach(i => lines.push(i.q + ' x ' + i.n + ' - KES ' + (i.p * i.q).toLocaleString()));
      lines.push('Total: ' + document.getElementById('coTotal').textContent, 'Type: ' + v('type'), 'Payment: ' + v('payment'));
      if (v('type') === 'delivery') lines.push('Address: ' + v('address'));
    } else if (f.dataset.wa === 'booking') {
      lines.push('TABLE RESERVATION', 'Branch: ' + branch.text, 'Date: ' + v('date') + ' ' + v('time'), 'Guests: ' + v('guests'), 'Occasion: ' + v('occasion'), 'Seating: ' + v('seating'));
    } else lines.push('MESSAGE', v('message'), 'Contact: ' + v('contact'));
    lines.push('Name: ' + v('name'));
    if (v('phone')) lines.push('Phone: ' + v('phone'));
    if (v('notes')) lines.push('Notes: ' + v('notes'));
    location.href = 'https://wa.me/' + (WA[v('branch_id')] || MAIN) + '?text=' + encodeURIComponent(lines.join('\n'));
  }));
})();
