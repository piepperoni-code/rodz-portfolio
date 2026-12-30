/* Cinematic layer: opens the curtain at the right moment (or on Skip),
   and wraps each section title for its scene-cut wipe. */
(() => {
  'use strict';
  const root = document.documentElement;
  const cine = document.querySelector('.cine');

  // scene cuts: <h2><span class="cut"><span class="cut__txt">Title</span><span class="cut__bar"></span></span></h2>
  document.querySelectorAll('.section-head h2').forEach((h) => {
    if (h.querySelector('.cut')) return;
    const cut = document.createElement('span');
    cut.className = 'cut';
    const txt = document.createElement('span');
    txt.className = 'cut__txt';
    while (h.firstChild) txt.appendChild(h.firstChild);
    const bar = document.createElement('span');
    bar.className = 'cut__bar';
    bar.setAttribute('aria-hidden', 'true');
    cut.append(txt, bar);
    h.appendChild(cut);
  });

  // Replay intro: reload from the top and play the full opening
  const replay = document.querySelector('.replay');
  if (replay) replay.addEventListener('click', () => {
    try { sessionStorage.setItem('cineReplay', '1'); } catch (e) {}
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    // drop any #section from the address, or the reload would jump back to it
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    window.scrollTo(0, 0);
    location.reload();
  });

  // after a replay: start at the very top, even if the browser tries to restore the old spot
  if (window.__cineReplay) {
    const top = () => window.scrollTo(0, 0);
    top(); requestAnimationFrame(top);
    window.addEventListener('load', () => { top(); setTimeout(top, 50); }, { once: true });
    setTimeout(() => { if ('scrollRestoration' in history) history.scrollRestoration = 'auto'; }, 1500);
  }

  if (!cine || !root.classList.contains('cine-hold')) { if (cine) cine.remove(); return; }

  /* The rocket eats the titles: when its nose reaches a letter, the letter
     is pulled into the nose. Timing comes from the rocket's own CSS animation. */
  const rocket = cine.querySelector('.cine__rocket');
  if (rocket && !root.classList.contains('cine-quick') && rocket.getAnimations) {
    const fly = rocket.getAnimations().find((a) => a.animationName === 'rk-path');
    if (fly) fly.ready.then(() => {
      const t = fly.effect.getComputedTiming();
      const vw = window.innerWidth, W = rocket.offsetWidth;
      const nose = 0.97 * W;                       // where the nose sits inside the rocket box
      const rr = rocket.getBoundingClientRect();
      const noseY = rr.top + rr.height / 2;             // letters are pulled into the nose
      const start = (fly.startTime || 0) + (t.delay || 0);
      cine.querySelectorAll('.cine__title .ch, .cine__sub .sc').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width) return;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        // for the first 58% the rocket's left edge goes steadily from -W to 92vw - 0.97W,
        // so its nose goes from just off-screen to 92% across
        const p = 0.58 * (cx - nose + W) / (0.92 * vw - nose + W);
        const at = start + gsapClamp(p) * t.duration - 40;
        const wait = Math.max(0, at - document.timeline.currentTime);
        el.animate([
          { transform: 'translate(0, 0) scale(1)', opacity: 1, filter: 'blur(0)' },
          { transform: `translate(${Math.min(40, r.width)}px, ${(noseY - cy) * 0.9}px) scale(.08)`, opacity: 0, filter: 'blur(3px)' }
        ], { delay: wait, duration: 220, easing: 'cubic-bezier(.5, 0, .9, .5)', fill: 'forwards' });
      });
    }).catch(() => {});
  }
  function gsapClamp(v) { return Math.max(0, Math.min(1, v)); }

  let opened = false;
  function open() {
    if (opened) return;
    opened = true;
    cine.classList.add('is-closing');          // keep it on screen while the halves slide away
    root.classList.remove('cine-hold');
    root.classList.add('is-ready');            // the hero starts its own entrance now
    setTimeout(() => cine.remove(), 1200);
  }
  const at = parseFloat(getComputedStyle(root).getPropertyValue('--ci-open')) * 1000 || 2750;
  setTimeout(open, Math.max(0, at - performance.now()));

  const skip = cine.querySelector('.cine__skip');
  skip.tabIndex = 0;
  const doSkip = () => { cine.classList.add('is-skip'); open(); };
  skip.addEventListener('click', doSkip);
  document.addEventListener('keydown', function k(e) {
    if (e.key === 'Escape' && !opened) { doSkip(); document.removeEventListener('keydown', k); }
  });
})();
