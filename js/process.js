/* Process stepper: tabs on the rail, one panel at a time, and a
   walkthrough that moves on by itself while the section is in view.
   It stops for good once the visitor takes over. */
(() => {
  'use strict';
  const root = document.getElementById('proc');
  if (!root) return;
  const steps = [...root.querySelectorAll('.proc__step')];
  const panels = [...root.querySelectorAll('.proc__panel')];
  const fill = root.querySelector('.proc__fill');
  const play = root.querySelector('.proc__play');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const n = steps.length;
  let cur = 0, auto = !reduce, inView = false, hovering = false;
  root.classList.add('is-ready');

  function go(i, user) {
    i = (i + n) % n;
    if (user) stopAuto();
    if (i === cur && panels[i].classList.contains('is-active')) { restartRing(); return; }
    const dir = i > cur || (cur === n - 1 && i === 0 && !user) ? 1 : -1;
    root.style.setProperty('--dir', dir);
    const old = panels[cur];
    old.classList.remove('is-active');
    old.classList.add('is-leaving');
    setTimeout(() => old.classList.remove('is-leaving'), 650);
    cur = i;
    panels[i].classList.add('is-active');
    steps.forEach((s, k) => {
      const on = k === i;
      s.setAttribute('aria-selected', String(on));
      s.tabIndex = on ? 0 : -1;
      s.classList.toggle('is-done', k < i);
    });
    fill.style.setProperty('--p', (i / (n - 1) * 100) + '%');
    restartRing();
  }
  function restartRing() {
    const r = steps[cur].querySelector('.proc__ring');
    r.style.animation = 'none'; void r.getBoundingClientRect(); r.style.animation = '';
  }
  function sync() {
    root.classList.toggle('is-auto', auto);
    root.classList.toggle('is-paused', !inView || hovering);
    play.setAttribute('aria-label', auto ? 'Pause the walkthrough' : 'Play the walkthrough');
    play.setAttribute('aria-pressed', String(!auto));
  }
  function stopAuto() { auto = false; sync(); }

  // the ring on the current step is the timer: when it fills, move on
  steps.forEach((s) => s.querySelector('.proc__ring').addEventListener('animationend', () => { if (auto) go(cur + 1); }));

  steps.forEach((s, k) => {
    s.addEventListener('click', () => go(k, true));
    s.addEventListener('keydown', (e) => {
      const m = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (m) { e.preventDefault(); go(cur + m, true); steps[cur].focus(); }
      if (e.key === 'Home') { e.preventDefault(); go(0, true); steps[0].focus(); }
      if (e.key === 'End') { e.preventDefault(); go(n - 1, true); steps[n - 1].focus(); }
    });
  });
  root.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(cur + Number(b.dataset.go), true)));
  play.addEventListener('click', () => {
    auto = !auto; sync();
    if (auto) { if (cur === n - 1) go(0); else restartRing(); }
  });

  // pause while the pointer rests on the step being read
  const stage = root.querySelector('.proc__stage');
  stage.addEventListener('mouseenter', () => { hovering = true; sync(); });
  stage.addEventListener('mouseleave', () => { hovering = false; sync(); });

  // swipe between steps
  let sx = null, sy = null;
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } });
  stage.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) go(cur + (dx < 0 ? 1 : -1), true);
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => { inView = es[0].isIntersecting; sync(); }, { threshold: 0.45 }).observe(root);
  } else inView = true;
  fill.style.setProperty('--p', '0%');
  sync();
})();
