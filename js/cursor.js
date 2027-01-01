/* Custom cursor: "target lock" + "spark arc" (mouse and trackpad only; touch
   screens and reduced motion keep the normal cursor).
   - Corner brackets follow the mouse with a short crackling spark trail.
   - Over a link, button or card the brackets lock on and frame it, with a small
     label ("LINK > OPEN", "VIEW > CASE"…), and little arcs jump to its edges.
   - A click lets off a burst of sparks. Over text fields the normal cursor returns. */
(() => {
  'use strict';
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  const cv = document.createElement('canvas'); cv.className = 'cur-cv'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const c = cv.getContext('2d');
  root.classList.add('has-cursor');
  const Y = '255,212,59';
  let W = 0, H = 0, dpr = 1;
  function fit() { W = innerWidth; H = innerHeight; dpr = Math.max(.5, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3e6 / (W * H)))); cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  fit(); window.addEventListener('resize', fit);

  const LINK = 'a, button, [role="button"], [role="tab"], label, .pick, .chip, .bub, .skkey__b, summary, select';
  let x = -200, y = -200, on = false, text = false, target = null, kind = '', down = false;
  const box = { x: -200, y: -200, w: 24, h: 24 };
  let trail = [], sparks = [], arcs = [], raf = 0, idle = 0;

  function classify(t) {
    if (!(t instanceof Element)) return { el: null, kind: '' };
    if (t.closest('input:not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]')) return { el: null, kind: 'text' };
    if (t.closest('.chip-grab')) return { el: t.closest('.chip-grab'), kind: 'chip' };
    const view = t.closest('.case.is-active, .cases:not(.is-deck) .case');
    if (view) return { el: view, kind: 'view' };
    const link = t.closest(LINK);
    if (link) return { el: link, kind: link.matches('a[href]') ? 'link' : (link.matches('.pick, label, select') ? 'pick' : 'button') };
    return { el: null, kind: '' };
  }
  const LABEL = { link: 'LINK  ›  OPEN', button: 'CLICK', view: 'VIEW  ›  CASE', chip: '', pick: 'SELECT' };   // the hero chip shows its own hint
  function setTarget(t) {
    const r = classify(t);
    text = r.kind === 'text';
    root.classList.toggle('cur-text', text);
    // very large clickable areas aren't framed, the brackets just grow a little
    if (r.el) { const b = r.el.getBoundingClientRect(); if (b.width > W * .7 || b.height > H * .7) { r.el = null; r.kind = r.kind === 'view' ? 'view' : ''; } }
    if (r.el !== target) { target = r.el; if (target) for (let i = 0; i < 3; i++) arcs.push(newArc()); }
    kind = r.kind;
  }
  function wake() { idle = 0; if (!raf) raf = requestAnimationFrame(frame); }
  window.addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY; on = true;
    setTarget(e.target);
    trail.push({ x, y, t: performance.now() });
    wake();
  }, { passive: true });
  window.addEventListener('pointerdown', () => {
    down = true;
    for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, s = 2 + Math.random() * 4.5; sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1 }); }
    wake();
  });
  window.addEventListener('pointerup', () => { down = false; });
  document.addEventListener('pointerleave', () => { on = false; wake(); });
  window.addEventListener('blur', () => { on = false; wake(); });
  let st = 0;   // the page can move under a still mouse
  window.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => { if (on) setTarget(document.elementFromPoint(x, y)); wake(); }, 60); }, { passive: true });

  function newArc() {   // a little bolt from the cursor to a random point on the target's edge
    return { side: Math.floor(Math.random() * 4), f: Math.random(), life: 1, seed: Math.random() * 1000 };
  }
  function bolt(x0, y0, x1, y1, jit, alpha, width) {
    c.strokeStyle = `rgba(${Y},${alpha})`; c.lineWidth = width; c.beginPath(); c.moveTo(x0, y0);
    const n = 6;
    for (let i = 1; i <= n; i++) {
      const f = i / n, j = i < n ? (Math.random() - .5) * jit : 0;
      c.lineTo(x0 + (x1 - x0) * f + j, y0 + (y1 - y0) * f + j);
    }
    c.stroke();
  }
  function brackets(bx, by, bw, bh, L, a) {
    c.strokeStyle = `rgba(${Y},${a})`; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
    [[bx, by, 1, 1], [bx + bw, by, -1, 1], [bx, by + bh, 1, -1], [bx + bw, by + bh, -1, -1]].forEach(([px, py, sx, sy]) => {
      c.moveTo(px, py + sy * L); c.lineTo(px, py); c.lineTo(px + sx * L, py);
    });
    c.stroke();
  }

  let fade = 0;
  function frame() {
    raf = 0;
    const now = performance.now();
    c.clearRect(0, 0, W, H);
    const show = on && !text;
    fade += ((show ? 1 : 0) - fade) * .2;

    // brackets: wrap the target, or sit small around the pointer
    let tb;
    if (target && target.isConnected) {
      const r = target.getBoundingClientRect(), pad = kind === 'chip' ? 4 : 7;
      tb = { x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 };
    } else {
      const s = kind === 'view' ? 64 : 26;
      tb = { x: x - s / 2, y: y - s / 2, w: s, h: s };
    }
    const k = target ? .24 : .32;
    box.x += (tb.x - box.x) * k; box.y += (tb.y - box.y) * k; box.w += (tb.w - box.w) * k; box.h += (tb.h - box.h) * k;
    const squeeze = down ? .9 : 1;
    const bw = box.w * squeeze, bh = box.h * squeeze, bx = box.x + (box.w - bw) / 2, by = box.y + (box.h - bh) / 2;

    if (fade > .01) {
      c.globalAlpha = fade;
      // crackling trail behind the pointer
      trail = trail.filter((p) => now - p.t < 200);
      if (trail.length > 1) {
        for (let pass = 0; pass < 2; pass++) {
          c.strokeStyle = pass ? 'rgba(255,255,255,.55)' : `rgba(${Y},.8)`; c.lineWidth = pass ? 1 : 1.8; c.lineJoin = 'round';
          c.beginPath();
          trail.forEach((p, i) => { const j = i && i < trail.length - 1 ? (Math.random() - .5) * 8 : 0; if (i) c.lineTo(p.x + j, p.y + j); else c.moveTo(p.x, p.y); });
          c.stroke();
        }
      }
      // the lock-on brackets
      const L = target ? Math.min(16, Math.min(bw, bh) * .35) : 8;
      brackets(bx, by, bw, bh, L, target ? .95 : .8);
      // arcs jumping from the pointer to the target's edges
      if (target) {
        if (Math.random() < .18 && arcs.length < 4) arcs.push(newArc());
        arcs = arcs.filter((a) => (a.life -= .07) > 0);
        arcs.forEach((a) => {
          const ex = a.side === 0 || a.side === 2 ? bx + bw * a.f : (a.side === 1 ? bx + bw : bx);
          const ey = a.side === 1 || a.side === 3 ? by + bh * a.f : (a.side === 0 ? by : by + bh);
          if (Math.random() < .7) bolt(x, y, ex, ey, 14, a.life * .75, 1.2);
          c.fillStyle = `rgba(${Y},${a.life})`; c.beginPath(); c.arc(ex, ey, 2, 0, 7); c.fill();
        });
      } else arcs = [];
      // the occasional stray spark while moving
      if (trail.length > 3 && Math.random() < .12) { const a = Math.random() * 6.283; sparks.push({ x, y, vx: Math.cos(a) * 1.8, vy: Math.sin(a) * 1.8, l: .7 }); }
      // pointer dot
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, target ? 2.4 : 2.2, 0, 7); c.fill();
      // label under the brackets (or the pointer's position when there's no target)
      const lab = target ? LABEL[kind] : (kind === 'view' ? LABEL.view : '');
      if (lab) {
        c.font = '600 10.5px "JetBrains Mono", ui-monospace, monospace'; c.textBaseline = 'top'; c.textAlign = 'left';
        const tw = c.measureText(lab).width, lx = Math.min(W - tw - 10, Math.max(8, bx)), ly = by + bh + 8 > H - 18 ? by - 20 : by + bh + 8;
        c.fillStyle = 'rgba(12,13,15,.82)'; c.fillRect(lx - 5, ly - 3, tw + 10, 17);
        c.fillStyle = `rgba(${Y},.95)`; c.fillText(lab, lx, ly);
      }
      c.globalAlpha = 1;
    }
    // click sparks
    sparks = sparks.filter((s) => (s.l -= .045) > 0);
    sparks.forEach((s) => {
      s.x += s.vx; s.y += s.vy; s.vx *= .9; s.vy *= .9;
      c.strokeStyle = `rgba(${Y},${s.l})`; c.lineWidth = 1.6; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * 2.2, s.y - s.vy * 2.2); c.stroke();
    });

    // keep animating while anything is moving or locked on, then rest
    const busy = trail.length || sparks.length || target || Math.abs(tb.x - box.x) + Math.abs(tb.w - box.w) > .5 || Math.abs(fade - (show ? 1 : 0)) > .01;
    if (busy) idle = 0; else idle++;
    if (idle < 10) raf = requestAnimationFrame(frame);
  }

  // dialogs (the case study panel) sit in the top layer, so the cursor must too
  const mo = new MutationObserver(() => {
    const open = document.querySelector('dialog[open]');
    const host = open || document.body;
    if (cv.parentNode !== host) host.appendChild(cv);
  });
  mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
})();
