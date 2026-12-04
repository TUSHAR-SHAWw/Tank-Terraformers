'use strict';
// Blast, Bounce, Roll and Smart weapons
/* ===================== BLAST ===================== */
def('shell', 'Standard Shell', { cat: 'Blast', color: '#ffd27a', icon: 'shell', pts: 34, rad: 38, desc: 'The dependable all-rounder. Medium blast, solid points.', ai: { val: 34, aoe: 50 },
  fire(w, t, a) { w.proj(shot(t, a, { boom: { r: 38, pts: 34 } })); } });
def('bertha', 'Big Bertha', { cat: 'Blast', color: '#ff9a5a', icon: 'shell', pts: 24, rad: 74, desc: 'Fat shell, huge crater, modest damage. Hard to miss with.', ai: { val: 24, aoe: 86 },
  fire(w, t, a) { w.proj(shot(t, a, { r: 5, size: 5.5, color: '#ffb070', boom: { r: 76, pts: 25, kick: .8 } })); } });
def('triple', 'Triple Threat', { cat: 'Blast', color: '#ffe27a', icon: 'multi', pts: 60, rad: 30, desc: 'Three shells in a tight fan. Covers more ground.', ai: { val: 40, aoe: 70 },
  fire(w, t, a) { for (const o of [-6, 0, 6]) w.proj(Object.assign(shot(t, a, { size: 2.8, boom: { r: 30, pts: 24 } }), rotv(a, o))); muzzle(a); } });
def('fan', 'Fan Fire', { cat: 'Blast', color: '#ffc04a', icon: 'multi', pts: 68, rad: 28, desc: 'Five shells in a wide fan. Low points each, but one lands.', ai: { val: 42, aoe: 100 },
  fire(w, t, a) { for (const o of [-11, -5.5, 0, 5.5, 11]) w.proj(Object.assign(shot(t, a, { size: 2.6, boom: { r: 28, pts: 17 } }), rotv(a, o))); muzzle(a, 12); } });
def('sniper', 'Sniper', { cat: 'Blast', color: '#e8f4ff', icon: 'pierce', pts: 88, rad: 14, desc: 'Flat, fast slug. Tiny blast, enormous damage on a direct hit. Throws tanks.', ai: { val: 88, aoe: 22, g: .5 },
  fire(w, t, a) { w.proj(shot(t, a, { g: .5, w: .4, r: 2.4, size: 2.4, color: '#fff', trail: '#9ad8ff', tlen: 40, boom: { r: 14, pts: 88, kick: 2.6, fx: 'small' } })); muzzle(a, 14, '#fff'); SFX.rail(); } });
def('nuke', 'Nuke', { cat: 'Blast', color: '#ffee66', icon: 'nuke', pts: 100, rad: 64, desc: 'The hardest hitter in the game. Mushroom cloud included.', ai: { val: 100, aoe: 70 },
  fire(w, t, a) { w.proj(shot(t, a, { r: 4, size: 4.4, color: '#fff5a0', boom: { r: 64, pts: 100, kick: 1.1, fx: 'nuke' } })); } });
def('mega', 'Mega Nuke', { cat: 'Blast', color: '#ff6a3a', icon: 'nuke', pts: 74, rad: 132, desc: 'A colossal blast. Not quite the punch of the Nuke, but nowhere to hide.', ai: { val: 74, aoe: 140 },
  fire(w, t, a) { w.proj(shot(t, a, { r: 6, size: 6, color: '#ff9a6a', boom: { r: 132, pts: 74, kick: 1.3, fx: 'nuke' } })); } });

