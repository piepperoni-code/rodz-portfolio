/* Side menu: lights up the contact point of the section you're in and
   runs the current down the trace as you scroll. */
(() => {
  const rail = document.querySelector('.rail');
  if (!rail) return;
  const links = [...rail.querySelectorAll('.rail__link')];
  const secs = links.map((a) => document.getElementById(a.dataset.sec));
  const track = rail.querySelector('.rail__track'), logo = rail.querySelector('.rail__logo');
  let ticking = false;

  function update() {
    ticking = false;
    const line = innerHeight * 0.4;
    let i = 0;
    secs.forEach((s, k) => { if (s && s.getBoundingClientRect().top <= line) i = k; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) i = secs.length - 1;
    // how far through this section we are, to carry the current toward the next contact point
    const s = secs[i], r = s.getBoundingClientRect();
    const t = i === secs.length - 1 ? 0 : Math.min(1, Math.max(0, (line - r.top) / r.height));
    const vias = links.map((a) => a.querySelector('.rail__via'));
    const top = track.getBoundingClientRect().top;
    const y = (k) => { const b = vias[k].getBoundingClientRect(); return b.top + b.height / 2 - top; };
    const fill = i < secs.length - 1 ? y(i) + (y(i + 1) - y(i)) * t : y(i);
    track.style.setProperty('--fill', `${Math.max(0, fill)}px`);
    links.forEach((a, k) => {
      a.classList.toggle('is-active', k === i);
      a.classList.toggle('is-past', k < i);
      if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    rail.classList.toggle('is-on', !document.documentElement.classList.contains('cine-hold'));
    if (logo) logo.tabIndex = document.documentElement.classList.contains('nav-hidden') ? 0 : -1;
  }
  const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  new MutationObserver(ask).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  update();
})();
