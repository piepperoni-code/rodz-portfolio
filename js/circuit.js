/* Circuit board theme.
   - Hero: gold traces run from the edges into a chip. Pulses race along them
     into the chip, which glows each time one arrives. Traces near the pointer
     light up and send pulses of their own.
   - Page: faint traces behind every section, with the odd pulse running along. */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // colours follow the light / dark theme
  let Y = '255,212,59', BG = '12,13,15', TIP = '255,240,180', GLOW = '255,236,170', PANEL = '12,13,15';
  const setPal = () => {
    const light = document.documentElement.getAttribute('data-theme') === 'light';
    Y = light ? '148,109,0' : '255,212,59'; BG = light ? '227,224,215' : '12,13,15';
    TIP = light ? '201,151,0' : '255,240,180'; GLOW = light ? '214,164,0' : '255,236,170'; PANEL = light ? '236,233,225' : '12,13,15';
  };
  setPal();
  new MutationObserver(setPal).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const rnd = (a, b) => a + Math.random() * (b - a);

  // pixel budget: big screens (4K) get a lighter canvas instead of 8M+ pixels
  let Q = 1;   // quality: drops automatically if frames run slow
  function fit(c, ctx, budget) {
    const w = c.clientWidth, h = c.clientHeight;
    const d = Math.max(.5, Math.min(2, window.devicePixelRatio || 1, Math.sqrt((budget || 3e6) * Q / Math.max(1, w * h))));
    c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    return [w, h];
  }
  // a polyline with its length and a function to find a point along it
  function line(pts) {
    const seg = []; let L = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; }
    return { pts, seg, L, at(f) {
      let d = f * L;
      for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const t = seg[i] ? d / seg[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; }
      return pts[pts.length - 1];
    } };
  }
  function stroke(ctx, tr) { ctx.beginPath(); ctx.moveTo(tr.pts[0][0], tr.pts[0][1]); for (let i = 1; i < tr.pts.length; i++) ctx.lineTo(tr.pts[i][0], tr.pts[i][1]); ctx.stroke(); }

  /* ---------- Hero ---------- */
  const hc = document.querySelector('.circuit'), hero = document.querySelector('.hero');
  let heroDraw = null, heroRefit = null;
  if (hc && hero) {
    const ctx = hc.getContext('2d');
    let W = 0, H = 0, traces = [], pulses = [], chip = null, glow = 0, mx = -9999, my = -9999, visible = true;
    let hov = 0, over = false, rings = [], surge = 0, ox = 0, oy = 0, clicks = 0;
    // where the chip goes: scan the first screen for the biggest clear spot to
    // the right of the text (pill, headline lines, paragraph lines, buttons),
    // preferring a spot level with the headline. Stays below the top menu and
    // above Replay intro / back-to-top.
    function rectsOf(cr) {
      const out = [], add = (r) => { if (r.width > 0) out.push({ r: r.right - cr.left, t: r.top - cr.top, b: r.bottom - cr.top }); };
      ['.pill', 'h1', '.hero__lead', '.hero__rotate'].forEach((q) => {
        const el = hero.querySelector(q); if (!el) return;
        const rg = document.createRange(); rg.selectNodeContents(el); Array.from(rg.getClientRects()).forEach(add);
      });
      hero.querySelectorAll('.hero__actions > *').forEach((el) => add(el.getBoundingClientRect()));
      return out;
    }
    function place(S) {
      const r0 = placeRaw(S), sz = Math.max(54, Math.min(S, r0.s || S)), h = sz * .62;
      return { x: Math.max(h, Math.min(W - h, r0.x)), y: Math.max(h + 60, Math.min(H - h, r0.y)), s: sz };   // never outside the hero
    }
    function placeRaw(S) {
      const cr = hc.getBoundingClientRect(), pad = 24, rs = rectsOf(cr);
      const nav = document.querySelector('.nav, header');
      const top = Math.max(0, (nav ? nav.getBoundingClientRect().bottom : 70) - (cr.top + scrollY) + 12);   // the menu's place at the top of the page, however far you've scrolled
      const bottom = Math.min(H, innerHeight - (cr.top + scrollY) - 88);   // first screen, ignoring how far you've scrolled
      const ideal = H * .44;
      let best = null;
      for (let s = S; s >= 54; s -= 6) {
        for (let y = top + s * .6; y <= bottom - s * .6; y += 6) {
          const lo = y - s * .62, hi = y + s * .62;
          const right = Math.max(0, ...rs.filter((q) => q.b > lo && q.t < hi).map((q) => q.r));
          const free = W - right - pad;
          if (free < s * 1.35) continue;
          const score = s * 4 - Math.abs(y - ideal) * .25;
          if (!best || score > best.score) best = { score, x: Math.min(right + pad + free / 2, W - s * .62), y, s };
        }
        if (best && best.s === s) break;   // biggest size that fits wins
      }
      if (best) return { x: best.x, y: best.y, s: best.s };
      return { x: W - 40, y: Math.max(top + 34, Math.min(ideal, bottom - 34)), s: 54 };   // no room at all: a small chip at the edge
    }
    // measure with the scroll effect (headline drifting up and shrinking) switched
    // off for a moment, so the spot doesn't change just because you scrolled
    const box = hero.querySelector('.container');
    function measure() {
      const S = Math.max(80, Math.min(H * .28, W * .14, 160));
      const t = box ? box.style.transform : '';
      if (box) box.style.transform = 'none';
      const n = place(S);
      if (box) box.style.transform = t;
      return n;
    }

    // chip state: pos glides toward tgt on a soft spring
    let pos = null, vel = { x: 0, y: 0 }, tgt = null, size = 0, sizeT = 0, ang = 0;
    let base = 0, moved = false, fx = 0, fy = 0, drag = null;
    const grab = document.createElement('div');
    grab.className = 'chip-grab'; grab.tabIndex = 0; grab.setAttribute('role', 'button');
    grab.setAttribute('aria-label', 'Circuit chip. Drag it around, or press to power it up. Arrow keys move it.');
    hero.appendChild(grab);

    // each chip trace: one end plugged into a pin, the far end resting out on the
    // board. The far end trails on its own soft spring, and the path between is
    // re-routed every frame (straight runs and 45-degree bends), so the lines bend
    // and stretch toward wherever the chip goes, then settle back.
    function chipTraces(B) {
      const out = [], pins = 6, gap = B / (pins + 1);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        for (let k = 1; k <= pins; k++) {
          if (Math.random() < .2) continue;
          const off = -B / 2 + k * gap, stub = rnd(16, 40);
          const reach = dx < 0 ? rnd(W * .2, W * .6) : rnd(70, 420), side = rnd(-110, 110);   // a random starting point out on the board
          const rx = (dx ? dx * (B / 2 + stub + reach) : off + side), ry = (dy ? dy * (B / 2 + stub + reach) : off + side);
          out.push({ dx, dy, off, stub, rx, ry, lit: 0, grow: 1, pts: [[0, 0], [0, 0]], L: 1, seg: [1], at: () => [0, 0] });
        }
      });
      return out;
    }
    // the far ends stay pinned where they first sat on the board (beside the
    // chip's home spot). The line from there to the chip's pin is re-routed
    // every frame, and its bend points glide toward their new spots, so the
    // lines grow and flow into the chip wherever you take it.
    let home = null;   // the chip's own spot, set by the layout, not by dragging
    function route(tr, cx, cy, sc, rot) {
      const c = Math.cos(rot), sn = Math.sin(rot);
      const R = (x, y) => [cx + (x * c - y * sn) * sc, cy + (x * sn + y * c) * sc];
      const half = base / 2, hk = home.s / base;
      const px = tr.dx ? tr.dx * half : tr.off, py = tr.dy ? tr.dy * half : tr.off;
      const P = R(px, py), S = R(px + tr.dx * tr.stub, py + tr.dy * tr.stub);
      const A = [home.x + tr.rx * hk, home.y + tr.ry * hk];
      const clear = half * sc + 34;             // how far to swing round the chip
      // work in the pin's own direction: u = out of the pin, v = across it
      const horiz = !!tr.dx, dir = horiz ? tr.dx : tr.dy;
      const U = (p) => (horiz ? p[0] : p[1]), V = (p) => (horiz ? p[1] : p[0]);
      const mk = (u, v) => (horiz ? [u, v] : [v, u]);
      const su = U(S), sv = V(S), au = U(A), av = V(A), cv = horiz ? cy : cx;
      const fwd = (au - su) * dir, dv = av - sv, adv = Math.abs(dv), sg = Math.sign(dv) || 1;
      let mid;
      if (fwd >= adv) {        // ahead: run out, bend at 45 degrees, run in
        const run = (fwd - adv) * .4;
        const m1 = mk(su + dir * run, sv), m2 = mk(su + dir * (run + adv), av);
        mid = [m1, m2, m2];
      } else if (fwd >= 0) {   // ahead but off to the side: bend first, then straight across
        const m1 = mk(su + dir * fwd, sv + sg * fwd);
        mid = [m1, m1, m1];
      } else {                 // behind the chip: swing out round it, then back
        const side = Math.abs(av - cv) > clear ? av : cv + (Math.sign(av - cv) || 1) * clear;
        const m1 = mk(su, side), m2 = mk(au, side);
        mid = [m1, m2, m2];
      }
      const want = [A, ...mid.reverse(), S, P];   // always 6 points, from the far end into the chip
      if (!tr.cur) tr.cur = want.map((q) => q.slice());
      const ease = drag ? .32 : .18;
      tr.cur.forEach((q, i) => {
        if (i === 0 || i >= 4) { q[0] = want[i][0]; q[1] = want[i][1]; return; }   // ends stay exact
        q[0] += (want[i][0] - q[0]) * ease; q[1] += (want[i][1] - q[1]) * ease;
      });
      Object.assign(tr, line(tr.cur));
    }
    let chipTr = [], chipOff = false, chipA = 1;
    function clampT(t, s) { const h = s * .62; return { x: Math.max(h, Math.min(W - h, t.x)), y: Math.max(h + 60, Math.min(H - h, t.y)) }; }
    function build() {
      [W, H] = fit(hc, ctx, 3.2e6);
      heroRefit = () => { [W, H] = fit(hc, ctx, 3.2e6); };
      const n = measure();
      if (!pos) { pos = { x: n.x, y: n.y }; size = n.s; base = n.s; chipTr = chipTraces(base); }
      sizeT = n.s;
      tgt = moved ? clampT({ x: fx * W, y: fy * H }, sizeT) : { x: n.x, y: n.y };
      home = { x: tgt.x, y: tgt.y, s: n.s };
      chip = { x: pos.x, y: pos.y, s: size };
      traces = [];
      for (let i = 0; i < 14; i++) {      // loose traces for texture, fixed to the hero
        let x = rnd(W * .2, W), y = rnd(0, H); const pts = [[x, y]];
        for (let k = 0; k < 3; k++) { const horiz = k % 2 === 0, l = rnd(40, 160) * (Math.random() < .5 ? -1 : 1); if (horiz) x += l; else y += l; pts.push([x, y]); }
        traces.push(Object.assign(line(pts), { lit: 0, loose: true }));
      }
    }
    // re-aim the chip (it glides there) unless you've moved it yourself
    function recheck() {
      if (!pos || moved || drag) return;
      const n = measure();
      tgt = { x: n.x, y: n.y }; sizeT = n.s; home = { x: n.x, y: n.y, s: n.s };
    }

    function local(e) { const r = hc.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    hero.addEventListener('pointermove', (e) => { const p = local(e); mx = p.x; my = p.y; });
    hero.addEventListener('pointerleave', () => { if (!drag) mx = my = -9999; });
    const setOver = (v) => { over = v; hero.classList.toggle('is-chip', v); document.documentElement.classList.toggle('cursor-chip', v); };
    grab.addEventListener('pointerenter', () => setOver(true));
    grab.addEventListener('pointerleave', () => { if (!drag) setOver(false); });

    function powerUp() {
      clicks++; surge = 1; glow = 1;
      rings.push({ r: size * .55, a: 1 }, { r: size * .4, a: .8, d: 6 });
      if (!chipOff) chipTr.forEach((tr, i) => pulses.push({ tr, f: -i * .02 - Math.max(0, 1 - tr.grow), s: 3.4 / tr.L }));
    }
    grab.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault(); grab.setPointerCapture(e.pointerId);
      const p = local(e);
      drag = { id: e.pointerId, sx: p.x, sy: p.y, dx: p.x - pos.x, dy: p.y - pos.y, moving: false };
    });
    grab.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const p = local(e); mx = p.x; my = p.y;
      if (!drag.moving && Math.hypot(p.x - drag.sx, p.y - drag.sy) > 5) { drag.moving = true; hero.classList.add('is-dragging'); document.documentElement.classList.add('chip-dragging'); }
      if (drag.moving) tgt = clampT({ x: p.x - drag.dx, y: p.y - drag.dy }, size);
    });
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.moving) {
        moved = true;
        tgt = clampT({ x: tgt.x + vel.x * 7, y: tgt.y + vel.y * 7 }, size);   // a little throw when you let go
        fx = tgt.x / W; fy = tgt.y / H;
      } else powerUp();
      drag = null; hero.classList.remove('is-dragging'); document.documentElement.classList.remove('chip-dragging');
      if (!grab.matches(':hover')) setOver(false);
    }
    grab.addEventListener('pointerup', endDrag);
    grab.addEventListener('pointercancel', endDrag);
    grab.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 60 : 24, k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (k) { e.preventDefault(); moved = true; tgt = clampT({ x: tgt.x + k[0] * step, y: tgt.y + k[1] * step }, size); fx = tgt.x / W; fy = tgt.y / H; }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); powerUp(); }
    });
    grab.addEventListener('focus', () => setOver(true));
    grab.addEventListener('blur', () => setOver(false));

    function nearPointer(tr, ox0, oy0, k) {
      if (mx < 0) return false;
      for (let f = 0; f <= 1; f += .08) { const [x, y] = tr.at(f); if ((ox0 + x * k - mx) ** 2 + (oy0 + y * k - my) ** 2 < 70 * 70) return true; }
      return false;
    }
    let tick = 0, lastGrab = '';
    heroDraw = function () {
      if (!visible || !pos) return;
      tick++;
      // spring toward the target: firmer while dragging, softer when it re-settles
      if (reduce && !drag) { pos.x = tgt.x; pos.y = tgt.y; vel.x = vel.y = 0; }
      else {
        const kk = drag ? .2 : .045, damp = drag ? .66 : .82;
        vel.x = vel.x * damp + (tgt.x - pos.x) * kk; vel.y = vel.y * damp + (tgt.y - pos.y) * kk;
        pos.x += vel.x; pos.y += vel.y;
      }
      size += (sizeT - size) * .08;
      ang += (Math.max(-.14, Math.min(.14, vel.x * .01)) - ang) * .2;   // tilts a little in the direction it's moving
      chip = { x: pos.x, y: pos.y, s: size };

      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // the chip leans towards the pointer when it's close (not while dragging)
      glow *= .96; surge *= .97;
      hov += ((over ? 1 : 0) - hov) * .15;
      const near = mx > 0 && !drag ? Math.max(0, 1 - Math.hypot(mx - pos.x, my - pos.y) / (size * 2.4)) : 0;
      const tx = near ? (mx - pos.x) * .08 * near : 0, ty = near ? (my - pos.y) * .08 * near : 0;
      ox += (tx - ox) * .12; oy += (ty - oy) * .12;
      const cx = pos.x + ox, cy = pos.y + oy, k = size / base;

      const drawTr = (tr, X, Y0, K) => {
        if (tick % 4 === 0) tr.near = nearPointer(tr, X, Y0, K);
        tr.lit += ((tr.near ? 1 : 0) - tr.lit) * .12;
        ctx.save(); ctx.translate(X, Y0); ctx.scale(K, K);
        ctx.lineWidth = (tr.loose ? 1.2 : 1.8) / K;
        ctx.strokeStyle = `rgba(${Y},${(tr.loose ? .1 : .2) + tr.lit * .5 + (drag && !tr.loose ? .15 : 0)})`;
        stroke(ctx, tr);
        const [ex, ey] = tr.pts[0];
        ctx.fillStyle = `rgba(${Y},${.35 + tr.lit * .5})`; ctx.beginPath(); ctx.arc(ex, ey, 3.2 / K, 0, 7); ctx.fill();
        ctx.fillStyle = `rgb(${BG})`; ctx.beginPath(); ctx.arc(ex, ey, 1.4 / K, 0, 7); ctx.fill();
        if (surge > .05 && !tr.loose) { ctx.strokeStyle = `rgba(${Y},${surge * .45})`; ctx.lineWidth = 2.6 / K; stroke(ctx, tr); }
        ctx.restore();
        if (!reduce && !tr.loose && pulses.length < 16 && Math.random() < (tr.near ? .05 : drag ? .02 : .0025)) pulses.push({ tr, f: 0, s: 2.2 / tr.L });
      };
      for (const tr of traces) drawTr(tr, 0, 0, 1);

      // dragging switches the chip's lines off. Once you let go and the chip
      // settles, a fresh set flows in from new random points around it.
      if (drag && drag.moving && !chipOff) { chipOff = true; pulses = pulses.filter((q) => !chipTr.includes(q.tr)); }
      if (chipOff) {
        chipA = Math.max(0, chipA - .12);
        const settled = !drag && Math.hypot(vel.x, vel.y) < .25 && Math.hypot(tgt.x - pos.x, tgt.y - pos.y) < 1.5;
        if (settled) {
          home = { x: pos.x, y: pos.y, s: size };
          chipTr = chipTraces(base);
          chipTr.forEach((tr) => { tr.grow = reduce ? 1 : -rnd(0, .7); });
          chipOff = false; chipA = 1;
        }
      }
      for (const tr of chipTr) {
        route(tr, cx, cy, k, ang);
        if (!chipOff) tr.grow = Math.min(1, tr.grow + .04);
        const g = chipOff ? 1 : Math.max(0, tr.grow), a = chipOff ? chipA : 1;
        if (a <= 0 || g <= 0) continue;
        if (tick % 4 === 0) tr.near = !chipOff && nearPointer(tr, 0, 0, 1);
        tr.lit += ((tr.near ? 1 : 0) - tr.lit) * .12;
        // the line, drawn from its starting point toward the chip as far as it has flowed
        ctx.beginPath(); ctx.moveTo(tr.pts[0][0], tr.pts[0][1]);
        let left = g * tr.L, tipX = tr.pts[0][0], tipY = tr.pts[0][1];
        for (let i = 1; i < tr.pts.length && left > 0; i++) {
          const l = tr.seg[i - 1], f = Math.min(1, left / (l || 1));
          tipX = tr.pts[i - 1][0] + (tr.pts[i][0] - tr.pts[i - 1][0]) * f; tipY = tr.pts[i - 1][1] + (tr.pts[i][1] - tr.pts[i - 1][1]) * f;
          ctx.lineTo(tipX, tipY); left -= l;
        }
        ctx.lineWidth = 1.8; ctx.strokeStyle = `rgba(${Y},${(.2 + tr.lit * .5) * a})`; ctx.stroke();
        if (surge > .05 && !chipOff) { ctx.strokeStyle = `rgba(${Y},${surge * .45})`; ctx.lineWidth = 2.6; ctx.stroke(); }
        if (!chipOff && g < 1) { ctx.fillStyle = `rgba(${TIP},.95)`; ctx.beginPath(); ctx.arc(tipX, tipY, 2.6, 0, 7); ctx.fill(); }   // bright head of the flow
        const [ex, ey] = tr.pts[0];
        ctx.fillStyle = `rgba(${Y},${(.35 + tr.lit * .5) * a})`; ctx.beginPath(); ctx.arc(ex, ey, 3.2, 0, 7); ctx.fill();
        ctx.fillStyle = `rgba(${BG},${a})`; ctx.beginPath(); ctx.arc(ex, ey, 1.4, 0, 7); ctx.fill();
        if (!reduce && !chipOff && tr.grow >= 1 && pulses.length < 16 && Math.random() < (tr.near ? .05 : .0025)) pulses.push({ tr, f: 0, s: 2.2 / tr.L });
      }

      pulses = pulses.filter((p) => { p.f += p.s; if (p.f >= 1) { glow = Math.min(1, glow + .35); return false; } return true; });
      for (const p of pulses) {
        if (p.f < 0) continue;
        const [x0, y0] = p.tr.at(p.f), [x1, y1] = p.tr.at(Math.max(0, p.f - 18 / p.tr.L));
        const x = x0, y = y0, x2 = x1, y2 = y1;
        const g = ctx.createLinearGradient(x2, y2, x, y); g.addColorStop(0, `rgba(${Y},0)`); g.addColorStop(1, `rgba(${GLOW},.95)`);
        ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = `rgba(${Y},.25)`; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
      }

      const lift = drag && drag.moving ? 1 : 0;
      const s = size * (1 + hov * .07 + surge * .05 + lift * .06), h = s / 2, pulse = .5 + .5 * Math.sin(performance.now() / 700);
      rings = rings.filter((g) => (g.d ? g.d-- || true : true) && (g.a -= .02) > 0);
      for (const g of rings) { if (g.d) continue; g.r += 3.2; ctx.strokeStyle = `rgba(${Y},${g.a * .6})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(cx - g.r, cy - g.r, g.r * 2, g.r * 2, g.r * .18); ctx.stroke(); }
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      if (lift) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.roundRect(-h + 6, -h + 14, s, s, s * .1); ctx.fill(); }   // a soft shadow while lifted
      ctx.strokeStyle = `rgba(${Y},${.35 + hov * .4 + glow * .25})`; ctx.lineWidth = 2;
      for (let i = 1; i <= 6; i++) { const o = -h + i * s / 7, L = 8 + hov * 4; ctx.beginPath();
        ctx.moveTo(o, -h); ctx.lineTo(o, -h - L); ctx.moveTo(o, h); ctx.lineTo(o, h + L);
        ctx.moveTo(-h, o); ctx.lineTo(-h - L, o); ctx.moveTo(h, o); ctx.lineTo(h + L, o); ctx.stroke(); }
      ctx.fillStyle = `rgba(${Y},${.05 + glow * .12 + lift * .05})`; ctx.beginPath(); ctx.arc(0, 0, s * .95, 0, 7); ctx.fill();
      ctx.fillStyle = '#17181c'; ctx.strokeStyle = `rgba(${Y},${.6 + glow * .4})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-h, -h, s, s, s * .1); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = `rgba(${Y},.3)`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(-h * .7, -h * .7, s * .7, s * .7, s * .06); ctx.stroke();
      ctx.fillStyle = `rgba(${Y},${.35 + pulse * .2 + glow * .45})`; ctx.beginPath(); ctx.roundRect(-h * .42, -h * .42, s * .42, s * .42, s * .04); ctx.fill();
      ctx.fillStyle = '#14120a'; ctx.font = `700 ${Math.round(s * .16)}px "JetBrains Mono", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('rr', 0, 1);
      ctx.restore();
      // a small hint while hovering
      if (hov > .05 && !lift) {
        const msgs = ['Drag me · click to power up', 'Power surge!', 'Again!', 'Fully charged'];
        const t = msgs[Math.min(clicks, msgs.length - 1)];
        ctx.font = `500 12px "JetBrains Mono", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const tw = ctx.measureText(t).width + 22, by = cy + h + 24, hx = Math.max(tw / 2 + 8, Math.min(W - tw / 2 - 8, cx));
        ctx.globalAlpha = hov;
        ctx.fillStyle = `rgba(${PANEL},.92)`; ctx.strokeStyle = `rgba(${Y},.5)`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(hx - tw / 2, by - 13, tw, 26, 13); ctx.fill(); ctx.stroke();
        ctx.fillStyle = `rgba(${Y},1)`; ctx.fillText(t, hx, by + 1);
        ctx.globalAlpha = 1;
      }
      // keep the grab area over the chip
      const gs = Math.round(size * 1.1), key = `${Math.round(cx)},${Math.round(cy)},${gs}`;
      if (key !== lastGrab) { lastGrab = key; grab.style.width = grab.style.height = `${gs}px`; grab.style.transform = `translate(${Math.round(cx - gs / 2)}px, ${Math.round(cy - gs / 2)}px)`; }
    };
    build();
    window.addEventListener('resize', build);
    // re-aim after the font loads, when the intro finishes, or when the headline changes size
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(recheck);
    let held = document.documentElement.classList.contains('cine-hold');
    new MutationObserver(() => {
      const now = document.documentElement.classList.contains('cine-hold');
      if (held && !now) setTimeout(recheck, 900);
      held = now;
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    if ('ResizeObserver' in window) {
      let rt, lw = 0, lh = 0;
      new ResizeObserver((en) => {
        const r = en[0].contentRect; if (Math.abs(r.width - lw) < 2 && Math.abs(r.height - lh) < 2) return;
        lw = r.width; lh = r.height; clearTimeout(rt); rt = setTimeout(recheck, 150);
      }).observe(hero.querySelector('.hero__inner') || hero);
    }
    setTimeout(recheck, 2500);
    if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { threshold: 0 }).observe(hero);
  }

  /* ---------- Faint traces behind the page ---------- */
  const c = document.createElement('canvas');
  c.className = 'starsky'; c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  const sctx = c.getContext('2d');
  let SW = 0, SH = 0, bg = [], bp = [], tile = null, cx = -9999, cy = -9999;
  if (window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => { cx = e.clientX; cy = e.clientY; }, { passive: true });
    document.addEventListener('pointerleave', () => { cx = cy = -9999; });
  }
  function buildBg() {
    [SW, SH] = fit(c, sctx, 1.6e6);
    const TH = SH * 2;                                          // a tall strip that repeats as you scroll
    bg = [];
    const n = Math.round(Math.min(26, SW / 60));
    for (let i = 0; i < n; i++) {
      let x = rnd(0, SW), y = rnd(0, TH); const pts = [[x, y]];
      const steps = 2 + Math.floor(rnd(0, 3));
      for (let s = 0; s < steps; s++) {
        const l = rnd(60, 220);
        if (s % 2 === 0) x += l * (Math.random() < .5 ? -1 : 1); else y += l;
        pts.push([x, y]);
      }
      bg.push(line(pts));
    }
    tile = TH;
  }
  function drawBg() {
    sctx.clearRect(0, 0, SW, SH);
    const off = (window.scrollY * .08) % tile;
    sctx.lineWidth = 1; sctx.lineCap = 'round';
    if (cx > 0) {   // a soft light under the cursor
      const g = sctx.createRadialGradient(cx, cy, 0, cx, cy, 220);
      g.addColorStop(0, `rgba(${Y},.06)`); g.addColorStop(1, `rgba(${Y},0)`);
      sctx.fillStyle = g; sctx.fillRect(cx - 220, cy - 220, 440, 440);
    }
    for (const tr of bg) for (const k of [0, 1]) {
      sctx.save(); sctx.translate(0, -off + k * tile);
      let near = 0;
      if (cx > 0) for (let f = 0; f <= 1; f += .1) { const [px, py] = tr.at(f); const d = Math.hypot(px - cx, py - off + k * tile - cy); if (d < 160) near = Math.max(near, 1 - d / 160); }
      tr.n = Math.max(tr.n || 0, near) * .94 + near * .06;
      sctx.strokeStyle = `rgba(${Y},${.05 + (tr.n || 0) * .35})`; stroke(sctx, tr);
      if (!reduce && near > .5 && bp.length < 8 && Math.random() < .06) bp.push({ tr, f: 0, s: 1.6 / 400 });
      sctx.fillStyle = `rgba(${Y},.1)`; for (const p of [tr.pts[0], tr.pts[tr.pts.length - 1]]) { sctx.beginPath(); sctx.arc(p[0], p[1], 2, 0, 7); sctx.fill(); }
      sctx.restore();
    }
    if (!reduce && bp.length < 4 && Math.random() < .02) bp.push({ tr: bg[Math.floor(Math.random() * bg.length)], f: 0, s: 1.6 / 400 });
    bp = bp.filter((p) => (p.f += p.s * (400 / p.tr.L)) < 1);
    for (const p of bp) for (const k of [0, 1]) {
      const [x, y] = p.tr.at(p.f), yy = y - off + k * tile;
      if (yy < -10 || yy > SH + 10) continue;
      sctx.fillStyle = `rgba(${Y},.5)`; sctx.beginPath(); sctx.arc(x, yy, 1.8, 0, 7); sctx.fill();
      sctx.fillStyle = `rgba(${Y},.12)`; sctx.beginPath(); sctx.arc(x, yy, 6, 0, 7); sctx.fill();
    }
  }
  buildBg();
  window.addEventListener('resize', buildBg);

  let last = 0, running = true, bgTick = 0, prev = 0, slow = 0, seen = 0, bgEvery = 2;
  function loop(t) {
    if (!running) return;
    // watch real frame times; on a struggling screen (e.g. 4K) lighten the canvases once or twice
    if (prev && t - prev < 200) { seen++; if (t - prev > 24) slow++; }
    prev = t;
    if (seen >= 90) {
      if (slow / seen > .4 && Q > .35) {
        Q *= .55; bgEvery = 3;
        if (heroRefit) heroRefit(); [SW, SH] = fit(c, sctx, 1.6e6);
      }
      seen = slow = 0;
    }
    if (t - last > 30) { if (heroDraw) heroDraw(); if (++bgTick % bgEvery === 0) drawBg(); last = t; }
    requestAnimationFrame(loop);
  }
  if (reduce) { if (heroDraw) heroDraw(); drawBg(); window.addEventListener('scroll', drawBg, { passive: true }); }
  else requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { running = !document.hidden; prev = 0; if (running && !reduce) requestAnimationFrame(loop); });
})();
