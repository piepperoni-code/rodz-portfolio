/* "Circuit pulse" background sound, made live with the Web Audio API (no audio files):
   a slow echoing arpeggio whose echoes bounce left and right, over a soft drone
   that follows the chord, like pulses running along the traces.
   Browsers only allow sound after the visitor interacts, so it fades in on the
   first click, tap or key press. The floating button turns it on and off, and
   the choice is remembered on this device. */
(() => {
  'use strict';
  const KEY = 'ambientSound';
  let want = true;
  try { if (localStorage.getItem(KEY) === 'off') want = false; } catch (e) {}

  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'snd';
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="snd__spk" d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><g class="snd__bars"><rect x="15" y="9" width="1.8" height="6" rx=".9"/><rect x="18" y="7" width="1.8" height="10" rx=".9"/><rect x="21" y="10" width="1.8" height="4" rx=".9"/></g><path class="snd__x" d="M16 9.5l5 5M21 9.5l-5 5"/></svg><span class="snd__tip"></span>';
  document.body.appendChild(btn);
  const tip = btn.querySelector('.snd__tip');

  let ctx = null, master = null, playing = false;
  function paint() {
    btn.classList.toggle('is-on', want);
    btn.classList.toggle('is-playing', playing);
    btn.classList.toggle('is-waiting', want && !playing);
    btn.setAttribute('aria-pressed', String(want));
    const label = want ? (playing ? 'Background sound on. Turn off' : 'Background sound on. Starts when you click anywhere') : 'Background sound off. Turn on';
    btn.setAttribute('aria-label', label);
    tip.textContent = want ? (playing ? 'Sound on · tap to mute' : 'Sound starts when you tap') : 'Sound off · tap to play';
  }

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

    // room: a soft generated reverb
    const rev = ctx.createConvolver(), len = ctx.sampleRate * 4, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    rev.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = .5; rev.connect(wet); wet.connect(master);
    const dry = ctx.createGain(); dry.gain.value = .55; dry.connect(master);

    // echoes that bounce left and right, like pulses running along two traces
    const pan = (v) => { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (p.pan) p.pan.value = v; return p; };
    const dL = ctx.createDelay(2), dR = ctx.createDelay(2), fL = ctx.createGain(), fR = ctx.createGain(), pL = pan(-.6), pR = pan(.6), tone = ctx.createBiquadFilter();
    dL.delayTime.value = .42; dR.delayTime.value = .63; fL.gain.value = .38; fR.gain.value = .38;
    tone.type = 'lowpass'; tone.frequency.value = 2200;
    dL.connect(fL); fL.connect(dR); dR.connect(fR); fR.connect(dL);          // ping-pong loop
    dL.connect(pL); dR.connect(pR); [pL, pR].forEach((p) => { p.connect(tone); }); tone.connect(rev); tone.connect(dry);

    // the notes go through a low-pass that slowly opens and closes
    const lead = ctx.createBiquadFilter(); lead.type = 'lowpass'; lead.frequency.value = 1800; lead.Q.value = .6;
    const lfo = ctx.createOscillator(), lfoA = ctx.createGain(); lfo.frequency.value = .04; lfoA.gain.value = 700; lfo.connect(lfoA); lfoA.connect(lead.frequency); lfo.start();
    lead.connect(dry); lead.connect(rev); lead.connect(dL);

    // low drone that follows the chord
    const droneBus = ctx.createGain(); droneBus.gain.value = 1; droneBus.connect(dry); droneBus.connect(rev);
    let drone = [];
    function setDrone(root, t) {
      drone.forEach((d) => { d.g.gain.cancelScheduledValues(t); d.g.gain.setValueAtTime(d.g.gain.value, t); d.g.gain.linearRampToValueAtTime(0, t + 3); d.o.stop(t + 3.2); });
      drone = [root - 12, root - 5].map((m, k) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(m); g.gain.value = 0;
        g.gain.linearRampToValueAtTime(k ? .035 : .06, t + 3); o.connect(g); g.connect(droneBus); o.start(t); return { o, g };
      });
    }
    function note(m, t, peak, dur, type) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'triangle'; o.frequency.value = hz(m);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(lead); o.start(t); o.stop(t + dur + .05);
    }
    // four phrases in A minor pentatonic, each over its own root (A, F, C, G)
    const phrases = [
      { root: 57, seq: [57, 60, 64, 67, 69, 67, 64, 60, 62, 64, 69, 72, 69, 64, 62, 60] },
      { root: 53, seq: [57, 60, 65, 69, 72, 69, 65, 60, 64, 65, 69, 72, 74, 72, 69, 65] },
      { root: 48, seq: [55, 60, 64, 67, 72, 67, 64, 60, 62, 64, 67, 72, 76, 72, 67, 64] },
      { root: 55, seq: [55, 59, 62, 67, 71, 67, 62, 59, 62, 64, 67, 71, 74, 71, 67, 62] }
    ];
    const STEP = .56;
    let step = 0, nextT = 0, phrase = -1;
    (function tick() {           // schedule a little ahead of time
      if (!ctx) return;
      const now = ctx.currentTime;
      if (!nextT) nextT = now + .1;
      while (nextT < now + .6) {
        const pi = Math.floor(step / 16) % phrases.length, ph = phrases[pi], i = step % 16;
        if (pi !== phrase) { phrase = pi; setDrone(ph.root, nextT); }
        const accent = i % 4 === 0;
        note(ph.seq[i], nextT, accent ? .075 : .05, accent ? 1.1 : .8);
        if (i === 12 && Math.random() < .5) note(ph.seq[i] + 12, nextT + STEP / 2, .025, 2.4, 'sine');   // a faint shimmer now and then
        step++; nextT += STEP;
      }
      setTimeout(tick, 200);
    })();
    return true;
  }

  function fadeTo(v, sec) {
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(v, t + sec);
  }
  function play() {
    if (!ctx && !build()) return;
    ctx.resume().then(() => { playing = ctx.state === 'running'; fadeTo(.55, 3.5); paint(); }).catch(() => {});
  }
  function stop() {
    playing = false; paint();
    if (!ctx) return;
    fadeTo(0, 1.2);
    setTimeout(() => { if (!want && ctx) ctx.suspend(); }, 1300);
  }

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    want = !want;
    try { localStorage.setItem(KEY, want ? 'on' : 'off'); } catch (er) {}
    if (want) play(); else stop();
    paint();
  });
  // the first interaction anywhere on the page starts it (browsers require one)
  const first = (e) => {
    if (e.target && e.target.closest && e.target.closest('.snd')) return;
    if (want && !playing) play();
    ['pointerdown', 'keydown'].forEach((t) => removeEventListener(t, first, true));
  };
  ['pointerdown', 'keydown'].forEach((t) => addEventListener(t, first, true));
  // quiet while the tab is in the background
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (want) ctx.resume();
  });
  paint();
})();