/* ===================== BOUNCERS & ROLLERS ===================== */
def('hopper', 'Hopper', { cat: 'Bounce', color: '#ffb0f0', icon: 'bounce', pts: 56, rad: 24, desc: 'Hops five times, blasting on every landing.', ai: { val: 40, aoe: 60 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#ffb0f0', trail: '#ff7ae0', boom: { r: 36, pts: 28 },
    onHit(p, w, h) { if (p.bounces >= 5) { BOOM(w, p, { r: 40, pts: 30 }); return false; }
      if (h.tank) { BOOM(w, p, { r: 32, pts: 26 }); p.hitTanks = false; } else { BOOM(w, p, { r: 22, pts: 15, fx: 'small' }); p.hitTanks = true; }   // a tank hit still counts as a jump; it keeps hopping
      p.bounces++; p.vy = -(320 + rnd(60)); p.vx *= .4; return true; } })); } });
def('skipper', 'Skipper', { cat: 'Bounce', color: '#8ae8ff', icon: 'bounce', pts: 56, rad: 22, desc: 'Skips along the terrain like a stone, exploding each time.', ai: { val: 40, aoe: 70 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#8ae8ff', trail: '#4ac8ff', boom: { r: 34, pts: 24 },
    onHit(p, w, h) { if (p.bounces >= 5) { BOOM(w, p, { r: 40, pts: 28 }); return false; }
      if (h.tank) { BOOM(w, p, { r: 30, pts: 24 }); p.hitTanks = false; p.vy = -Math.max(200, Math.abs(p.vy) * .5); p.vx = (Math.sign(p.vx) || 1) * Math.max(120, Math.abs(p.vx)); }   // skips off the tank and carries on
      else { BOOM(w, p, { r: 20, pts: 12, fx: 'small' }); p.hitTanks = true; w.bounce(p, .66); p.vx *= 1.05; }
      p.bounces++; return true; } })); } });
def('crawler', 'Crawler', { cat: 'Roll', color: '#ffd04a', icon: 'roll', pts: 34, rad: 46, desc: 'Lands, then hugs the ground and creeps toward the enemy before blowing.', ai: { val: 36, aoe: 120 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#ffd04a', boom: { r: 46, pts: 34 },
    onHit(p, w, h) { if (h.tank) { BOOM(w, p); return false; } p.mode = 'crawl'; p.frozen = true; p.dir = Math.sign(p.vx) || 1; p.fuse = 2.6; p.trl.length = 0; return true; },
    update(p, dt, w) { if (p.mode !== 'crawl') return; p.fuse -= dt;
      const r = crawlStep(p, 150, dt);
      if (Math.random() < dt * 20) FX.dust(p.x, p.y + 2, 1, '#b9a58a', 3);
      const e = w.enemyOf(p.owner);
      if (r === 'wall' || p.fuse <= 0 || hyp(p.x - e.x, p.y - (e.y - 12)) < 26) { BOOM(w, p); p.dead = true; }
      else if (r === 'edge') { p.mode = null; p.frozen = false; p.vx = p.dir * 100; p.vy = 0; } } })); } });
def('wreck', 'Wrecking Ball', { cat: 'Roll', color: '#c0c8e0', icon: 'ball', pts: 54, rad: 10, desc: 'A heavy iron ball. No blast, but it smashes tanks for big points.', ai: { val: 58, aoe: 40 },
  fire(w, t, a) { w.proj(shot(t, a, { r: 8, size: 8, g: 1.25, color: '#c8d0e8', trail: '#8a94b8', boom: { r: 10, pts: 0 }, wspd: 0,
    onHit(p, w, h) {
      if (h.tank) { w.award(p.owner, h.tank, h.tank === p.owner ? 16 : 54); const s = Math.sign(p.vx) || 1; h.tank.air = true; h.tank.vx += s * 320; h.tank.vy = -300; FX.debris(p.x, p.y, 14, [170, 178, 205], 260); FX.shake = 8; SFX.boom(40); p.hitTanks = false; p.vx *= -.3; p.vy = -150; return true; }
      p.bounces++; w.bounce(p, .42); p.vx *= .93; T.carve(p.x, p.y + 3, 12); FX.dust(p.x, p.y + 4, 4); SFX.thud();
      if (hyp(p.vx, p.vy) < 55 || p.bounces > 9) { FX.dust(p.x, p.y, 8); return false; } return true; } })); } });

