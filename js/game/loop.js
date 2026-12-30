'use strict';
// main loop
/* ------------------------------------------------------------- main loop */
function updateKeys(dt) {
  if (!G.human()) return; const now = performance.now(), fine = false;
  for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
    if (!keys[k] || now - keyT[k] < 230) continue;
    const rate = (keys._shift ? 8 : 40) * dt;
    if (k === 'ArrowLeft') adjAngle(rate); if (k === 'ArrowRight') adjAngle(-rate); if (k === 'ArrowUp') adjPower(rate * .9); if (k === 'ArrowDown') adjPower(-rate * .9);
  }
}
function updateAI(dt) {
  const me = G.me, a = G.ai, lvl = a.lvl; a.t += dt;
  if (a.phase === 'wait') { if (a.t > .5) { World.digOut(me); a.go = AI.planMoves(me, lvl); a.phase = 'move'; a.t = 0; } }
  else if (a.phase === 'move') {
    const done = () => { me.drive = 0; a.go = null; a.phase = 'settle'; a.t = 0; };
    if (!a.go) done();
    else if (!me.air && World.isQuiet()) {
      me.drive = a.go.dir;
      if (Math.abs(me.x - a.go.x0) >= a.go.dist - .6 || me.fuel <= 0 || me.blocked || a.t > 5) done();
    }
  } else if (a.phase === 'settle') {
    if (a.t > .3 && !me.air && !me.walk) { a.plan = AI.aim(me, lvl, a.lock); a.looks = botLooks(me, a.plan.id); a.step = -1; a.phase = 'pick'; a.t = 0; }
  } else if (a.phase === 'pick') {   // the bot browses its tray, then settles on the weapon it will really fire
    const i = Math.min(a.looks.length - 1, Math.floor(a.t / .42));
    if (i !== a.step) {
      a.step = i; me.sel = a.looks[i]; a.picked = true; buildTray(); SFX.tick();
      if (i === a.looks.length - 1) banner(esc(me.name.toUpperCase()), 'picks ' + WMAP[me.sel].name, 1100, me.color);
    }
    if (a.t > a.looks.length * .42 + .5) { a.keys = botAimKeys(me, a.plan); a.phase = 'aim'; a.t = 0; }
  } else if (a.phase === 'aim') {    // swing past, stop to think, correct, fine-tune, fire
    let t = a.t, from = a.keys[0];
    for (let i = 1; i < a.keys.length; i++) {
      const to = a.keys[i];
      if (t < to.dur) { const k = t / to.dur, e = k * k * (3 - 2 * k); me.angle = lerp(from.angle, to.angle, e); me.power = lerp(from.power, to.power, e); return; }
      t -= to.dur; from = to;
    }
    me.angle = a.plan.angle; me.power = a.plan.power; fireNow();
  }
}
// cards the bot "looks at" before choosing: up to three others, then the real choice
function botLooks(me, id) {
  const others = me.weapons.filter(w => w !== id).sort(() => Math.random() - .5).slice(0, 2 + (Math.random() < .5 ? 1 : 0));
  return [...others, id];
}
// aim animation: each key is reached `dur` seconds after the previous one (equal keys = hesitation)
function botAimKeys(me, plan) {
  const side = Math.random() < .5 ? 1 : -1, da = 10 + Math.random() * 8, dp = 9 + Math.random() * 7;
  const at = (x, y, dur) => ({ angle: plan.angle + x * side * da, power: clamp(plan.power + y * side * dp, 8, 100), dur });
  const start = { angle: plan.angle + Math.atan2(Math.sin((me.angle - plan.angle) * Math.PI / 180), Math.cos((me.angle - plan.angle) * Math.PI / 180)) * 180 / Math.PI, power: me.power, dur: 0 };
  return [start, at(1, 0, .7), at(1, 0, .35), at(-.5, -1, .55), at(-.5, -1, .25), at(.15, .5, .4), at(0, 0, .3), at(0, 0, .4)];
}
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  Perf.sample(now - last);
  const prev = last, dt = Math.min(.05, (now - last) / 1000); last = now;
  const t0 = performance.now();
  tick(dt); const t1 = performance.now();
  render(); const t2 = performance.now();
  CG.sync(); if (G.st === 'title') drawTankPreview();
  if (!$('#hud').classList.contains('off')) updateHud();
  PerfMon.frame(now, now - prev, t1 - t0, t2 - t1);   // F3 performance panel (ui/perf-monitor.js)
}
function tick(dt) {
  Music.setMode(G.st === 'aim' || G.st === 'busy' || G.st === 'ai' ? 'battle' : 'menu');
  liveGrow();
  if (!G.paused) {
    if (G.st === 'title') demoUpdate(dt);
    World.update(dt);
    updateKeys(dt);
    if (G.human()) G.me.drive = G.paused ? 0 : driveInput(); else if (G.st === 'busy' || G.st === 'over') for (const t of G.tanks) t.drive = 0;
    if (G.human()) { const m = G.me; if (m.walk > 0) G.walkWas = true; else if (G.walkWas && !m.air) { G.walkWas = false; if (Cfg.autoAim && !m.manual) autoAim(m); } }
    if (G.st === 'ai') updateAI(dt);
    if (G.practice && G.rapid && G.st === 'aim' && G.pend) { G.quietT = World.isQuiet() ? G.quietT + dt : 0; if (G.quietT > .5) { G.pend = false; G.quietT = 0; endTurn(); } }     // settle craters / buried tanks once everything has landed
    if (G.st === 'busy') {
      G.busyT += dt; G.quietT = World.isQuiet() ? G.quietT + dt : 0;
      if (G.quietT > .8 || G.busyT > 28) { if (G.busyT > 28) { World.projs.length = 0; World.blobs.length = 0; World.effects.length = 0; World.timers.length = 0; } endTurn(); }
    }
    updateEndFx(dt);
    if (G.st === 'over' && EndFx.kind) {
      const L = G.endLoser, W = G.fwTank;
      if (EndFx.kind === 'win' && W && !W.air) { G.hopT -= dt; if (G.hopT <= 0) { G.hopT = 1.1; W.air = true; W.walk = 0; W.vy = -330; W.fallBy = null; W.hop = false; W.y -= 2; } }
      if (L) {
        if (G.boomN > 0) { G.boomT -= dt; if (G.boomT <= 0) { G.boomT = .35; G.boomN--; FX.explosion(L.x + rnd(-20, 20), L.y - rnd(4, 26), rnd(34, 58), 'fire'); SFX.boom(50); } }
        else if (Math.random() < dt * 22) { FX.smoke(L.x + rnd(-10, 10), L.y - 18, rnd(5, 9), '#2a2630', 1.6, -46); if (Math.random() < .35) FX.p({ x: L.x + rnd(-14, 14), y: L.y - 14, vx: rnd(-10, 10), vy: rnd(-70, -30), life: rnd(.3, .6), size: rnd(2, 4), size2: .5, color: pick(['#ffcf5a', '#ff7a1a']), add: true, alpha: .85 }); }
      }
    }
    if (G.st === 'over' && G.fw > 0) { G.fwT -= dt; if (G.fwT <= 0) { G.fwT = .26; G.fw--; const t = G.fwTank, x = Math.random() < .5 ? t.x + rnd(-120, 120) : rnd(140, VW - 140), y = rnd(90, 280), col = pick(['#ffd27a', '#ff6aa8', '#7ad8ff', '#7affb0', '#b08aff']), col2 = pick(['#ffffff', '#fff2b0']); SFX.boom(40); FX.ring(x, y, 4, 80, .45, col); for (let i = 0; i < 44; i++) FX.spark(x, y, i * TAU / 44, 190 + (i % 2) * 40, rnd(.9, 1.4), 2.6, col, 140); for (let i = 0; i < 22; i++) FX.spark(x, y, rnd(TAU), rnd(40, 130), rnd(.8, 1.5), 2, col2, 120); } }
  }
}
