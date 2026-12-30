/* Contact form niceties: a tick on fields that are filled in correctly,
   and a live character count on the message. Validation and sending
   stay in main.js. */
(() => {
  'use strict';
  const form = document.getElementById('contact-form');
  if (!form) return;
  const tests = {
    'f-name': (v) => v.trim().length > 0,
    'f-email': (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
    'f-message': (v) => v.trim().length > 0
  };
  Object.keys(tests).forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const wrap = el.closest('.fx');
    const sync = () => wrap.classList.toggle('is-valid', tests[id](el.value));
    el.addEventListener('input', sync);
    el.addEventListener('blur', sync);
  });
  const msg = document.getElementById('f-message'), count = document.getElementById('f-message-count');
  if (msg && count) {
    const max = Number(msg.getAttribute('maxlength')) || 1000;
    const upd = () => { count.textContent = `${msg.value.length} / ${max}`; count.classList.toggle('is-near', msg.value.length > max * .9); };
    msg.addEventListener('input', upd);
    form.addEventListener('reset', () => setTimeout(() => { upd(); form.querySelectorAll('.fx').forEach((f) => f.classList.remove('is-valid')); }, 0));
  }
})();