/* ===================== HOMING & SMART ===================== */
def('seeker', 'Seeker', { cat: 'Smart', color: '#ff8a8a', icon: 'home', pts: 38, rad: 36, desc: 'Locks on when it gets close and steers for the tank.', ai: { val: 38, aoe: 150 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#ff9a9a', trail: '#ff4a4a', boom: { r: 36, pts: 38 },
    update(p, dt, w) { const e = w.enemyOf(p.owner); if (!p.lock && p.t > .3 && hyp(p.x - e.x, p.y - e.y) < 190) { p.lock = true; p.g = .15; p.w = .3; SFX.pop(); }
      if (p.lock) { w.steer(p, e.x, e.y - 12, 3.2, dt, 340, 520); } } })); } });
def('quad', 'Quad Missile', { cat: 'Smart', color: '#ffa0d0', icon: 'split', pts: 68, rad: 24, desc: 'Splits into four homing missiles at the top of its arc.', ai: { val: 56, aoe: 130 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#ffa0d0', trail: '#ff6ab0', boom: { r: 32, pts: 18 },
    onApex(p, w) { SFX.pop(); FX.ring(p.x, p.y, 4, 30, .3, '#ffa0d0');
      for (let i = 0; i < 4; i++) { const ang = Math.PI / 2 + (i - 1.5) * .45;
        mini(w, p.owner, p.x, p.y, Math.cos(ang) * 240 + p.vx * .3, Math.sin(ang) * 240, { r: 24, pts: 24 }, { g: 0, w: 0, color: '#ff8acb', trail: '#ff4aa0', life: 4,
          update(q, dt, w) { if (q.t > .25) steerTo(q, w, 3.6, 380, 480, dt); } }); } p.dead = true; } })); } });
def('plumb', 'Plumb Bomb', { cat: 'Smart', color: '#b0ffb0', icon: 'drop', pts: 44, rad: 42, desc: 'Kills its sideways speed when it passes over the enemy, then drops straight down.', ai: { val: 40, aoe: 120 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#b0ffb0', trail: '#5aff8a', boom: { r: 42, pts: 44 },
    update(p, dt, w) { const e = w.enemyOf(p.owner);
      if (!p.dropped && p.t > .25 && (p.px - e.x) * (p.x - e.x) <= 0 && p.y < e.y - 25) { p.dropped = true; p.vx = 0; p.vy = Math.max(p.vy, 260); p.w = 0; SFX.whoosh(); FX.ring(p.x, p.y, 4, 26, .25, '#b0ffb0'); } } })); } });
def('zapper', 'Arc Zapper', { cat: 'Smart', color: '#7ad8ff', icon: 'bolt', pts: 62, rad: 120, desc: 'Fires an electric arc at any tank that gets within range.', ai: { val: 56, aoe: 130 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#aef', trail: '#4ab8ff', boom: { r: 30, pts: 14, fx: 'elec' },
    update(p, dt, w) { const e = w.enemyOf(p.owner), d = hyp(p.x - e.x, p.y - (e.y - 12));
      if (p.t > .3 && d < 135) { const path = [[p.x, p.y]]; for (let i = 1; i < 7; i++) path.push([lerp(p.x, e.x, i / 7) + rnd(-9, 9), lerp(p.y, e.y - 12, i / 7) + rnd(-9, 9)]); path.push([e.x, e.y - 12]);
        FX.beam(path, '#7ad8ff', 3, .35); FX.explosion(e.x, e.y - 12, 16, 'elec'); SFX.zap(); w.award(p.owner, e, 60 * (1 - d / 220));
        e.air = true; e.vy = -140; p.boom = { r: 20, pts: 4, fx: 'elec' }; BOOM(w, p); p.dead = true; } } })); } });
