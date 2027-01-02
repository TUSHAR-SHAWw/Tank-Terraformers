'use strict';
// SFX and procedural music
/* ------------------------------------------------------------- AUDIO */
const SFX = (() => {
  const SFX_GAIN = 2.2;   // master SFX level (was 0.55; x4 louder). Music has its own gain and is not affected
  let ac = null, master = null, fin = null, bus = null, nbuf = null, muted = false, sfxVol = 1;
  const last = {};
  function init() {
    if (ac) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = SFX_GAIN * sfxVol * (window.CGMUTE ? 0 : 1);
      const comp = ac.createDynamicsCompressor();
      /* fin = last gain before the speakers: SFX and music both pass through it, so CrazyGames mute / ad mute silences everything, whatever any sound does on its own */
      fin = ac.createGain(); fin.gain.value = window.CGMUTE ? 0 : 1;
      master.connect(comp); comp.connect(fin); fin.connect(ac.destination); bus = comp;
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

  /* ------------------------------------------------------------------
     PER-WEAPON SOUND DESIGN
     Every weapon has three voices, looked up by weapon id in PROF below:
       launch    (FIRE)  - played when the weapon is fired
       in flight (FLY)   - hiss / whistle / crackle / hum while the projectile travels
       impact    (HIT)   - layered on top of the generic boom() when it lands
     PROF entry format: 'launchVoice[:k]|flyVoice[:k]|impactVoice[:k]'  ('none' = silent slot, k = size/strength multiplier)
     ------------------------------------------------------------------ */
  const R = (a, b) => a + Math.random() * (b - a);
  const SCALE = [523, 659, 784, 988, 1175, 1568];
  const FIRE = {
    cannon(k = 1, p = .5) { noise(.15, .22, 2800, 300, 0, 'bandpass', 1.1); tone((190 + p * 90) / k, 60, .2, 'triangle', .16 * k); tone(95 / k, 40, .2, 'sine', .12 * k); },
    springcannon(k = 1, p = .5) { FIRE.cannon(1, p); tone(300, 760, .12, 'sine', .08, .05); },
    burst(n = 3) { n = n | 0; const gap = n > 3 ? .05 : .08; for (let i = 0; i < n; i++) { noise(.1, .15, 2600, 400, i * gap, 'bandpass', 1.2); tone(280 + i * 30, 90, .12, 'triangle', .11, i * gap); } },
    crack(k = 1) { noise(.07, .3 * k, 7000, 1500, 0, 'highpass', .6); tone(1400, 300, .09, 'square', .07); noise(.3, .15 * k, 2400, 200, .02, 'bandpass', .9); },
    nuke(k = 1) { tone(75, 28, .8 * k, 'sawtooth', .12); tone(55, 24, .9 * k, 'sine', .3); noise(.7 * k, .22, 600, 60, 0, 'lowpass', .6); tone(180, 360, .5, 'triangle', .05); },
    rocket(k = 1) { noise(.35, .2 * k, 800, 3500, 0, 'bandpass', 1.3); tone(140, 420, .3, 'sawtooth', .06 * k); noise(.08, .15, 4000, 1500, 0, 'highpass'); },
    salvo(n = 4) { n = n | 0; for (let i = 0; i < n; i++) { noise(.3, .14, 800, 3500, i * .09, 'bandpass', 1.3); tone(140, 420, .25, 'sawtooth', .05, i * .09); } },
    crackers() { for (let i = 0; i < 6; i++) { noise(.04, .14, 5000, 2000, i * .045, 'highpass'); tone(R(600, 900), 300, .04, 'square', .05, i * .045); } },
    mortar(k = 1) { tone(180 / k, 70 / k, .14 + .04 * k, 'sine', .2 * k); noise(.1, .15 * k, 900, 150, 0, 'lowpass'); tone(520, 220, .12, 'triangle', .06, .02); },
    spring(k = 1) { tone(260, 780, .14, 'sine', .14 * k); tone(780, 300, .18, 'sine', .1 * k, .1); tone(300, 560, .1, 'triangle', .06, .2); },
    disc() { tone(900, 1500, .16, 'sawtooth', .05); tone(1500, 700, .2, 'triangle', .05, .1); noise(.2, .08, 6000, 2000, 0, 'bandpass', 3); },
    ratchet() { for (let i = 0; i < 6; i++) { tone(600 + i * 60, 500, .03, 'square', .05, i * .045); noise(.04, .06, 3000, 1500, i * .045, 'bandpass', 2); } },
    chain() { for (let i = 0; i < 3; i++) { noise(.04, .18, 4000, 1500, i * .05, 'bandpass', 4); tone(300 + i * 80, 200, .06, 'square', .05, i * .05); } noise(.3, .2, 500, 2500, .1, 'bandpass', 1); },
    charge(k = 1) { tone(300, 1800 * k, .22, 'sawtooth', .06); tone(1800, 600, .12, 'square', .05, .2); noise(.2, .1, 7000, 2000, .15, 'highpass'); },
    clod(k = 1) { noise(.2, .2 * k, 700, 150, 0, 'lowpass', .8); tone(130 / k, 55, .2, 'sine', .2 * k); noise(.12, .08, 1800, 500, .05, 'bandpass'); },
    drill(k = 1) { tone(80 * k, 260 * k, .35, 'sawtooth', .07); tone(160 * k, 520 * k, .35, 'square', .03); noise(.35, .12, 1200, 3000, 0, 'bandpass', 2); },
    clunk(k = 1) { tone(70 / k, 40, .22, 'square', .14); noise(.08, .2, 1800, 250, 0, 'bandpass', 2); tone(140, 60, .12, 'triangle', .1, .08); tone(900, 500, .06, 'square', .04, .14); },
    ignite(k = 1) { noise(.45, .22 * k, 500, 3200, 0, 'bandpass', .9); noise(.3, .12, 3000, 6000, .05, 'highpass'); tone(120, 70, .3, 'sawtooth', .05); },
    lava() { tone(90, 160, .15, 'sine', .2); tone(140, 70, .2, 'sine', .18, .12); noise(.3, .12, 500, 200, 0, 'lowpass', .9); noise(.1, .08, 3500, 900, .1, 'bandpass', 2); },
    squelch() { tone(240, 90, .14, 'sine', .14); tone(420, 160, .1, 'sine', .1, .06); noise(.15, .1, 1800, 400, 0, 'bandpass', 3); },
    glob() { tone(200, 480, .16, 'sine', .14); tone(480, 180, .16, 'sine', .1, .14); noise(.2, .07, 900, 400, 0, 'bandpass', 3); },
    paint() { tone(380, 900, .08, 'sine', .12); tone(900, 420, .08, 'sine', .08, .07); noise(.12, .1, 2500, 900, 0, 'bandpass', 2); },
    ice() { [1800, 2400, 3100].forEach((f, i) => tone(f, f, .12, 'sine', .08, i * .04)); noise(.08, .1, 9000, 4000, 0, 'highpass'); },
    void() { tone(300, 60, .6, 'sine', .2); tone(150, 40, .7, 'sawtooth', .06); noise(.5, .12, 2500, 200, 0, 'bandpass', 4); },
    wildFire() { for (let i = 0; i < 5; i++) { const f = SCALE[(Math.random() * 6) | 0]; tone(f, f * R(.8, 1.3), .07, 'square', .06, i * .045); } },
    beacon() { tone(1300, 1300, .07, 'sine', .1); tone(1700, 1700, .07, 'sine', .1, .09); tone(2100, 2100, .09, 'sine', .1, .18); },
    windUp() { noise(.6, .16, 300, 1500, 0, 'bandpass', 2); tone(200, 420, .5, 'triangle', .04); },
    hydraulic() { tone(55, 170, .6, 'sawtooth', .06); noise(.6, .12, 300, 900, 0, 'lowpass', .9); tone(900, 500, .06, 'square', .03, .55); },
    shield() { tone(300, 1300, .45, 'sine', .12); tone(600, 2400, .4, 'triangle', .05, .06); tone(1800, 1800, .25, 'sine', .05, .4); },
    thrust() { noise(.55, .2, 400, 2600, 0, 'bandpass', .9); tone(90, 220, .45, 'sawtooth', .07); }
  };
  const tick = (p, dt, iv) => { p._sa = (p._sa || 0) + dt; if (p._sa < iv) return false; p._sa = 0; return true; };
  const FLY = {
    whistle(p, dt, k = 1) { if (!p._wh && p.vy > 90 && p.t > .2) { p._wh = 1; if (lim('whist', 80)) tone(2000 * k, 750, .6, 'sine', .035); } },
    zip(p) { if (!p._zp && p.t > .02) { p._zp = 1; if (lim('zip', 80)) noise(.3, .09, 7000, 1200, 0, 'bandpass', 3); } },
    siren(p, dt, k = 1) { if (tick(p, dt, .32) && lim('siren', 150)) { tone(130 * k, 95 * k, .34, 'sawtooth', .035); tone(260 * k, 190 * k, .3, 'sine', .025); } },
    hiss(p, dt) { if (tick(p, dt, .07) && lim('hiss', 55)) noise(.1, .07, 1500, 3500, 0, 'bandpass', 1.2); },
    crackle(p, dt) { if (tick(p, dt, .06) && Math.random() < .75 && lim('crk', 50)) noise(.04, .09, 5000, 2500, 0, 'highpass'); },
    bubble(p, dt) { if (tick(p, dt, .12) && lim('bub', 100)) tone(R(120, 260), R(180, 320), .07, 'sine', .05); },
    sizzle(p, dt) { if (tick(p, dt, .1) && lim('szf', 80)) noise(.07, .05, 7000, 4000, 0, 'highpass'); },
    tinkle(p, dt) { if (tick(p, dt, .09) && lim('tnk', 70)) { const f = R(2500, 5000); tone(f, f, .07, 'sine', .035); } },
    buzz(p, dt) { if (tick(p, dt, .05) && lim('buz', 45)) { noise(.05, .08, 6000, 2000, 0, 'bandpass', 3); tone(R(150, 320), R(100, 200), .05, 'sawtooth', .03); } },
    voidFly(p, dt) { if (tick(p, dt, .26) && lim('vfly', 200)) { tone(170, 100, .32, 'sine', .07); tone(240, 140, .3, 'triangle', .03); } },
    drill(p, dt) { if (tick(p, dt, .06) && lim('drl', 50)) { tone(R(110, 150), R(80, 120), .08, 'sawtooth', .04); noise(.06, .06, 1500, 800, 0, 'bandpass', 2); } },
    whirr(p, dt) { if (tick(p, dt, .06) && lim('whr', 50)) tone(R(1000, 1300), R(800, 1100), .07, 'triangle', .03); },
    swish(p, dt) { if (tick(p, dt, .22) && lim('swi', 150)) noise(.18, .07, 500, 1800, 0, 'bandpass', 1); },
    wobble(p, dt, k = 1) { if (tick(p, dt, .16) && lim('wob', 120)) tone(R(190, 270) * k, R(120, 200) * k, .14, 'sine', .04); },
    hum(p, dt) { if (tick(p, dt, .18) && lim('hum', 130)) tone(90, 80, .2, 'square', .022); },
    wind(p, dt) { if (tick(p, dt, .2) && lim('wnd', 150)) noise(.35, .09, 400, 1300, 0, 'bandpass', 2); },
    sparkle(p, dt) { if (tick(p, dt, .08) && lim('spk', 60)) { const f = SCALE[(Math.random() * 6) | 0]; tone(f, f, .07, 'square', .03); } },
    rumble(p, dt, k = 1) { if (tick(p, dt, .25) && lim('rmb', 200)) noise(.3, .07 * k, 300, 100, 0, 'lowpass'); },
    skitter(p, dt) { if (tick(p, dt, .07) && lim('skt', 55)) tone(R(500, 800), R(400, 600), .03, 'square', .03); },
    beaconFly(p, dt) { if (tick(p, dt, .15) && lim('bcn', 100)) tone(1400, 1400, .04, 'sine', .05); },
    spin(p, dt) { if (tick(p, dt, .2) && lim('spn', 150)) tone(R(300, 400), R(380, 500), .08, 'sine', .025); }
  };
  const HIT = {
    shell(g) { noise(.06, .2 * g, 6000, 1500, 0, 'highpass'); tone(300, 100, .1, 'triangle', .08 * g); },
    heavy(g) { tone(70, 28, .5, 'sine', .28 * g); noise(.4, .18 * g, 700, 60, 0, 'lowpass', .8); noise(.08, .18, 5000, 900, 0, 'highpass'); },
    crump(g) { tone(95, 45, .2, 'sine', .18 * g); noise(.18, .13 * g, 500, 100, 0, 'lowpass'); },
    ping(g) { tone(2400, 1800, .2, 'sine', .08); noise(.05, .2, 8000, 2000, 0, 'highpass'); tone(130, 50, .14, 'sine', .14 * g); },
    nuke() { tone(45, 20, 1.2, 'sine', .38); noise(1.1, .28, 500, 40, .05, 'lowpass', .6); noise(.3, .18, 6000, 500, 0, 'highpass'); noise(.8, .14, 300, 40, .5, 'lowpass', .7); },
    mega() { HIT.nuke(); tone(38, 18, 1.5, 'sine', .3, .25); noise(.9, .2, 400, 30, .3, 'lowpass', .6); },
    boing() { tone(300, 120, .1, 'sine', .12); tone(520, 240, .12, 'triangle', .06, .04); },
    skip() { tone(3000, 2000, .12, 'triangle', .07); tone(1500, 900, .1, 'sine', .06, .05); noise(.05, .1, 7000, 3000, 0, 'highpass'); },
    iron(g) { tone(95, 40, .3, 'sine', .25 * g); noise(.06, .28, 3000, 600, 0, 'bandpass', 3); tone(620, 610, .35, 'triangle', .06); tone(930, 920, .3, 'triangle', .03); },
    rkt(g) { noise(.25, .18 * g, 3500, 300, 0, 'bandpass', 1); tone(180, 50, .18, 'sawtooth', .07 * g); },
    zapHit() { noise(.2, .16, 7000, 1500, 0, 'highpass'); tone(1200, 200, .18, 'sawtooth', .06); tone(800, 1600, .1, 'square', .04, .04); },
    stormHit() { HIT.zapHit(); for (let i = 1; i < 5; i++) { noise(.08, .12, 6500, 1800, i * .07, 'highpass'); tone(R(500, 1500), 200, .1, 'sawtooth', .04, i * .07); } },
    sand() { noise(.4, .18, 1500, 300, 0, 'lowpass'); noise(.3, .1, 5000, 2000, .05, 'highpass'); },
    glueHit() { tone(180, 90, .12, 'sine', .18); tone(400, 150, .2, 'sine', .1, .05); noise(.15, .1, 1200, 400, 0, 'bandpass', 3); },
    drillHit() { noise(.25, .2, 2500, 400, 0, 'bandpass', 3); tone(100, 220, .22, 'sawtooth', .08); tone(70, 50, .12, 'square', .08, .2); },
    mountain() { tone(60, 25, .7, 'sine', .34); noise(.7, .22, 500, 60, 0, 'lowpass'); for (let i = 0; i < 3; i++) noise(.12, .12, 1200, 300, .12 + i * .13, 'lowpass'); },
    slam(g) { tone(65, 30, .3, 'square', .14 * g); noise(.12, .26, 1500, 150, 0, 'bandpass'); tone(40, 25, .4, 'sine', .28 * g); },
    paintHit() { noise(.1, .15, 2500, 700, 0, 'bandpass', 2); tone(500, 200, .1, 'sine', .1); tone(260, 420, .08, 'sine', .08, .08); },
    popcorn() { for (let i = 0; i < 5; i++) { tone(R(350, 900), R(150, 300), .05, 'square', .06, i * .06 + R(0, .03)); noise(.03, .1, 4000, 1500, i * .06, 'highpass'); } },
    napalmHit() { noise(.5, .2, 1500, 200, 0, 'lowpass'); noise(.35, .14, 5000, 1500, .05, 'highpass'); },
    magmaHit() { tone(90, 160, .15, 'sine', .2); tone(140, 70, .22, 'sine', .18, .12); noise(.4, .14, 500, 200, 0, 'lowpass', .9); noise(.3, .08, 6000, 3000, .1, 'highpass'); },
    acidHit() { noise(.35, .14, 7000, 2500, 0, 'highpass'); tone(300, 100, .15, 'sine', .1); tone(450, 160, .12, 'sine', .07, .1); },
    iceHit() { for (let i = 0; i < 6; i++) { const f = R(2000, 4800); tone(f, f * .8, .08, 'sine', .055, R(0, .1)); } noise(.1, .12, 9000, 4000, 0, 'highpass'); },
    wellHit() { noise(.5, .15, 200, 3000, 0, 'bandpass', 3); tone(80, 35, .5, 'sine', .2); tone(400, 900, .4, 'sine', .04); },
    wildHit() { for (let i = 0; i < 5; i++) { const f = SCALE[i]; tone(f, f, .08, 'square', .05, i * .05); } noise(.15, .12, 4000, 1200, 0, 'bandpass', 2); },
    meteorHit() { noise(.5, .22, 2000, 150, 0, 'lowpass'); tone(100, 40, .4, 'sine', .22); noise(.25, .12, 6000, 1500, 0, 'highpass'); },
    lockon() { tone(1800, 1800, .06, 'sine', .1); tone(900, 900, .1, 'sine', .08, .07); },
    dirtHit() { noise(.3, .2, 800, 150, 0, 'lowpass'); tone(90, 50, .15, 'sine', .15); },
    mudHit() { noise(.2, .16, 1200, 300, 0, 'lowpass'); tone(250, 100, .12, 'sine', .12); noise(.1, .08, 2500, 900, .05, 'bandpass', 2); },
    rubber() { HIT.boing(); noise(.05, .12, 3500, 1200, 0, 'bandpass', 2); },
    chainHit(g) { HIT.crump(g); noise(.05, .15, 3000, 900, .1, 'bandpass', 2); tone(500, 200, .06, 'square', .05, .1); },
    laserHit() { noise(.25, .1, 8000, 3000, 0, 'highpass'); tone(1800, 400, .2, 'sawtooth', .05); },
    railHit() { tone(120, 50, .25, 'sine', .2); noise(.2, .2, 6000, 600, 0, 'bandpass', 1); },
    deepHit(g) { HIT.ping(g); tone(55, 25, .6, 'sine', .3); noise(.5, .2, 500, 50, 0, 'lowpass'); },
    gust() { noise(.5, .15, 500, 2000, 0, 'bandpass', 2); }
  };
  const PROF_SRC = {
    shell: 'cannon|whistle|shell', bertha: 'cannon:1.5|whistle:.8|heavy', triple: 'burst:3|whistle|shell', fan: 'burst:5|whistle|shell',
    sniper: 'crack|zip|ping', nuke: 'nuke|siren|nuke', mega: 'nuke:1.4|siren:1.3|mega',
    hopper: 'spring|spin|boing', skipper: 'disc|whirr|skip', crawler: 'ratchet|skitter|crump', wreck: 'chain|swish|iron',
    seeker: 'rocket|hiss|rkt', quad: 'salvo:4|hiss|rkt', plumb: 'mortar|whistle|crump', zapper: 'charge|buzz|zapHit',
    quicksand: 'clod|rumble:.5|sand', glue: 'glob|wobble|glueHit', digger: 'drill|drill|drillHit', mountain: 'clod:1.6|rumble|mountain',
    remover: 'clunk:1.4|hum|slam', bpaint: 'paint|wobble:1.3|paintHit', springer: 'springcannon|whistle|shell', pogo: 'spring:1.2|none|boing',
    rubber: 'mortar|none|rubber', cluster: 'mortar|whistle|crump', crackers: 'crackers|hiss|rkt:.7', scatter: 'mortar:.7|whistle|crump',
    chain: 'mortar|whistle|chainHit', carpet: 'mortar:1.3|whistle|crump:1.4', frag: 'cannon:.8|whistle|shell', split: 'rocket:.9|hiss|rkt',
    kernel: 'spring:.8|none|popcorn', napalm: 'ignite|crackle|napalmHit', magma: 'lava|bubble|magmaHit', acid: 'squelch|sizzle|acidHit',
    sleet: 'ice|tinkle|iceHit', laser: 'none|none|laserHit', rail: 'none|none|railHit', storm: 'charge:1.2|buzz|stormHit', well: 'void|voidFly|wellHit',
    twister: 'windUp|wind|gust', wild: 'wildFire|sparkle|wildHit', meteor: 'ignite:1.2|crackle|meteorHit', orbital: 'beacon|beaconFly|lockon',
    dirtball: 'clod:.8|none|dirtHit', mud: 'clod:.7|none|mudHit', tunneler: 'drill:.8|drill|drillHit', piston: 'clunk|hum|slam',
    cratering: 'cannon:1.2|whistle|shell:1.2', rampart: 'clunk:1.2|hum|slam:1.2', riser: 'hydraulic|none|none', dome: 'shield|none|none',
    jets: 'thrust|none|none', burrower: 'drill:1.1|drill|drillHit', deep: 'crack:.8|zip|deepHit',
    /* bundle weapons (all reuse the voices above) */
    overcharge: 'charge|buzz|zapHit', thornguard: 'shield|none|shell', siphon: 'squelch|hiss|shell',
    firewall: 'ignite|crackle|napalmHit', fuelspill: 'glob|none|shell', volcano: 'lava|bubble|magmaHit',
    windanchor: 'shield|none|shell', balllightning: 'charge|buzz|zapHit', thunderhead: 'charge:1.2|buzz|stormHit',
    sticky: 'clunk|none|heavy', bunkerbuster: 'drill|drill|drillHit', faultline: 'clod|rumble|slam',
    echo: 'beacon|none|shell', swap: 'void|voidFly|shell', triplebeam: 'beacon|beaconFly|laserHit',
    molten: 'lava|bubble|magmaHit', ironrain: 'cannon:1.1|whistle|iron', steelstorm: 'salvo:5|zip|ping',
    tether: 'chain|hum|iron', sinkhole: 'clod:1.2|rumble|sand', loanshot: 'nuke:1.2|siren|mega',
    sunspot: 'beacon|none|zapHit', plasmaarc: 'charge:1.1|buzz|stormHit', supernova: 'nuke:1.2|siren|mega',
    mirrorwall: 'shield|crackle|shell', toxicbloom: 'squelch|hiss|acidHit', corrosionmine: 'glob|none|acidHit',
    cloakshell: 'shield|crackle|shell', decoybeacon: 'beacon|none|shell', phaseshift: 'void|voidFly|deepHit',
    bountymark: 'beacon|none|shell', glidebomb: 'rocket:.9|hiss|rkt', skyhook: 'chain|hum|iron'
  };
  const PROF = {};
  function prof(id) {
    if (!id) return null; let o = PROF[id]; if (o !== undefined) return o;
    const src = PROF_SRC[id]; if (!src) return (PROF[id] = null);
    const part = t => { const [n, k] = t.split(':'); return n === 'none' ? null : [n, k === undefined ? 1 : +k]; };
    const [f, y, h] = src.split('|').map(part); return (PROF[id] = { f, y, h });
  }
  return {
    setMute(m) { if (fin) fin.gain.value = m ? 0 : 1; },
    init, resume, get ac() { return ac; }, get out() { return bus; }, setVol(v) { sfxVol = v; if (master) master.gain.value = SFX_GAIN * v * (window.CGMUTE ? 0 : 1); },
    toggle() { muted = !muted; return muted; },
    get muted() { return muted; },
    ui() { tone(520, 760, 0.07, 'triangle', 0.07); },
    tick() { tone(900, 900, 0.025, 'square', 0.025); },
    deny() { tone(180, 120, 0.12, 'sawtooth', 0.06); },
    /** weapon launch sound; returns true when the weapon has its own profile (so the generic shoot() is skipped) */
    wfire(id, pw = .5) { const f = prof(id); if (!f) return false; const fn = f.f && FIRE[f.f[0]]; if (fn) fn(f.f[1], pw); return true; },
    /** in-flight sound, called every sim step for every live projectile (each voice throttles itself) */
    wfly(p, dt) { const f = prof(p.cid || p.wid); if (!f || !f.y) return; const fn = FLY[f.y[0]]; if (fn) fn(p, dt, f.y[1]); },
    /** impact sound layered on the generic boom(); r = blast radius */
    whit(id, r = 30) { const f = prof(id); if (!f || !f.h) return; const fn = HIT[f.h[0]]; if (!fn || !lim('h' + f.h[0], 45)) return; fn(Math.min(1.4, Math.max(.45, r / 36)) * f.h[1]); },
    /** ongoing burning / bubbling / sizzling of flowing blobs (napalm, magma, acid) */
    blob(b, dt) {
      if (b.kind === 'fire') { if (Math.random() < dt * 8 && lim('bfi', 70)) noise(.05, .08, 5000, 2500, 0, 'highpass'); }
      else if (b.kind === 'lava') { if (Math.random() < dt * 5 && lim('bla', 110)) tone(R(90, 200), R(120, 260), .09, 'sine', .06); }
      else if (b.kind === 'acid') { if (Math.random() < dt * 6 && lim('bac', 90)) noise(.07, .05, 7000, 4000, 0, 'highpass'); }
    },
    tink() { if (lim('tink', 40)) { const f = R(2600, 4800); tone(f, f * .8, .07, 'sine', .05); } },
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
    duck() { if (!out) return; const t = SFX.ac.currentTime, g = out.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(.2 * vol, t + .02); g.linearRampToValueAtTime(.6 * vol * (window.CGMUTE ? 0 : 1), t + .7); }
  };
})();
