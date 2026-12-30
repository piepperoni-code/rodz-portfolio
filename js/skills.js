/* ==========================================================
   Tools and strengths: tilted logo tiles scattered over the
   whole section, coloured by category. The category key under
   the title lights up its tiles. Click a tile: it glides to the
   centre and its window opens.
   ========================================================== */
(() => {
  'use strict';
  const sky = document.getElementById('sky');
  const data = window.SKILLS;
  const cats = window.SKILL_CATS || [];
  if (!sky || !Array.isArray(data)) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICONS = 'img/icons/icons.svg#';
  const catOf = (id) => cats.find((c) => c.id === id) || { id, name: id, color: '#ffd43b' };
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dark = (hex) => {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.28;
  };
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  function art(l) {
    if (l.type === 'svg') {
      // dark brand colours are drawn light on the dark theme and in their own colour on the light theme
      if (dark(l.hex)) return '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="logo-dk" style="--hx:' + l.hex + '" d="' + l.path + '"/></svg>';
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="' + l.hex + '" d="' + l.path + '"/></svg>';
    }
    if (l.type === 'mark') return '<span class="mark" style="--mk:' + l.hex + '" aria-hidden="true">' + esc(l.text) + '</span>';
    if (l.icon === 'wave') return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke-width="2" stroke-linecap="round" class="logo-dk-s"><path d="M3 12h1M7 8v8M11 5v14M15 9v6M19 7v10M22 12h-1"/></svg>';
    return '<svg class="ic" aria-hidden="true"><use href="' + ICONS + l.icon + '"/></svg>';
  }

  /* ---------- Category key under the title ---------- */
  const key = document.createElement('div');
  key.className = 'skkey';
  key.setAttribute('role', 'group');
  key.setAttribute('aria-label', 'Highlight a category');
  key.innerHTML = cats.map((c) => {
    const n = data.filter((d) => d.cat === c.id).length;
    return '<button class="skkey__b" type="button" data-cat="' + c.id + '" aria-pressed="false" style="--cc:' + c.color + '">' +
      '<i class="skkey__sw" aria-hidden="true"></i>' + esc(c.name) + '<span class="skkey__n">' + n + '</span></button>';
  }).join('');
  const hint = sky.parentNode.querySelector('.sky__hint');
  (hint || sky).before(key);

  let lit = null;
  function light(id) {
    lit = lit === id ? null : id;
    if (lit) sky.dataset.lit = lit; else delete sky.dataset.lit;
    key.querySelectorAll('.skkey__b').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === lit)));
  }
  key.addEventListener('click', (e) => {
    const b = e.target.closest('.skkey__b');
    if (!b) return;
    if (open) hide(true);
    light(b.dataset.cat);
  });

  /* ---------- Tiles ---------- */
  sky.innerHTML = '';
  sky.classList.add('is-live');
  const nodes = data.map((d, i) => {
    const c = catOf(d.cat);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bub';
    b.dataset.cat = d.cat;
    b.style.setProperty('--cc', c.color);
    b.style.setProperty('--rot', ((rnd() * 2 - 1) * 9).toFixed(1) + 'deg');
    b.style.setProperty('--fd', (5 + rnd() * 4).toFixed(1) + 's');
    b.style.setProperty('--fl', (-rnd() * 6).toFixed(1) + 's');
    b.setAttribute('aria-label', d.name + ', ' + c.name + '. Open details');
    b.setAttribute('aria-expanded', 'false');
    b.innerHTML = '<span class="bub__in">' + art(d.logo) + '</span><span class="bub__name">' + esc(d.name) + '</span>';
    sky.appendChild(b);
    return { el: b, d, c, x: 0, y: 0, s: 0 };
  });

  /* ---------- Scatter: biggest first, each one where it is farthest from the
     others, keeping same colours and same sizes away from each other ---------- */
  function edgeGap(a, b) {
    const r = (a.s + b.s) / 2 * 1.1;
    return Math.max(Math.abs(a.x - b.x) - r, Math.abs(a.y - b.y) - r);
  }
  function scatter(W, H, unit, gap) {
    nodes.forEach((n) => { n.s = n.d.size * unit; });
    const order = nodes.slice().sort((a, b) => b.s - a.s);
    const done = [];
    for (const n of order) {
      const h = n.s / 2 * 1.1;
      let best = null, bestScore = -Infinity;
      for (let t = 0; t < 400; t++) {
        n.x = h + rnd() * Math.max(1, W - 2 * h);
        n.y = h + rnd() * Math.max(1, H - 2 * h);
        let score = Infinity, ok = true;
        for (const p of done) {
          const g = edgeGap(n, p);
          if (g < gap) { ok = false; break; }
          let w = 1;
          if (p.d.cat === n.d.cat) { w *= 0.2; if (g < gap * 4.5) w *= 0.02; }  // same colour: never neighbours
          const ratio = Math.max(n.s, p.s) / Math.min(n.s, p.s);
          if (ratio < 1.25) w *= 0.5;                              // same size: keep apart
          score = Math.min(score, g * w);
        }
        if (!ok) continue;
        if (!done.length) score = rnd();
        if (score > bestScore) { bestScore = score; best = [n.x, n.y]; }
      }
      if (!best) return false;
      n.x = best[0]; n.y = best[1];
      done.push(n);
    }
    return true;
  }
  function place() {
    const W = sky.clientWidth, H = sky.clientHeight;
    if (!W || !H) return;
    const total = nodes.reduce((t, n) => t + n.d.size * n.d.size, 0);
    const mob = W < 640;
    let unit = Math.min(Math.sqrt((mob ? 0.4 : 0.47) * W * H / total), 80);
    const gap = mob ? 10 : 14;
    for (let k = 0; k < 30; k++) {
      seed = 23;
      if (scatter(W, H, unit, gap)) break;
      unit *= 0.95;
    }
    nodes.forEach((n) => {
      n.el.classList.toggle('is-up', n.y + n.s / 2 + 44 > H);      // label goes above near the bottom
      if (n !== open) put(n);
    });
    if (open) centre(open);
  }
  function put(n) {
    n.el.style.setProperty('--s', n.s.toFixed(0) + 'px');
    n.el.style.left = (n.x - n.s / 2).toFixed(1) + 'px';
    n.el.style.top = (n.y - n.s / 2).toFixed(1) + 'px';
  }

  /* ---------- The window ---------- */
  const win = document.createElement('div');
  win.className = 'skwin';
  win.setAttribute('role', 'dialog');
  win.setAttribute('aria-labelledby', 'skwin-title');
  win.hidden = true;
  win.innerHTML =
    '<div class="skwin__bar"><span class="skwin__dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
    '<span class="skwin__kind"></span>' +
    '<button class="skwin__x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
    '<div class="skwin__body"><h3 id="skwin-title"></h3><p class="skwin__desc"></p><div class="skwin__used"></div></div>';
  sky.appendChild(win);
  const veil = document.createElement('div');
  veil.className = 'sky__veil';
  sky.prepend(veil);

  let open = null;
  function centre(n) {
    const W = sky.clientWidth;
    const s = Math.min(150, Math.max(96, W * 0.12));
    n.el.style.setProperty('--s', s + 'px');
    n.el.style.left = (W / 2 - s / 2) + 'px';
    n.el.style.top = '22px';
    win.style.top = (22 + s + 18) + 'px';
  }
  function show(n) {
    if (open === n) return hide();
    if (open) { const o = open; o.el.classList.remove('is-open'); o.el.setAttribute('aria-expanded', 'false'); put(o); }
    open = n;
    sky.classList.add('has-open');
    n.el.classList.add('is-open');
    n.el.setAttribute('aria-expanded', 'true');
    centre(n);
    win.style.setProperty('--cc', n.c.color);
    win.querySelector('.skwin__kind').textContent = n.c.name + ' · ' + n.d.kind;
    win.querySelector('h3').textContent = n.d.name;
    win.querySelector('.skwin__desc').textContent = n.d.desc;
    win.querySelector('.skwin__used').innerHTML = n.d.used.length
      ? '<span class="skwin__label">Where I use it</span><ul>' + n.d.used.map((u) => '<li>' + esc(u) + '</li>').join('') + '</ul>'
      : '';
    win.hidden = false;
    win.classList.remove('is-in');
    requestAnimationFrame(() => requestAnimationFrame(() => win.classList.add('is-in')));
    setTimeout(() => win.querySelector('.skwin__x').focus({ preventScroll: true }), reduce ? 0 : 420);
  }
  function hide(quiet) {
    if (!open) return;
    const n = open;
    open = null;
    n.el.classList.remove('is-open');
    n.el.setAttribute('aria-expanded', 'false');
    put(n);
    sky.classList.remove('has-open');
    win.classList.remove('is-in');
    setTimeout(() => { if (!open) win.hidden = true; }, reduce ? 0 : 300);
    if (!quiet) n.el.focus({ preventScroll: true });
  }

  nodes.forEach((n) => n.el.addEventListener('click', (e) => { e.stopPropagation(); show(n); }));
  win.querySelector('.skwin__x').addEventListener('click', () => hide());
  win.addEventListener('click', (e) => e.stopPropagation());
  veil.addEventListener('click', () => hide());
  sky.addEventListener('click', (e) => { if (e.target === sky) hide(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) hide(); });

  const ro = new ResizeObserver(() => place());
  ro.observe(sky);
  place();
})();
