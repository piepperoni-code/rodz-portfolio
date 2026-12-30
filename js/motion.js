/* ==========================================================
   Motion layer: subtle, seamless extras on top of main.js.
   Word cascade in the hero, rotating "Clients call me to" line,
   count-up numbers, pointer glow on cards and the hero light.
   Nothing here is needed for the page to work.
   ========================================================== */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- Page fades in once the loader is done ---------- */
  function ready() { if (!root.classList.contains('cine-hold')) root.classList.add('is-ready'); } // the opening title calls it itself
  if (document.readyState === 'complete') setTimeout(ready, 200);
  else window.addEventListener('load', () => setTimeout(ready, 200), { once: true });
  setTimeout(ready, 900);

  /* ---------- Hero title: wrap each word so it can rise in ---------- */
  function splitWords(el) {
    let n = 0;
    const out = document.createDocumentFragment();
    Array.from(el.childNodes).forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { out.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span');
          w.className = 'w';
          w.style.setProperty('--w', n++);
          w.textContent = part;
          out.appendChild(w);
        });
      } else {
        // an element like the highlighted word moves as one piece
        node.classList.add('w');
        node.style.setProperty('--w', n++);
        out.appendChild(node);
      }
    });
    el.textContent = '';
    el.appendChild(out);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  }
  $$('[data-split]').forEach((el) => {
    splitWords(el);
    if (reduce) { el.classList.add('is-in'); return; }
    // start as soon as the page is visible
    const go = () => requestAnimationFrame(() => el.classList.add('is-in'));
    if (root.classList.contains('is-ready')) go();
    else new MutationObserver((m, o) => {
      if (root.classList.contains('is-ready')) { o.disconnect(); go(); }
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
  });

  /* ---------- "Clients call me to ..." rotator ---------- */
  $$('.rotator').forEach((box) => {
    const words = (box.dataset.words || '').split('|').filter(Boolean);
    if (words.length < 2 || reduce) return;
    let i = 0;
    let cur = $('.rotator__word', box);
    setInterval(() => {
      if (document.hidden) return;
      i = (i + 1) % words.length;
      const next = document.createElement('span');
      next.className = 'rotator__word is-in';
      next.textContent = words[i];
      box.appendChild(next);
      const old = cur;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        next.classList.remove('is-in');
        old.classList.add('is-out');
      }));
      setTimeout(() => old.remove(), 700);
      cur = next;
    }, 2600);
  });

  /* ---------- Count-up numbers ---------- */
  const nums = $$('[data-count]');
  function countUp(el) {
    const end = parseInt(el.dataset.count, 10) || 0;
    if (reduce) { el.textContent = end; return; }
    const dur = 1400;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(end * eased);
      if (p < 1) requestAnimationFrame(tick);
    };
    el.textContent = '0';
    requestAnimationFrame(tick);
  }
  if (nums.length) {
    if ('IntersectionObserver' in window) {
      const numObs = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          countUp(e.target);
          numObs.unobserve(e.target);
        });
      }, { threshold: 0.6 });
      nums.forEach((el) => numObs.observe(el));
    }
  }

  /* ---------- Pointer glow on cards, light in the hero ---------- */
  if (fine && !reduce) {
    $$('.tilt, .case').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    });

    const hero = $('.hero');
    const light = $('.spotlight');
    if (hero && light) {
      let tx = 70, ty = 30, x = 70, y = 30, raf = 0;
      const step = () => {
        x += (tx - x) * 0.08;
        y += (ty - y) * 0.08;
        light.style.setProperty('--sx', x.toFixed(2) + '%');
        light.style.setProperty('--sy', y.toFixed(2) + '%');
        raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.1 ? requestAnimationFrame(step) : 0;
      };
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        tx = (e.clientX - r.left) / r.width * 100;
        ty = (e.clientY - r.top) / r.height * 100;
        if (!raf) raf = requestAnimationFrame(step);
      });
    }
  }
})();

/* Screenshots fade in once they have loaded */
(() => {
  document.querySelectorAll('img.shot').forEach((img) => {
    const done = () => img.classList.add('is-loaded');
    if (img.complete && img.naturalWidth) done();
    else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); }
  });
})();
