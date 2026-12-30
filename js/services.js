/* Services: pick a service on the left to see it in the panel on the right
   (hovering previews it on desktop). On phones each row opens in place.
   "Start this project" ticks the matching choice in the contact form. */
(() => {
  'use strict';
  const wrap = document.querySelector('.svc');
  if (!wrap) return;
  const rows = Array.from(wrap.querySelectorAll('.svc__row'));
  const panel = wrap.querySelector('.svc__panel');
  const wide = window.matchMedia('(min-width: 900px)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const total = String(rows.length).padStart(2, '0');
  let cur = 0;

  function show(i) {
    const row = rows[i], item = row.closest('.svc__item'), detail = row.nextElementSibling;
    panel.querySelector('.svc__pnum').textContent = `${String(i + 1).padStart(2, '0')} / ${total}`;
    panel.querySelector('.svc__ptitle').textContent = row.querySelector('.svc__title').textContent;
    panel.querySelector('.svc__pdetail').innerHTML = detail.innerHTML;
    panel.querySelectorAll('.svc__pdetail .svc__thumb').forEach((t) => t.remove());   // the panel has the big photo already
    panel.querySelector('.svc__bigic use').setAttribute('href', `img/icons/icons.svg#icon-${item.dataset.icon}`);
    if (item.dataset.img) panel.querySelector('.svc__photo').style.backgroundImage = `url("${item.dataset.img}")`;
    panel.classList.remove('is-on'); void panel.offsetWidth; panel.classList.add('is-on');   // replay the panel animation
  }
  function select(i, toggle) {
    if (wide.matches) {
      if (i === cur && panel.classList.contains('is-on')) return;
      rows.forEach((r, k) => r.setAttribute('aria-expanded', String(k === i)));
      cur = i; show(i);
    } else {
      const open = toggle && rows[i].getAttribute('aria-expanded') === 'true';
      rows.forEach((r, k) => r.setAttribute('aria-expanded', String(k === i && !open)));
      cur = i;
    }
  }
  let hoverT = 0;
  rows.forEach((r, i) => {
    r.addEventListener('click', () => select(i, true));
    r.addEventListener('pointerenter', () => { if (wide.matches && fine.matches) { clearTimeout(hoverT); hoverT = setTimeout(() => select(i), 90); } });
    r.addEventListener('pointerleave', () => clearTimeout(hoverT));
    r.addEventListener('keydown', (e) => {
      const m = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (m) { e.preventDefault(); const n = (i + m + rows.length) % rows.length; rows[n].focus(); select(n); }
    });
  });
  wide.addEventListener('change', () => select(cur));
  if (wide.matches) show(0);
  // fetch the photos ahead of time so switching is instant
  if (wide.matches) rows.forEach((r) => { const src = r.closest('.svc__item').dataset.img; if (src) { const im = new Image(); im.src = src; } });

  // "Start this project": tick the matching choice in the form
  wrap.addEventListener('click', (e) => {
    const a = e.target.closest('.svc__cta');
    if (!a) return;
    const want = a.dataset.pick;
    document.querySelectorAll('#contact-form input[name="service"]').forEach((inp) => { if (inp.value === want) inp.checked = true; });
  });
})();
