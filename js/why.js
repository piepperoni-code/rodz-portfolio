/* Why me: play each card's illustration on hover or focus;
   on touch screens, when the card scrolls into view. */
(() => {
  'use strict';
  const cards = document.querySelectorAll('.wcard');
  if (!cards.length) return;
  // the detail card's grid of squares (one spot is left for the square that's off)
  const g = document.querySelector('.wc-grid');
  if (g) {
    const NS = 'http://www.w3.org/2000/svg';
    [30, 52, 74, 96, 118].forEach((x) => [20, 42, 64].forEach((y) => {
      if (x === 96 && y === 42) return;
      const r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', 14); r.setAttribute('height', 14); r.setAttribute('rx', 3);
      g.appendChild(r);
    }));
  }
  const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  cards.forEach((c) => {
    const on = () => c.classList.add('is-on');
    const off = () => c.classList.remove('is-on');
    c.addEventListener('focus', on);
    c.addEventListener('blur', off);
    if (hover) {
      c.addEventListener('mouseenter', on);
      c.addEventListener('mouseleave', () => { if (document.activeElement !== c) off(); });
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    } else {
      c.addEventListener('click', () => c.classList.toggle('is-on'));
    }
  });
  if (!hover && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-on', e.isIntersecting)), { threshold: 0.75 });
    cards.forEach((c) => io.observe(c));
  }
})();
