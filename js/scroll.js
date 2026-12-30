/* ==========================================================
   Scroll layer (GSAP + ScrollTrigger). Every effect is tied to
   the scrollbar, so it plays forwards and backwards as you scroll.
   - Hero drifts back and blurs as you leave it
   - The tools band speeds up, reverses and leans with your scroll
   - Key sentences light up word by word
   - About photo rises and straightens
   - Service cards flip up in 3D, row by row
   - The case deck fans open
   - Skill logos fly in from all sides and assemble
   - The process stage tilts up from the floor
   - The Why me cards rise in a wave
   - Contact photo rises and the speech bubble pops
   Skipped entirely for reduced motion, or if GSAP can't load.
   ========================================================== */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  let tries = 0;
  (function wait() {
    if (window.gsap && window.ScrollTrigger) { try { start(); } catch (e) { console.warn('scroll layer off:', e); } return; }
    if (++tries < 40) setTimeout(wait, 100);
  })();

  // GSAP takes over an element: show it (no CSS fade) and drop its CSS transform transitions
  function own(els) {
    els.forEach((el) => { el.classList.add('is-visible', 'sx'); });
    return els;
  }

  function start() {
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    document.documentElement.classList.add('has-scrollfx');
    const mobile = window.innerWidth < 640;
    const rnd = (a, b) => a + Math.random() * (b - a);

    /* ---- Hero: the camera pulls back as you leave ----
       Worked out from the live scroll position on every frame (not from
       measurements taken at load), so at the top it is always fully visible. */
    const hero = $('.hero'), heroBox = $('.hero > .container'), cue = $('.hero .scroll-cue');
    if (hero && heroBox) {
      const tl = gsap.timeline({ paused: true })
        .to(heroBox, { y: -90, scale: 0.92, opacity: 0.1, filter: 'blur(8px)', ease: 'none', duration: 1 }, 0);
      if (cue) tl.to(cue, { opacity: 0, y: 20, ease: 'none', duration: 0.25 }, 0);
      let shown = 0;
      gsap.ticker.add(() => {
        const h = hero.offsetHeight;
        const p = h > 50 ? gsap.utils.clamp(0, 1, (window.scrollY - hero.offsetTop) / h) : 0;
        shown += (p - shown) * 0.18;                 // a little smoothing, like scrub
        if (Math.abs(p - shown) < 0.0005) shown = p;
        if (tl.progress() !== shown) tl.progress(shown);
      });
    }

    /* ---- Tools band: speed and direction follow the scroll, and it leans ---- */
    const band = $('.marquee'), track = $('.marquee__track');
    if (band && track) {
      const anims = track.getAnimations ? track.getAnimations() : [];
      // start far into the loop so it can also run backwards without reaching the start
      anims.forEach((a) => { const d = a.effect && a.effect.getComputedTiming().duration; if (d) a.currentTime = d * 400; });
      const lean = gsap.quickTo(band, 'skewX', { duration: 0.5, ease: 'power3' });
      let rate = 1, target = 1;
      ScrollTrigger.create({
        trigger: band, start: 'top bottom', end: 'bottom top',
        onUpdate: (self) => {
          const v = self.getVelocity();
          lean(gsap.utils.clamp(-10, 10, v / -250));
          target = (self.direction < 0 ? -1 : 1) * gsap.utils.clamp(1, 6, 1 + Math.abs(v) / 400);
        }
      });
      gsap.ticker.add(() => {
        target += ((target > 0 ? 1 : -1) - target) * 0.04;     // ease back to normal speed
        rate += (target - rate) * 0.12;
        anims.forEach((a) => { a.playbackRate = rate; });
      });
    }

    /* ---- Sentences light up word by word ---- */
    $$('#about .lead, #services .intro').forEach((p) => {
      own([p]);
      const words = [];
      Array.from(p.childNodes).forEach((n) => {
        if (n.nodeType !== 3) { words.push(n); n.classList && n.classList.add('sw'); return; }
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span'); w.className = 'sw'; w.textContent = part; frag.appendChild(w); words.push(w);
        });
        p.replaceChild(frag, n);
      });
      p.setAttribute('aria-label', p.textContent.replace(/\s+/g, ' ').trim());
      gsap.fromTo(words, { opacity: 0.16 }, {
        opacity: 1, stagger: 0.1, ease: 'none',
        scrollTrigger: { trigger: p, start: 'top 88%', end: 'bottom 52%', scrub: true }
      });
    });

    /* ---- About photo rises and straightens; the cutout drifts inside it ---- */
    const aboutPhoto = $('.about__photo');
    if (aboutPhoto) {
      own([aboutPhoto]);
      gsap.fromTo(aboutPhoto, { y: 120, rotation: -6, scale: 0.9, opacity: 0.2 }, {
        y: 0, rotation: 0, scale: 1, opacity: 1, ease: 'power2.out',
        scrollTrigger: { trigger: '#about', start: 'top 85%', end: 'top 25%', scrub: 0.8 }
      });
    }

    /* ---- Services: rows slide in one by one, the panel tilts up ---- */
    const svcRows = $$('#services .svc__item');
    if (svcRows.length) {
      own([$('#services .svc')]);
      svcRows.forEach((r, i) => {
        gsap.fromTo(r, { x: -60, opacity: 0 }, { x: 0, opacity: 1, ease: 'power2.out',
          scrollTrigger: { trigger: r, start: 'top 96%', end: 'top 78%', scrub: 0.5 } });
      });
      const pan = $('#services .svc__panel');
      if (pan && getComputedStyle(pan).display !== 'none') gsap.fromTo(pan, { rotationY: -18, x: 60, opacity: 0, transformPerspective: 1200 }, { rotationY: 0, x: 0, opacity: 1, ease: 'power2.out',
        scrollTrigger: { trigger: '#services .svc', start: 'top 90%', end: 'top 45%', scrub: 0.7 } });
    }

    /* ---- The case deck fans open ---- */
    const deck = $('.cases.is-deck') || $('.cases');
    if (deck) {
      gsap.fromTo(deck, { '--fan': 0, scale: 0.86, opacity: 0.4 }, {
        '--fan': 1, scale: 1, opacity: 1, ease: 'power2.out',
        scrollTrigger: { trigger: deck, start: 'top 95%', end: 'top 40%', scrub: 0.7 }
      });
    }

    /* ---- Skill logos fly in and assemble ---- */
    const sky = $('#sky');
    const bubs = $$('#sky .bub');
    if (sky && bubs.length) {
      const W = sky.clientWidth;
      bubs.forEach((b) => {
        const cx = b.offsetLeft + b.offsetWidth / 2 - W / 2;
        gsap.fromTo(b, {
          x: cx * rnd(0.6, 1.4) + rnd(-140, 140), y: rnd(160, 420), scale: 0, rotation: rnd(-90, 90)
        }, {
          x: 0, y: 0, scale: 1, rotation: 0, ease: 'power3.out',
          scrollTrigger: { trigger: sky, start: `top ${rnd(100, 112)}%`, end: `top ${rnd(22, 34)}%`, scrub: 0.9 }
        });
      });
    }

    /* ---- Process: the stage tilts up from the floor, the steps pop in ---- */
    const stage = $('.proc__stage');
    if (stage) {
      own([$('#proc')]);
      gsap.fromTo(stage, { rotationX: 28, y: 110, scale: 0.9, opacity: 0.3, transformPerspective: 1200, transformOrigin: '50% 100%' }, {
        rotationX: 0, y: 0, scale: 1, opacity: 1, ease: 'power2.out',
        scrollTrigger: { trigger: '#proc', start: 'top 92%', end: 'top 35%', scrub: 0.7 }
      });
      gsap.fromTo('.proc__node', { scale: 0, rotation: -120 }, {
        scale: 1, rotation: 0, stagger: 0.12, ease: 'back.out(2)',
        scrollTrigger: { trigger: '.proc__rail', start: 'top 92%', end: 'top 62%', scrub: 0.6 }
      });
    }

    /* ---- Why me: a wave of cards ---- */
    const wcards = own($$('.wcard'));
    wcards.forEach((c, i) => {
      const big = c.classList.contains('wcard--a');
      gsap.fromTo(c, big ? { x: -120, opacity: 0, scale: 0.94 } : { y: 120 + (i % 3) * 30, opacity: 0, scale: 0.9, rotation: (i % 2 ? 3 : -3) }, {
        x: 0, y: 0, opacity: 1, scale: 1, rotation: 0, ease: 'power2.out',
        scrollTrigger: { trigger: c, start: `top ${100 - (i % 3) * 3}%`, end: `top ${68 - (i % 3) * 3}%`, scrub: 0.6 }
      });
    });

    /* ---- Contact: the photo rises, the bubble pops ---- */
    const cPhoto = $('.contact__photo');
    if (cPhoto) {
      own([cPhoto]);
      gsap.fromTo(cPhoto, { y: 140, scale: 0.88, opacity: 0.2 }, {
        y: 0, scale: 1, opacity: 1, ease: 'power2.out',
        scrollTrigger: { trigger: cPhoto, start: 'top 98%', end: 'top 50%', scrub: 0.7 }
      });
      const talk = $('.talk', cPhoto);
      if (talk) gsap.fromTo(talk, { scale: 0, rotation: -25, transformOrigin: '0% 100%' }, {
        scale: 1, rotation: 0, ease: 'back.out(2.4)',
        scrollTrigger: { trigger: cPhoto, start: 'top 62%', end: 'top 46%', scrub: 0.5 }
      });
    }

    // fonts and media can change heights after load
    window.addEventListener('load', () => ScrollTrigger.refresh());
    setTimeout(() => ScrollTrigger.refresh(), 1500);
  }
})();
