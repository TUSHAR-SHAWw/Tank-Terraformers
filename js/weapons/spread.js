'use strict';
// splitting and spreading weapons
/* ===================== SPLITTERS & SPREADERS ===================== */
def('cluster', 'Cluster Bomb', { cat: 'Spread', color: '#ffcf5a', icon: 'cluster', pts: 66, rad: 26, desc: 'Bursts into six bomblets at the top of its arc.', ai: { val: 52, aoe: 90 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#ffcf5a', boom: { r: 30, pts: 14 },
    onApex(p, w) { SFX.pop(); FX.ring(p.x, p.y, 4, 34, .3, '#ffcf5a');
      for (let i = 0; i < 6; i++) mini(w, p.owner, p.x, p.y, p.vx * .97 + (i - 2.5) * 38, p.vy * .9 + rnd(-30, 30), { r: 28, pts: 16 }, { size: 3, color: '#ffe08a' }); p.dead = true; } })); } });
def('crackers', 'Cracker Line', { cat: 'Spread', color: '#ff8a5a', icon: 'line', pts: 70, rad: 20, desc: 'On impact, a line of blasts races out along the ground in both directions.', ai: { val: 56, aoe: 120 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#ff8a5a', boom: { r: 24, pts: 12 },
    onHit(p, w, h) { const x0 = p.x, y0 = p.y;
      for (let i = -9; i <= 9; i++) w.after(Math.abs(i) * .04, () => { const x = x0 + i * 20, y = surfaceAt(x, y0 - 70); w.explode(x, y, { owner: p.owner, r: 21, pts: 15, fx: 'small', quiet: Math.abs(i) % 3 !== 0 }); });
      return false; } })); } });
def('scatter', 'Scatter Pop', { cat: 'Spread', color: '#ffb24a', icon: 'scatter', pts: 60, rad: 24, desc: 'On impact, six bullets leap upward and rain back down around the target.', ai: { val: 48, aoe: 90 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#ffb24a', boom: { r: 20, pts: 8 },
    onHit(p, w, h) { BOOM(w, p); for (let i = 0; i < 6; i++) { const ang = -Math.PI / 2 + (i - 2.5) * .24 + rnd(-.05, .05), sp = rnd(300, 420);
      mini(w, p.owner, p.x, p.y - 4, Math.cos(ang) * sp, Math.sin(ang) * sp, { r: 26, pts: 15 }); } return false; } })); } });
def('chain', 'Chain Blast', { cat: 'Spread', color: '#ff7a7a', icon: 'chain', pts: 84, rad: 28, desc: 'A burst of random explosions erupts around the impact point.', ai: { val: 62, aoe: 100 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#ff7a7a', boom: { r: 22, pts: 8 },
    onHit(p, w, h) { const x0 = p.x, y0 = p.y; for (let i = 0; i < 12; i++) w.after(i * .09, () => w.explode(x0 + rnd(-90, 90), y0 + rnd(-70, 6), { owner: p.owner, r: rnd(24, 32), pts: 14, fx: 'small' })); return false; } })); } });
def('carpet', 'Carpet Bomb', { cat: 'Spread', color: '#d8ff7a', icon: 'carpet', pts: 90, rad: 30, desc: 'After the peak it carpets the descent path with eight bombs.', ai: { val: 66, aoe: 110 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#d8ff7a', trail: '#a8ff3a', boom: { r: 30, pts: 18 }, nb: 0, ct: 0,
    onApex(p) { p.carpet = true; },
    update(p, dt, w) { if (!p.carpet) return; p.ct += dt;
      while (p.ct > .075 && p.nb < 8) { p.ct -= .075; p.nb++; SFX.pop(); mini(w, p.owner, p.x, p.y + 4, p.vx * .3, 30, { r: 30, pts: 20 }, { size: 3, color: '#e6ff9a', hitTanks: true }); }
      if (p.nb >= 8) p.dead = true; } })); } });
def('frag', 'Fragger', { cat: 'Spread', color: '#ffe05a', icon: 'frag', pts: 80, rad: 14, desc: 'Detonates near a tank, spraying 30 tiny shrapnel blasts everywhere.', ai: { val: 60, aoe: 110 },
  fire(w, t, a) { const pop = (p, w) => { BOOM(w, p, { r: 18, pts: 5 });
      for (let i = 0; i < 30; i++) { const ang = rnd(TAU), sp = rnd(110, 280); mini(w, p.owner, p.x, p.y, Math.cos(ang) * sp, Math.sin(ang) * sp - 30, { r: 17, pts: 10, fx: 'tiny' }, { g: .45, life: rnd(.5, .8), size: 2 }); } p.dead = true; };
    w.proj(shot(t, a, { color: '#ffe05a', boom: { r: 18, pts: 5 }, onHit(p, w) { pop(p, w); return false; },
      update(p, dt, w) { const e = w.enemyOf(p.owner); if (p.t > .3 && hyp(p.x - e.x, p.y - (e.y - 12)) < 80) pop(p, w); } })); } });
def('split', 'Splitter Bomb', { cat: 'Spread', color: '#ff6aa8', icon: 'split', pts: 120, rad: 26, desc: 'Four rockets leap from the impact and each splits into three bombs.', ai: { val: 80, aoe: 90 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#ff6aa8', boom: { r: 24, pts: 10 },
    onHit(p, w, h) { BOOM(w, p); for (let i = 0; i < 4; i++) { const ang = -Math.PI / 2 + (i - 1.5) * .26, sp = rnd(380, 470);
      mini(w, p.owner, p.x, p.y - 4, Math.cos(ang) * sp, Math.sin(ang) * sp, { r: 24, pts: 12 }, { size: 3.4, color: '#ff8ac0', trail: '#ff4a90',
        onApex(q, w) { SFX.pop(); for (let k = 0; k < 3; k++) mini(w, q.owner, q.x, q.y, (k - 1) * 70 + q.vx * .3, 20, { r: 24, pts: 14 }, { size: 2.8 }); q.dead = true; } }); } return false; } })); } });
def('kernel', 'Kernel Burst', { cat: 'Spread', color: '#fff0a0', icon: 'scatter', pts: 70, rad: 14, desc: 'Sixteen popping kernels bounce once then blast. Chaotic and cheerful.', ai: { val: 46, aoe: 100 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#fff0a0', boom: { r: 18, pts: 6 },
    onHit(p, w) { BOOM(w, p); for (let i = 0; i < 16; i++) { const ang = -Math.PI / 2 + rnd(-1.2, 1.2), sp = rnd(140, 340);
      mini(w, p.owner, p.x, p.y - 4, Math.cos(ang) * sp, Math.sin(ang) * sp, { r: 14, pts: 8, fx: 'tiny' }, { size: 2.4, color: '#fff3b0',
        onHit(q, w, h) { if (h.tank || q.bounces >= 1) { BOOM(w, q); return false; } q.bounces++; w.bounce(q, .55); BOOM(w, q, { r: 10, pts: 3, fx: 'tiny', quiet: true }); return true; } }); } return false; } })); } });
