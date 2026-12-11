'use strict';
// SFX and procedural music
/* ------------------------------------------------------------- AUDIO */
const SFX = (() => {
  let ac = null, master = null, bus = null, nbuf = null, muted = false, sfxVol = 1;
  const last = {};
  function init() {
    if (ac) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.55 * sfxVol * (window.CGMUTE ? 0 : 1);
      const comp = ac.createDynamicsCompressor();
      master.connect(comp); comp.connect(ac.destination); bus = comp;
      nbuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = nbuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
  }
  function resume() { if (ac && (ac.state === 'suspended' || ac.state === 'interrupted')) ac.resume().catch(() => { }); }
  function lim(key, ms) { const n = performance.now(); if (last[key] && n - last[key] < ms) return false; last[key] = n; return true; }
  function tone(f0, f1, dur, type = 'sine', gain = 0.2, delay = 0) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(dur, gain = 0.3, f0 = 2000, f1 = 200, delay = 0, type = 'lowpass', q = 0.8) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay;
    const s = ac.createBufferSource(); s.buffer = nbuf;
    const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 1.5, dur + 0.05);
  }
  return {
    init, resume, get ac() { return ac; }, get out() { return bus; }, setVol(v) { sfxVol = v; if (master) master.gain.value = 0.55 * v * (window.CGMUTE ? 0 : 1); },
    toggle() { muted = !muted; return muted; },
    get muted() { return muted; },
    ui() { tone(520, 760, 0.07, 'triangle', 0.07); },
    tick() { tone(900, 900, 0.025, 'square', 0.025); },
    deny() { tone(180, 120, 0.12, 'sawtooth', 0.06); },
    shoot(p = 0.5) { noise(0.18, 0.2, 2400, 300, 0, 'bandpass', 1.2); tone(220 + p * 120, 70, 0.2, 'triangle', 0.16); },
    boom(r = 30) {
      const big = r > 55; if (r > 40) Music.duck();
      if (!lim('boom' + big, big ? 70 : 30)) return;
      const dur = 0.22 + r / 170, gain = clamp(0.12 + r / 280, 0.1, 0.5);
      noise(dur, gain, 1200 + r * 8, 70, 0, 'lowpass', 0.9);
      if (r > 28) tone(120, 38, dur, 'sine', gain * 0.9);
      if (big) noise(dur * 1.4, gain * 0.7, 500, 40, 0.04, 'lowpass', 0.6);
    },
    pop() { if (!lim('pop', 25)) return; noise(0.07, 0.1, 3000, 800, 0, 'bandpass', 2); tone(500, 200, 0.06, 'square', 0.04); },
    laser() { tone(2200, 260, 0.28, 'sawtooth', 0.07); tone(1100, 130, 0.3, 'square', 0.04); },
    rail() { tone(90, 2400, 0.12, 'sawtooth', 0.08); noise(0.5, 0.25, 4000, 200, 0.1, 'bandpass', 0.6); },
    zap() { if (!lim('zap', 60)) return; noise(0.2, 0.15, 6000, 800, 0, 'highpass', 0.8); tone(900, 200, 0.14, 'square', 0.05); },
    thud() { if (!lim('thud', 60)) return; tone(110, 45, 0.16, 'sine', 0.2); noise(0.1, 0.12, 600, 120); },
    bounce() { if (!lim('bnc', 40)) return; tone(320, 140, 0.09, 'sine', 0.09); },
    sizzle() { if (!lim('siz', 90)) return; noise(0.16, 0.05, 7000, 3000, 0, 'highpass', 0.5); },
    whoosh() { noise(0.5, 0.14, 300, 3000, 0, 'bandpass', 1.5); },
    rumble() { if (!lim('rum', 120)) return; noise(0.3, 0.12, 200, 60, 0, 'lowpass', 0.7); },
    hit(big) { tone(big ? 880 : 660, big ? 1320 : 990, 0.18, 'triangle', 0.1); tone(big ? 1320 : 990, big ? 1760 : 1320, 0.22, 'triangle', 0.08, 0.09); },
    cheer() { [520, 660, 780, 1040].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.09, i * 0.1)); },
    lose() { [440, 370, 311, 247].forEach((f, i) => tone(f, f * 0.98, 0.25, 'triangle', 0.08, i * 0.14)); },
    turn() { tone(660, 660, 0.07, 'sine', 0.06); tone(880, 880, 0.09, 'sine', 0.06, 0.07); },
    pick() { tone(440, 880, 0.08, 'triangle', 0.08); tone(880, 1320, 0.08, 'triangle', 0.06, 0.06); }
  };
})();

