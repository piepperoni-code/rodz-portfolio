/* Contact reveal: when the section comes into view the form card opens from
   the bottom while a current traces round its edge, then the form powers on
   piece by piece and the details beside it slide in. Plays once.
   Skipped for reduced motion or if GSAP can't load (the CSS fades still run). */
(() => {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let tries = 0;
  (function wait() {
    if (window.gsap && window.ScrollTrigger) { try { start(); } catch (e) { console.warn('contact reveal off:', e); } return; }
    if (++tries < 40) setTimeout(wait, 100);
  })();

  function start() {
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    const sec = document.getElementById('contact');
    const card = sec && sec.querySelector('.form-card');
    if (!card) return;
    const $$ = (s, r = sec) => Array.from(r.querySelectorAll(s));
    const info = [...$$('.contact__info > p'), ...$$('.contact__info > ul > li')];
    const head = card.querySelector('.fhead'), picks = $$('.pick', card), legends = $$('legend', card);
    const fields = $$('.field', card), send = card.querySelector('.fsend'), note = card.querySelector('.fnote');

    // take these over from the plain CSS fade
    [card, ...$$('.contact__info > .reveal:not(.section-head):not(.contact__photo)')].forEach((el) => el.classList.add('is-visible', 'sx'));

    // the current that runs round the card's edge
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), rect = document.createElementNS(NS, 'rect');
    svg.setAttribute('class', 'creveal-edge'); svg.setAttribute('aria-hidden', 'true');
    rect.setAttribute('pathLength', '1'); svg.appendChild(rect); card.appendChild(svg);
    const size = () => {
      const w = card.offsetWidth, h = card.offsetHeight, r = parseFloat(getComputedStyle(card).borderRadius) || 24;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      Object.entries({ x: 1, y: 1, width: w - 2, height: h - 2, rx: r, ry: r }).forEach(([k, v]) => rect.setAttribute(k, v));
    };
    size(); window.addEventListener('resize', size);

    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
    tl.fromTo(card, { clipPath: 'inset(100% 0% 0% 0% round 26px)', y: 50 }, { clipPath: 'inset(0% 0% 0% 0% round 26px)', y: 0, duration: 1, clearProps: 'clipPath' }, 0)
      .fromTo(card, { opacity: 0 }, { opacity: 1, duration: .7, ease: 'power1.out' }, 0)   // the frosted glass ignores clipping, so fade it in too
      .fromTo(rect, { strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, duration: 1.3, ease: 'power2.inOut' }, .15)
      .to(rect, { opacity: 0, duration: .8, ease: 'power1.out' }, 1.6);
    if (head) tl.fromTo(head, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .6 }, .35);
    if (legends.length) tl.fromTo(legends, { x: -14, opacity: 0 }, { x: 0, opacity: 1, duration: .5, stagger: .25 }, .45);
    const seg = $$('.picks--seg', card);
    if (seg.length) tl.fromTo(seg, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .5 }, .62);
    if (picks.length) tl.fromTo(picks, { y: 14, scale: .86, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .5, ease: 'back.out(2)', stagger: .045 }, .5);
    if (fields.length) tl.fromTo(fields, { x: -26, opacity: 0, clipPath: 'inset(0% 100% 0% 0%)' }, { x: 0, opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: .7, stagger: .12, clearProps: 'clipPath' }, .7);
    if (send) tl.fromTo(send, { scaleX: .15, opacity: 0, transformOrigin: '0% 50%' }, { scaleX: 1, opacity: 1, duration: .7, ease: 'expo.out', clearProps: 'transform' }, 1.15);
    if (note) tl.fromTo(note, { opacity: 0 }, { opacity: 1, duration: .6 }, 1.45);
    if (info.length) tl.fromTo(info, { x: -34, opacity: 0 }, { x: 0, opacity: 1, duration: .7, stagger: .09 }, .25);

    ScrollTrigger.create({ trigger: card, start: 'top 72%', once: true, onEnter: () => tl.play() });
  }
})();
