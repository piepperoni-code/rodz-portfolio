/* ==========================================================
   Work deck: fanned project cards + a large project panel.
   Works with main.js filters (they toggle .is-hidden on cards).
   ========================================================== */
(() => {
  'use strict';

  const list = document.querySelector('.cases');
  if (!list) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = window.matchMedia('(max-width: 639px)');
  const ICON = 'img/icons/icons.svg#icon-arrow';
  const CAT = { web: 'Website', app: 'App', software: 'Software' };
  const cards = Array.from(list.querySelectorAll('.case'));
  const titleOf = (c) => c.querySelector('.case__title').textContent.trim();

  function addBackdrop(box, shot) {
    if (!shot) return;
    const src = shot.tagName === 'VIDEO' ? shot.getAttribute('poster') : shot.getAttribute('src');
    if (!src) return;
    const bg = document.createElement('span');
    bg.className = 'media-bg';
    bg.setAttribute('aria-hidden', 'true');
    bg.style.backgroundImage = 'url("' + src + '")';
    box.prepend(bg);
  }

  /* ---------- Recordings: only the front card plays, from the start ---------- */
  let inView = false, lastFront = null, dlg = null;
  const deckVideos = () => cards.map((c) => c.querySelector('video.shot')).filter(Boolean);
  function syncVideos() {
    const front = shown()[active];
    const panelOpen = !!(dlg && dlg.open);
    deckVideos().forEach((v) => {
      const isFront = front && front.contains(v);
      if (isFront && inView && !panelOpen && !reduce) {
        if (lastFront !== front) { try { v.currentTime = 0; } catch (e) {} }
        const p = v.play(); if (p && p.catch) p.catch(() => {});
      } else { v.pause(); }
    });
    lastFront = front || null;
  }
  if ('IntersectionObserver' in window) {
    const vio = new IntersectionObserver((es) => { inView = es.some((e) => e.isIntersecting); syncVideos(); }, { threshold: 0.35 });
    vio.observe(list);
  } else { inView = true; }

  /* ---------- Turn the list into a deck ---------- */
  list.classList.add('is-deck');
  cards.forEach((c) => {
    c.classList.remove('reveal');
    c.classList.add('is-visible');
    c.tabIndex = 0;
    c.setAttribute('role', 'button');
    c.setAttribute('aria-label', 'Open project: ' + titleOf(c));
    const cats = document.createElement('ul');
    cats.className = 'case__cats';
    (c.dataset.category || '').split(/\s+/).filter((k) => CAT[k]).forEach((k) => {
      const li = document.createElement('li');
      li.textContent = CAT[k];
      cats.appendChild(li);
    });
    (c.querySelector('.case__sub') || c.querySelector('.case__title')).after(cats);
    const open = document.createElement('span');
    open.className = 'case__open';
    open.setAttribute('aria-hidden', 'true');
    open.innerHTML = '<svg class="icon"><use href="' + ICON + '"/></svg>';
    const media = c.querySelector('.case__media');
    media.appendChild(open);
    addBackdrop(media, media.querySelector('.shot'));
  });

  const deck = document.createElement('div');
  deck.className = 'deck';
  list.parentNode.insertBefore(deck, list);
  deck.appendChild(list);
  const nav = document.createElement('div');
  nav.className = 'deck__nav';
  nav.innerHTML =
    '<button class="icon-btn deck__prev" type="button" aria-label="Previous project"><svg class="icon" style="transform:rotate(180deg)" aria-hidden="true"><use href="' + ICON + '"/></svg></button>' +
    '<span class="deck__count" aria-live="polite"></span>' +
    '<button class="icon-btn deck__next" type="button" aria-label="Next project"><svg class="icon" aria-hidden="true"><use href="' + ICON + '"/></svg></button>';
  deck.appendChild(nav);
  const hint = document.createElement('p');
  hint.className = 'deck__hint';
  hint.textContent = 'Swipe or use the arrows to browse. Tap a card to read the full story.';
  deck.appendChild(hint);
  const countEl = nav.querySelector('.deck__count');

  let active = 0;
  const shown = () => cards.filter((c) => !c.classList.contains('is-hidden'));

  function layout() {
    const vis = shown();
    if (!vis.length) { countEl.textContent = ''; return; }
    active = Math.max(0, Math.min(active, vis.length - 1));
    const reach = 1; // three cards in view, like the sketch
    cards.forEach((c) => c.classList.remove('is-active', 'is-side', 'is-far'));
    vis.forEach((c, i) => {
      let d = i - active; // wrap around so a card always sits on each side
      const n = vis.length;
      if (n > 2) { if (d > n / 2) d -= n; else if (d < -n / 2) d += n; }
      const a = Math.abs(d);
      c.style.setProperty('--d', Math.max(-3, Math.min(3, d)));
      c.style.setProperty('--a', Math.min(3, a));
      c.classList.add(a === 0 ? 'is-active' : a <= reach ? 'is-side' : 'is-far');
      c.tabIndex = a <= reach ? 0 : -1;
      c.setAttribute('aria-hidden', a <= reach ? 'false' : 'true');
    });
    countEl.innerHTML = '<b>' + (active + 1) + '</b> / ' + vis.length;
    syncVideos();
  }
  function go(step) { active += step; const n = shown().length; active = (active + n) % n; layout(); }
  nav.querySelector('.deck__prev').addEventListener('click', () => go(-1));
  nav.querySelector('.deck__next').addEventListener('click', () => go(1));
  narrow.addEventListener ? narrow.addEventListener('change', layout) : narrow.addListener(layout);

  // filters live in main.js: re-fan the deck after they run
  document.querySelectorAll('.chip[data-filter]').forEach((chip) =>
    chip.addEventListener('click', () => setTimeout(() => { active = 0; layout(); }, 0)));

  /* ---------- Swipe / drag the deck ---------- */
  let startX = 0, dx = 0, dragging = false, moved = false;
  list.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true; moved = false; startX = e.clientX; dx = 0;
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    dx = e.clientX - startX;
    if (Math.abs(dx) > 8) moved = true;
  });
  window.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  });
  list.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); focusActive(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); focusActive(); }
  });
  function focusActive() { const c = shown()[active]; if (c) c.focus({ preventScroll: true }); }

  /* ---------- Opening a card ---------- */
  cards.forEach((c) => {
    c.addEventListener('click', (e) => {
      if (moved) { e.preventDefault(); return; }
      e.preventDefault();
      const i = shown().indexOf(c);
      if (i < 0) return;
      active = i; layout(); openPanel(i);
    });
    c.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const i = shown().indexOf(c); active = i; layout(); openPanel(i); }
    });
  });

  /* ---------- The big panel ---------- */
  dlg = document.createElement('dialog');
  dlg.className = 'case-modal';
  dlg.setAttribute('aria-label', 'Project details');
  dlg.innerHTML =
    '<div class="cm">' +
      '<div class="cm__bar"><span class="cm__count"></span><span class="sp"></span>' +
      '<button class="icon-btn cm__close" type="button" aria-label="Close"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="cm__stage"></div>' +
      '<button class="cm__arrow cm__arrow--prev" type="button" aria-label="Previous project"><svg class="icon" aria-hidden="true"><use href="' + ICON + '"/></svg></button>' +
      '<button class="cm__arrow cm__arrow--next" type="button" aria-label="Next project"><svg class="icon" aria-hidden="true"><use href="' + ICON + '"/></svg></button>' +
    '</div>';
  document.body.appendChild(dlg);
  const stage = dlg.querySelector('.cm__stage');
  const cmCount = dlg.querySelector('.cm__count');
  let cur = 0;

  function render(i, dir) {
    const vis = shown();
    const c = vis[i];
    if (!c) return;
    cur = i;
    const slide = document.createElement('article');
    slide.className = 'cm__slide' + (dir && !reduce ? (dir > 0 ? ' from-right' : ' from-left') : '');
    const media = document.createElement('div');
    media.className = 'cm__media';
    const shot = c.querySelector('.case__media .shot');
    if (shot) {
      const el = shot.cloneNode(true);
      el.className = 'shot';
      if (el.tagName === 'VIDEO') {
        el.muted = true; el.loop = true; el.playsInline = true; el.preload = 'auto';
        if (!reduce) { el.autoplay = true; requestAnimationFrame(() => { const p = el.play(); if (p && p.catch) p.catch(() => {}); }); }
        el.controls = reduce;
      } else { el.loading = 'eager'; }
      media.appendChild(el);
      addBackdrop(media, el);
    }
    const label = c.querySelector('.card__label');
    if (label) media.appendChild(label.cloneNode(true));
    const body = document.createElement('div');
    body.className = 'cm__body';
    const src = c.querySelector('.case__body');
    Array.from(src.children).forEach((el) => body.appendChild(el.cloneNode(true)));
    const link = c.querySelector('.card__link');
    if (link) {
      const a = document.createElement('a');
      a.className = 'btn btn--primary cm__visit';
      a.href = link.href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.innerHTML = '<span class="btn__label">Visit the website</span><svg class="icon" aria-hidden="true"><use href="' + ICON + '"/></svg>';
      body.appendChild(a);
    }
    slide.append(media, body);
    stage.replaceChildren(slide);
    stage.scrollTop = 0;
    cmCount.textContent = (i + 1) + ' / ' + vis.length + ' · ' + titleOf(c);
    dlg.setAttribute('aria-label', titleOf(c));
    active = i; layout();
  }
  function step(n) { const len = shown().length; render((cur + n + len) % len, n); }
  function openPanel(i) {
    render(i, 0);
    if (!dlg.open) {
      try { dlg.showModal(); } catch (err) { dlg.setAttribute('open', ''); }
      document.body.classList.add('is-locked');
      syncVideos();
      dlg.querySelector('.cm__close').focus({ preventScroll: true });
    }
  }
  function closePanel() { if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', () => {
    stage.replaceChildren();
    lastFront = null; syncVideos();
    document.body.classList.remove('is-locked');
    focusActive();
  });
  dlg.querySelector('.cm__close').addEventListener('click', closePanel);
  dlg.querySelector('.cm__arrow--prev').addEventListener('click', () => step(-1));
  dlg.querySelector('.cm__arrow--next').addEventListener('click', () => step(1));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closePanel(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });
  let sx = 0, sy = 0;
  stage.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0];
    const ddx = t.clientX - sx, ddy = t.clientY - sy;
    if (Math.abs(ddx) > 60 && Math.abs(ddx) > Math.abs(ddy) * 1.5) step(ddx < 0 ? 1 : -1);
  }, { passive: true });

  layout();
})();
