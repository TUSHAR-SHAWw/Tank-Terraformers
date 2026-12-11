'use strict';
// terrain, utility and burrowing weapons
/* ===================== TERRAIN ===================== */
def('dirtball', 'Dirtball', { cat: 'Terrain', color: '#c89a6a', icon: 'dirt', pts: 28, rad: 56, desc: 'Dumps a huge heap of dirt. Land it on the enemy to ENTOMB them: points, and they burn their fuel digging out. Also fills craters and builds cover.', ai: { val: 30, aoe: 58 },
  fire(w, t, a) { w.proj(shot(t, a, { r: 4, size: 4.5, color: '#c89a6a', trail: '#8a6a4a', boom: { r: 0, pts: 0 }, onHit(p, w, h) { w.dirt(p.x, p.y, 56, p.owner); if (h.tank) w.dirt(h.tank.x, h.tank.y - 10, 46, p.owner); return false; } })); } });
def('mud', 'Mud Rain', { cat: 'Terrain', color: '#a8825a', icon: 'dirt', pts: 26, rad: 110, desc: 'Conjures a muddy cloud over the impact point that rains clumps of dirt for a few seconds. Bury the enemy, or fill in a whole battlefield of craters.', ai: { val: 26, aoe: 120 },
  fire(w, t, a) { w.proj(shot(t, a, { r: 4, size: 4.5, color: '#a8825a', trail: '#8a6a4a', boom: { r: 0, pts: 0 },
    onHit(p, w) { const cx = p.x, cy = clamp(p.y - 190, 50, 400); SFX.pop(); FX.dust(p.x, p.y, 12, rgb(T.theme.d1), 30);
      w.effect({ t: 0, acc: 0, update(dt, w) { this.t += dt; this.acc += dt;
          while (this.acc > .06 && this.t < 3.8) { this.acc -= .06; w.proj({ x: cx + rnd(-105, 105), y: cy + rnd(0, 12), vx: rnd(-8, 8), vy: 60, owner: p.owner, size: 3.2, color: '#b88a5a', trail: '#8a6a4a', boom: { r: 0, pts: 0 }, onHit(q, w) { w.dirt(q.x, q.y, rnd(8, 12), q.owner, true); return false; } }); }
          if (this.t > 3.8) this.dead = true; },
        draw(c) { const k = Math.min(1, this.t * 3, (4.1 - this.t) * 2); c.save(); c.globalAlpha = .6 * Math.max(0, k);
          for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#5a4632' : '#7a5e40'; c.beginPath(); c.ellipse(cx - 90 + i * 22 + Math.sin(this.t * 2 + i) * 4, cy - 6 + Math.cos(i * 1.7) * 10, 34, 20, 0, 0, TAU); c.fill(); } c.restore(); } });
      return false; } })); } });
def('tunneler', 'Sapper', { cat: 'Terrain', color: '#9ad8a0', icon: 'dig', pts: 42, rad: 40, desc: 'Drills fast along its path, then detonates deep inside the hill. Undermines tanks, drops cliffs on them.', ai: { val: 32, aoe: 56 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#9ad8a0', trail: '#5ad88a', boom: { r: 40, pts: 42, carve: 1.15 },
    onHit(p, w, h) { if (h.tank) { BOOM(w, p); return false; } startBurrow(p, p.vx, p.vy, { blen: 210, bsp: 700, br: 9, prox: 34, endBoom: true }); return true; },
    update(p, dt, w) { if (p.mode === 'burrow') burrowUpdate(p, dt, w); } })); } });
def('piston', 'Piston', { cat: 'Terrain', color: '#c0b0ff', icon: 'dig', pts: 54, rad: 18, desc: 'Hammers a deep, wide shaft straight down. A tank above it plunges in with the ground, and the fall hurts.', ai: { val: 32, aoe: 40 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#c0b0ff', boom: { r: 20, pts: 14 },
    onHit(p, w, h) { let x0 = h.tank ? h.tank.x : p.x, y0 = h.tank ? h.tank.y - 2 : p.y;
      if (!h.tank) { let near = null, bd = 50; for (const tk of w.tanks) { if (tk === p.owner || tk.air) continue; const d = Math.abs(tk.x - p.x); if (d < bd && Math.abs(tk.y - p.y) < 60) { bd = d; near = tk; } } if (near) { x0 = near.x; y0 = near.y - 2; } }   // beside a tank: shaft opens right under it
      for (let i = 0; i < 12; i++) w.after(i * .03, () => w.explode(x0, y0 + i * 15, { owner: p.owner, r: 20, pts: i < 4 ? 13 : 3, fx: 'small', quiet: i % 3 !== 0, kick: 0, carve: 1.75 })); return false; } })); } });   // blast stays small, but the hole is ~70px wide so a whole tank drops in
