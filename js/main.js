/* ==========================================================
   Sample Portfolio: main script (vanilla JS + optional GSAP)
   Everything works without GSAP; GSAP only adds polish.
   Hooks: .progress span, .to-top, .footer__top, .loader, [data-copy],
   .tooltip, #copy-status, .email, .burger, .menu, .nav__link, .timeline,
   .shape, form #f-name / #f-email / #f-message with #f-*-err.
   ========================================================== */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const body = document.body;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  // Set to true if you want the nav to slide away when scrolling down.
  const HIDE_NAV_ON_SCROLL = true;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  root.classList.add('js'); // fallback; index.html should also set it inline in <head>

  /* ---------- Loader (never locks scroll, gone in 800ms at most) ---------- */
  const loader = $('.loader');
  let loaderDone = false;
  function hideLoader() {
    if (loaderDone) return;
    loaderDone = true;
    if (loader) loader.classList.add('is-done');
  }
  if (document.readyState === 'complete') hideLoader();
  else window.addEventListener('load', hideLoader, { once: true });
  setTimeout(hideLoader, 800);

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    const items = $$('.reveal');
    // stagger index (max 6 steps) among .reveal siblings, unless already set in HTML
    const counts = new Map();
    items.forEach((el) => {
      if (el.style.getPropertyValue('--i')) return;
      const n = counts.get(el.parentNode) || 0;
      el.style.setProperty('--i', Math.min(n, 5));
      counts.set(el.parentNode, n + 1);
    });
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    items.forEach((el) => io.observe(el));
  }

  /* ---------- Timeline: structure fix (line out of the <ol>) ---------- */
  let tlWrap = null;
  let tlSpan = null;
  function initTimelineMarkup() {
    const ol = $('.timeline');
    if (!ol) return;
    // remove any phantom decorative <li> / child line from the old markup
    $$(':scope > .timeline__line', ol).forEach((n) => n.remove());
    let wrap = ol.closest('.timeline-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'timeline-wrap';
      ol.parentNode.insertBefore(wrap, ol);
      wrap.appendChild(ol);
    }
    let line = $('.timeline__line', wrap);
    if (!line) {
      line = document.createElement('div');
      line.className = 'timeline__line';
      line.setAttribute('aria-hidden', 'true');
      line.innerHTML = '<span></span>';
      wrap.insertBefore(line, ol);
    }
    tlWrap = wrap;
    tlSpan = $('span', line);
    // dots pop when each item is revealed
    $$('.t-item', ol).forEach((li) => li.classList.add('reveal'));
  }

  /* ---------- Scroll state (one rAF-throttled handler) ---------- */
  const nav = $('.nav');
  const bar = $('.progress span');
  const toTop = $('.to-top');
  const cue = $('.scroll-cue');
  let lastY = window.scrollY;
  let ticking = false;
  let programmaticUntil = 0;
  let onScrollExtras = []; // GSAP hooks (parallax, timeline)

  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const max = Math.max(1, root.scrollHeight - window.innerHeight);

    if (bar && !reduce) bar.style.transform = 'scaleX(' + clamp(y / max, 0, 1).toFixed(4) + ')';
    if (nav) {
      nav.classList.toggle('is-scrolled', y > 40);
      if (HIDE_NAV_ON_SCROLL) {
        // hide while scrolling down, show again on a real scroll up (not a tiny nudge)
        const menuOpen = body.classList.contains('is-locked');
        const busy = performance.now() < programmaticUntil;
        const dy = y - lastY;
        let hidden = nav.classList.contains('is-hidden');
        if (y < 160 || menuOpen) hidden = false;
        else if (!busy && dy > 6) hidden = true;
        else if (dy < -6) hidden = false;
        nav.classList.toggle('is-hidden', hidden);
        root.classList.toggle('nav-hidden', hidden);   // lets the side menu show the logo
      }
    }
    if (toTop) toTop.classList.toggle('is-visible', y > 600);
    if (cue) cue.classList.toggle('is-hidden', y > 80);
    onScrollExtras.forEach((fn) => fn(y));
    lastY = y;
  }
  function requestTick() {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }
  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick);

  /* ---------- Anchors, back to top ---------- */
  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (href === '#' || href === '#home' || href === '#top') {
      e.preventDefault(); // placeholder or home: go to top, no jump
      setMenu(false);
      programmaticUntil = performance.now() + 1200;
      scrollToTop();
      return;
    }
    if ($(href)) {
      programmaticUntil = performance.now() + 1200;
      setMenu(false); // unlock scroll before the native smooth scroll starts
    }
  });
  [toTop, $('.footer__top')].forEach((el) => {
    if (!el) return;
    el.addEventListener('click', (e) => {
      e.preventDefault();
      programmaticUntil = performance.now() + 1200;
      scrollToTop();
    });
  });

  /* ---------- Mobile menu ---------- */
  const burger = $('.burger');
  const menu = $('.menu');
  function setMenu(open) {
    if (!burger || !menu) return;
    if (burger.getAttribute('aria-expanded') === String(open)) return;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    body.classList.toggle('is-locked', open);
    if (open) {
      const first = $('a', menu);
      if (first) setTimeout(() => first.focus({ preventScroll: true }), 50);
    }
  }
  if (burger && menu) {
    $$('.menu__links a', menu).forEach((a, i) => a.style.setProperty('--i', i));
    menu.setAttribute('aria-hidden', 'true');
    burger.addEventListener('click', () =>
      setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (e) => {
      if (burger.getAttribute('aria-expanded') !== 'true') return;
      if (e.key === 'Escape') { setMenu(false); burger.focus(); return; }
      if (e.key !== 'Tab') return;
      const f = [burger, ...$$('a[href], button:not([disabled])', menu)];
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    // Release the scroll lock if the window grows past the menu breakpoint
    const desktopMq = window.matchMedia('(min-width: 768px)');
    const onBreakpoint = (m) => { if (m.matches) setMenu(false); };
    if (desktopMq.addEventListener) desktopMq.addEventListener('change', onBreakpoint);
    else if (desktopMq.addListener) desktopMq.addListener(onBreakpoint); // older Safari
  }

  /* ---------- Scrollspy (About, Projects, Skills, Experience) ---------- */
  function initScrollspy() {
    if (!('IntersectionObserver' in window)) return;
    const links = $$('.nav__link, .menu__links a');
    const ids = new Set(links.map((a) => (a.getAttribute('href') || '').replace('#', '')).filter(Boolean));
    // also watch home and contact so the highlight clears when they are in view
    ['home', 'contact'].forEach((id) => { if ($('#' + id)) ids.add(id); });
    const sections = Array.from(ids).map((id) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const id = e.target.id;
        links.forEach((a) => {
          if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => io.observe(s));
  }

  /* ---------- Copy email (clipboard API, execCommand fallback, aria-live) ---------- */
  function initCopy() {
    const btn = $('[data-copy]');
    if (!btn) return;
    const tip = $('.tooltip', btn.parentNode) || $('.tooltip');
    const status = $('#copy-status');
    let timer;
    const announce = (ok) => {
      if (status) {
        status.textContent = '';
        // a short delay makes screen readers announce a repeated message
        setTimeout(() => {
          status.textContent = ok
            ? 'Email address copied'
            : 'Could not copy. Please select the address and copy it manually.';
        }, 50);
      }
      if (tip) {
        tip.textContent = ok ? 'Copied' : 'Press Ctrl+C';
        tip.classList.add('is-on');
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (tip) tip.classList.remove('is-on');
        if (status) status.textContent = '';
      }, 1600);
    };
    function legacyCopy(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.setAttribute('aria-hidden', 'true');
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      ta.remove();
      return ok;
    }
    btn.addEventListener('click', async () => {
      const emailEl = $('.email');
      const text = (btn.getAttribute('data-copy') || (emailEl ? emailEl.textContent : '')).trim();
      if (!text) return;
      let ok = false;
      if (navigator.clipboard && window.isSecureContext) {
        try { await navigator.clipboard.writeText(text); ok = true; } catch (err) { ok = false; }
      }
      if (!ok) ok = legacyCopy(text);
      announce(ok);
    });
  }

  /* ---------- Project filters ---------- */
  function initFilters() {
    const chips = $$('.chip[data-filter]');
    const cards = $$('.card');
    if (!chips.length || !cards.length) return;
    chips.forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.classList.contains('is-active')));
      chip.addEventListener('click', () => {
        const f = chip.dataset.filter;
        chips.forEach((c) => {
          c.classList.toggle('is-active', c === chip);
          c.setAttribute('aria-pressed', String(c === chip));
        });
        cards.forEach((card) => {
          const cat = card.dataset.cat || card.dataset.category || '';
          const show = f === 'all' || cat.toLowerCase().split(/\s+/).includes(f.toLowerCase());
          card.classList.toggle('is-hidden', !show);
          if (show && !reduce) {
            card.classList.remove('pop');
            void card.offsetWidth;
            card.classList.add('pop');
          }
        });
      });
    });
    cards.forEach((c) => c.addEventListener('animationend', () => c.classList.remove('pop')));
  }

  /* ---------- Card links: only block placeholder "#" ---------- */
  $$('.card__link').forEach((a) => {
    if (a.getAttribute('href') === '#') a.addEventListener('click', (e) => e.preventDefault());
  });

  /* ---------- Contact form ---------- */
  function initForm() {
    const form = $('.form-card form');
    if (!form) return;
    form.noValidate = true;
    const fields = [
      { id: 'f-name', msg: 'Please enter your name.', test: (v) => v.trim().length > 0 },
      { id: 'f-email', msg: 'Please enter a valid email address.', test: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) },
      { id: 'f-message', msg: 'Please write a short message.', test: (v) => v.trim().length > 0 }
    ].map((f) => ({ ...f, input: document.getElementById(f.id), err: document.getElementById(f.id + '-err') }))
     .filter((f) => f.input);

    const success = $('.form-success');
    const fail = $('.form-fail');
    const submit = $('button[type="submit"]', form);

    function setError(f, on) {
      f.input.setAttribute('aria-invalid', on ? 'true' : 'false');
      if (!f.err) return;
      const desc = (f.input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
      if (!desc.includes(f.err.id)) f.input.setAttribute('aria-describedby', desc.concat(f.err.id).join(' '));
      if (on && !f.err.textContent.trim()) f.err.textContent = f.msg;
      f.err.hidden = !on;
    }
    fields.forEach((f) => {
      if (f.err) f.err.hidden = true;
      f.input.addEventListener('input', () => {
        if (f.input.getAttribute('aria-invalid') === 'true' && f.test(f.input.value)) setError(f, false);
      });
      f.input.addEventListener('blur', () => {
        if (f.input.value !== '') setError(f, !f.test(f.input.value));
      });
    });

    function showFail(p, text) {
      if (!fail) return;
      const t = $('.form-fail__text', fail), a = $('.form-fail__mail', fail);
      if (t) t.textContent = text || "Your message couldn't be sent from here. You can send it from your email app instead.";
      if (a) {
        const body = 'Name: ' + p.name + '\nEmail: ' + p.email + '\nNeeds: ' + p.services + '\nWhen: ' + p.timeline + '\n\n' + p.message;
        a.href = 'mailto:rodz.offbznz@gmail.com?subject=' + encodeURIComponent(p._subject) + '&body=' + encodeURIComponent(body);
      }
      fail.hidden = false;
    }
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (fail) fail.hidden = true;
      let firstBad = null;
      fields.forEach((f) => {
        const bad = !f.test(f.input.value);
        setError(f, bad);
        if (bad && !firstBad) firstBad = f.input;
      });
      if (firstBad) { firstBad.focus(); return; }

      if (submit) {
        submit.classList.add('is-loading');
        submit.setAttribute('aria-busy', 'true');
        submit.disabled = true;
      }
      const done = () => {
        if (submit) {
          submit.classList.remove('is-loading');
          submit.removeAttribute('aria-busy');
          submit.disabled = false;
        }
      };
      const data = new FormData(form);
      const payload = {
        access_key: data.get('access_key'),
        name: data.get('name'),
        email: data.get('email'),
        services: data.getAll('service').join(', ') || 'Not chosen',
        timeline: data.get('timeline') || 'Not chosen',
        message: data.get('message'),
        subject: 'New portfolio enquiry from ' + data.get('name'),
        from_name: 'Rodel Rodriguez portfolio',
        botcheck: !!data.get('botcheck'),
        _subject: 'New portfolio enquiry from ' + data.get('name')
      };
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then((r) => r.json().catch(() => ({})).then((res) => ({ ok: r.ok, res })))
        .then(({ ok, res }) => {
          if (!ok || !res || res.success !== true) throw new Error((res && res.message) || 'failed');
          done();
          const reveal = () => {
            form.reset();
            fields.forEach((f) => setError(f, false));
            if (success) {
              form.hidden = true;
              success.hidden = false;
              success.setAttribute('tabindex', '-1');
              success.focus({ preventScroll: true });
            }
          };
          // Power surge: spark round the card, charged edge, ring of light, then the thank-you
          if (window.powerSurge && !reduce) window.powerSurge(form.closest('.form-card'), submit, form).then(reveal);
          else reveal();
        })
        .catch(() => { done(); showFail(payload); });
    });
  }

  /* ---------- Click ripple (skipped under reduced motion) ---------- */
  function initRipple() {
    if (reduce) return;
    document.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('.btn');
      if (!btn || btn.disabled) return;
      const r = btn.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 2;
      const s = document.createElement('span');
      s.className = 'ripple';
      s.style.width = s.style.height = size + 'px';
      s.style.left = e.clientX - r.left - size / 2 + 'px';
      s.style.top = e.clientY - r.top - size / 2 + 'px';
      btn.appendChild(s);
      s.addEventListener('animationend', () => s.remove(), { once: true });
      setTimeout(() => s.remove(), 900);
    });
  }

  /* ---------- GSAP enhancements ---------- */
  function startGsap() {
    const gsap = window.gsap;
    if (!gsap) { // guard: CDN blocked or failed
      root.classList.add('shapes-ready');
      return;
    }
    root.classList.add('is-gsap');
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

    // Shapes: fade in, then hand control back to CSS
    const shapeEls = $$('.shape');
    if (shapeEls.length) {
      if (reduce) {
        root.classList.add('shapes-ready');
      } else {
        gsap.fromTo(shapeEls, { opacity: 0, scale: 0.9 }, {
          opacity: 1, scale: 1, duration: 1.2, ease: 'power2.out', stagger: 0.08,
          onComplete: () => {
            root.classList.add('shapes-ready');
            gsap.set(shapeEls, { clearProps: 'opacity' });
          }
        });
      }
    }

    // (the shapes used to drift with the scroll; they now stay docked to their section's edge)
    if (false && !reduce && shapeEls.length) {
      const speeds = [0.12, 0.2, 0.28];
      const items = shapeEls.map((el, i) => ({
        el,
        sec: el.closest('section') || el.parentElement,
        speed: parseFloat(el.dataset.speed) || speeds[i % speeds.length]
      }));
      onScrollExtras.push(() => {
        if (window.innerWidth < 640) return;
        items.forEach((s) => {
          const r = s.sec.getBoundingClientRect();
          if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
          const off = r.top + r.height / 2 - window.innerHeight / 2;
          gsap.set(s.el, { y: -off * s.speed });
        });
      });
    }

    // Timeline fill: animate a real GSAP property (scaleY) on the span
    if (tlWrap && tlSpan && !reduce) {
      gsap.set(tlSpan, { scaleY: 0, transformOrigin: 'top' });
      onScrollExtras.push(() => {
        const r = tlWrap.getBoundingClientRect();
        const p = clamp((window.innerHeight * 0.6 - r.top) / r.height, 0, 1);
        gsap.to(tlSpan, { scaleY: p, duration: 0.35, ease: 'none', overwrite: true });
      });
    }

    // Magnetic buttons: switched off (buttons use a plain hover transition)
    if (false && finePointer && !reduce && gsap.quickTo) {
      $$('.btn, .icon-btn').forEach((el) => {
        const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
        const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
        el.addEventListener('pointermove', (e) => {
          if (el.disabled) return;
          const r = el.getBoundingClientRect();
          xTo((e.clientX - r.left - r.width / 2) * 0.25);
          yTo((e.clientY - r.top - r.height / 2) * 0.25);
        });
        el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
      });
    }
    requestTick();
  }

  // Wait for GSAP (loaded by CDN script tags) for up to 3s, otherwise carry on without it.
  function whenGsap() {
    let tries = 0;
    (function check() {
      if (window.gsap) {
        try {
          startGsap();
        } catch (err) { // never let an animation error break the page
          root.classList.remove('is-gsap');
          root.classList.add('shapes-ready');
        }
        return;
      }
      if (++tries > 30) { // ~3s
        root.classList.add('shapes-ready'); // no GSAP: show shapes via CSS fade
        return;
      }
      setTimeout(check, 100);
    })();
  }

  /* ---------- Init ---------- */
  initTimelineMarkup();
  initReveal();
  initScrollspy();
  initCopy();
  initFilters();
  initForm();
  // initRipple(); click ripple switched off
  onScroll();
  if (reduce) root.classList.add('shapes-ready');
  else whenGsap();
})();
