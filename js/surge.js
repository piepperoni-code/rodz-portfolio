/* Power surge: played once when the contact form sends.
   1. the Send button flashes and the form fades out
   2. a spark races round the card's edge
   3. the edge charges up and a ring of light sweeps out from the button
   4. the thank-you appears (the returned promise resolves then)      */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

  window.powerSurge = function (card, btn, form) {
    return new Promise((resolve) => {
      if (!card) { resolve(); return; }
      const cr = card.getBoundingClientRect();
      const W = cr.width, H = cr.height;
      const rad = parseFloat(getComputedStyle(card).borderRadius) || 26;
      const br = btn ? btn.getBoundingClientRect() : null;
      const cx = br ? br.left + br.width / 2 - cr.left : W / 2;
      const cy = br ? br.top + br.height / 2 - cr.top : H / 2;
      const reach = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 20;

      card.style.minHeight = H + 'px';          // keep the card's size while its contents swap
      card.classList.add('is-surging');
      if (btn) btn.classList.add('surge-flash');
      if (form) form.classList.add('surge-out');

      const svg = el('svg', { class: 'surge', viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });
      const id = 'sg' + Math.random().toString(36).slice(2, 7);
      const defs = el('defs', {}), clip = el('clipPath', { id });
      clip.appendChild(el('rect', { x: 0, y: 0, width: W, height: H, rx: rad }));
      defs.appendChild(clip); svg.appendChild(defs);
      const edge = { x: 1, y: 1, width: W - 2, height: H - 2, rx: rad - 1, fill: 'none', pathLength: 1 };
      svg.appendChild(el('rect', Object.assign({ class: 'surge__spark' }, edge)));
      svg.appendChild(el('rect', Object.assign({ class: 'surge__spark surge__spark--b' }, edge)));
      svg.appendChild(el('rect', Object.assign({ class: 'surge__edge' }, edge)));
      const g = el('g', { 'clip-path': `url(#${id})` });
      g.appendChild(el('circle', { class: 'surge__ring', cx, cy, r: reach }));
      g.appendChild(el('circle', { class: 'surge__ring surge__ring--b', cx, cy, r: reach }));
      g.appendChild(el('circle', { class: 'surge__flash', cx, cy, r: 60 }));
      svg.appendChild(g);
      card.appendChild(svg);

      setTimeout(() => { if (form) form.classList.add('surge-gone'); }, 380);
      setTimeout(() => {
        card.classList.remove('is-surging'); card.classList.add('is-charged', 'is-sent');
        if (btn) btn.classList.remove('surge-flash');
        if (form) form.classList.remove('surge-out', 'surge-gone');
        resolve();
      }, 1700);
      setTimeout(() => { svg.remove(); }, 4200);
    });
  };
})();