def('cratering', 'Cratering', { cat: 'Terrain', color: '#b08a6a', icon: 'crater', pts: 50, rad: 30, desc: 'Rips nine craters across a wide area, wrecking footing and cover.', ai: { val: 30, aoe: 110 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#b08a6a', boom: { r: 28, pts: 10 },
    onHit(p, w) { const x0 = p.x, y0 = p.y; for (let i = 0; i < 9; i++) w.after(i * .05, () => { const ang = rnd(TAU), d = rnd(20, 140); w.explode(x0 + Math.cos(ang) * d, y0 + Math.sin(ang) * d * .6, { owner: p.owner, r: rnd(20, 32), pts: 11, fx: 'small', kick: .3 }); }); return false; } })); } });
def('rampart', 'Rampart', { cat: 'Terrain', color: '#9a8aff', icon: 'wall', pts: 0, rad: 14, desc: 'Raises a towering wall. Throw it up in front of your tank to block shots, or right on the enemy to wall them in.', ai: { val: 16, aoe: 30, eval: 'wall' },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#9a8aff', boom: { r: 0, pts: 0 },
    onHit(p, w, h) { const ys = T.surfaceY(p.x, 0), top = Math.max(50, ys - 280); T.addRect(p.x - 15, top, p.x + 15, ys + 8); FX.dust(p.x, ys, 16, rgb(T.theme.d1), 30); FX.debris(p.x, ys - 20, 14, rgb(T.theme.d1), 200); SFX.thud(); FX.shake = 6; w.entombCheck(p.owner); return false; } })); } });
def('riser', 'Riser', { cat: 'Utility', color: '#7affc8', icon: 'up', pts: 0, rad: 0, self: true, desc: 'Lifts YOUR tank high on a pillar. HIGH GROUND: everything you hit from above scores +20%. Break the pillar under a tank and it falls.', ai: { val: 22, aoe: 0, eval: 'riser' },
  fire(w, t, a) { const h = 92; T.addRect(t.x - 24, t.y - h, t.x + 24, t.y + 16); t.lift = { to: t.y - h - 1, speed: 150 }; FX.dust(t.x, t.y, 12, rgb(T.theme.d1), 26); SFX.rumble(); SFX.thud(); } });
def('dome', 'Aegis Shield', { cat: 'Utility', color: '#7ad8ff', icon: 'dome', pts: 0, rad: 0, self: true, desc: 'Wraps YOUR tank in an energy shield that soaks the next 40 points of damage, from any source. Once it is spent, it is gone.', ai: { val: 24, aoe: 0, eval: 'shield' },
  fire(w, t, a) { t.shield = 40; FX.ring(t.x, t.y - 12, 10, 64, .5, '#7ad8ff'); FX.ring(t.x, t.y - 12, 4, 40, .35, '#ffffff'); FX.text(t.x, t.y - 74, 'AEGIS ONLINE', '#7ad8ff', 22, 1.4); for (let i = 0; i < 20; i++) FX.spark(t.x, t.y - 12, rnd(TAU), rnd(80, 220), rnd(.3, .6), rnd(1.6, 3), '#7ad8ff', 0); SFX.zap(); } });
def('jets', 'Rocket Hop', { cat: 'Utility', color: '#ffaa5a', icon: 'jet', pts: 50, rad: 62, self: true, desc: 'Launches YOUR tank along your aim. Land beside the enemy for a STOMP shockwave, or leap to better ground.', ai: { val: 40, aoe: 70, eval: 'hop' },
  fire(w, t, a) { const sp = t.power * 7; t.air = true; t.walk = 0; t.vx = a.dx * sp; t.vy = a.dy * sp - 30; t.jets = .8; t.y -= 3; t.hop = true; t.fallBy = null; t.fallY = t.y; SFX.whoosh(); muzzle({ x: t.x, y: t.y, dx: 0, dy: 1 }, 18, '#ffcf6a'); } });

/* ===================== BURROWERS ===================== */
def('burrower', 'Burrow Bomb', { cat: 'Burrow', color: '#e0a070', icon: 'dig', pts: 40, rad: 44, desc: 'Digs under the surface, tunnels toward the enemy and bursts out beneath them.', ai: { val: 38, aoe: 150 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#e0a070', boom: { r: 44, pts: 40 },
    onHit(p, w, h) { if (h.tank) { BOOM(w, p); return false; } startBurrow(p, Math.sign(p.vx) || 1, 0, { blen: 420, bsp: 250, br: 7, prox: 28, emerge: true, endBoom: true }); return true; },
    update(p, dt, w) { if (p.mode === 'burrow') burrowUpdate(p, dt, w); } })); } });
def('deep', 'Deep Striker', { cat: 'Burrow', color: '#ff9ad0', icon: 'pierce', pts: 44, rad: 46, desc: 'Armour-piercing. Punches through up to 130 pixels of terrain before it detonates.', ai: { val: 44, aoe: 60 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#ff9ad0', trail: '#ff4aa8', pierce: 130, pr: 7, size: 3.6, boom: { r: 46, pts: 44 } })); } });