/* ------------------------------------------------------------- MUSIC (procedural, Am-F-C-G loop) */
const Music = (() => {
  let out = null, nb = null, timer = null, step = 0, next = 0, mode = 'menu', on = true, vol = 1;
  const BPM = { menu: 86, battle: 116 };
  const CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], BS = [45, 41, 36, 43];
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  const ready = () => {
    const ac = SFX.ac; if (!ac) return false;
    if (!out) { out = ac.createGain(); out.gain.value = .6 * vol * (window.CGMUTE ? 0 : 1); out.connect(SFX.out); nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return true;
  };
  function note(f, t, dur, type, gain, lp, atk = .012) {
    const ac = SFX.ac, o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
    fl.type = 'lowpass'; fl.frequency.value = lp; o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(gain, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05);
  }
  function drum(k, t) {
    const ac = SFX.ac;
    if (k === 'k') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .14); g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(g); g.connect(out); o.start(t); o.stop(t + .22); return; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), sn = k === 's'; s.buffer = nb;
    f.type = sn ? 'bandpass' : 'highpass'; f.frequency.value = sn ? 1800 : 7500; f.Q.value = .9;
    const d = sn ? .13 : .035; g.gain.setValueAtTime(sn ? .22 : .07, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .5, d + .02);
  }
  function play(st, t) {
    const sp = 60 / BPM[mode] / 4, bar = (st >> 4) & 3, s = st & 15, ch = CH[bar], bat = mode === 'battle';
    if (s === 0) ch.forEach(m => note(mf(m), t, sp * 15, 'triangle', bat ? .028 : .04, 900, .25));
    if (s % 2 === 0) { const idx = [0, 1, 2, 1, 2, 1, 0, 2][s >> 1], oct = (s === 6 || s === 14) ? 24 : 12; note(mf(ch[idx] + oct), t, sp * 1.8, bat ? 'square' : 'triangle', bat ? .02 : .045, bat ? 2200 : 1800); }
    if (bat) {
      if (s % 2 === 0 || s === 11) note(mf(BS[bar] + ((s === 6 || s === 14) ? 12 : 0)), t, sp * 1.6, 'sawtooth', .09, 420);
      if (s % 4 === 0 || s === 10) drum('k', t);
      if (s === 4 || s === 12) drum('s', t);
      if (s % 2 === 1) drum('h', t);
    } else if (s === 0 || s === 8) note(mf(BS[bar]), t, sp * 6, 'sine', .08, 300, .05);
  }
  function sched() {
    const ac = SFX.ac; if (!ac || !on) return;
    if (next < ac.currentTime - .2) next = ac.currentTime + .05;
    while (next < ac.currentTime + .3) { if (ac.state === 'running') play(step, next); next += 60 / BPM[mode] / 4; step++; }
  }
  return {
    get on() { return on; }, setVol(v) { vol = v; if (out) { out.gain.cancelScheduledValues(0); out.gain.value = .6 * v * (window.CGMUTE ? 0 : 1); } },
    setMode(m) { mode = m; if (on && !timer && ready()) { next = SFX.ac.currentTime + .1; step = 0; timer = setInterval(sched, 60); } },
    toggle() { on = !on; if (!on) { clearInterval(timer); timer = null; } return on; },
    duck() { if (!out) return; const t = SFX.ac.currentTime, g = out.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(.2 * vol, t + .02); g.linearRampToValueAtTime(.6 * vol, t + .7); }
  };
})();
